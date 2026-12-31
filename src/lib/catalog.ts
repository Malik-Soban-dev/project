import { cache } from "react";
import { cookies } from "next/headers";
import { and, asc, count, desc, eq, inArray, max, min, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { categories, products, reviews, variants, type ProductImage } from "@/db/schema";
import { isAdmin } from "./auth";
import { FAMILIES } from "./colors";
import { isVideo } from "./img";
import { ready } from "./seed";
import { bySize } from "./sizes";
import { modeFor, type StoreMode } from "./store-config";

export type CardVariant = {
  id: number;
  color: string;
  hex: string;
  size: string;
  stock: number | null;
  priceCents: number;
};

export type ProductCard = {
  id: number;
  slug: string;
  title: string;
  wordmark: string;
  hook: string;
  priceCents: number;
  compareAtCents: number | null;
  images: ProductImage[];
  category: string | null;
  categorySlug: string | null;
  department: string;
  fit: string;
  variants: CardVariant[];
  ratingAvg: number;
  ratingCount: number;
  featured: boolean;
  isNew: boolean;
};

export type Filters = {
  q?: string;
  category?: string[];
  department?: string;
  size?: string[];
  color?: string[];
  min?: number;
  max?: number;
  sale?: boolean;
  stock?: boolean;
  sort?: string;
};

export const SCALE_COOKIE = "aasra_scale";
export const PAGE_SIZE = 24;

/* ------------------------------------------------------------------ scope */

export const demoState = cache(async () => {
  await ready();
  const [row] = await db
    .select({
      total: count(),
      demo: sql<number>`count(*) filter (where ${products.isDemo})`.mapWith(Number),
      scale: sql<number>`count(*) filter (where ${products.isScaleTest})`.mapWith(Number),
    })
    .from(products)
    .where(eq(products.status, "active"));
  return row;
});

/**
 * Lets the owner see the shop at another catalogue size. Limited to the owner,
 * or to anyone while the shop still holds the demo catalogue.
 */
export const getScope = cache(async (): Promise<number[] | null> => {
  const raw = (await cookies()).get(SCALE_COOKIE)?.value;
  const n = raw ? parseInt(raw, 10) : 0;
  if (!Number.isFinite(n) || n <= 0) return null;
  const { demo } = await demoState();
  if (!demo && !(await isAdmin())) return null;
  const rows = await db
    .select({ id: products.id })
    .from(products)
    .where(eq(products.status, "active"))
    .orderBy(desc(products.featured), asc(products.id))
    .limit(n);
  return rows.map((r) => r.id);
});

const live = (scope: number[] | null): SQL[] => {
  const c: SQL[] = [eq(products.status, "active")];
  if (scope) c.push(inArray(products.id, scope.length ? scope : [-1]));
  return c;
};

export const getStoreShape = cache(async (): Promise<{ total: number; mode: StoreMode }> => {
  await ready();
  const scope = await getScope();
  const [row] = await db
    .select({ n: count() })
    .from(products)
    .where(and(...live(scope)));
  return { total: row.n, mode: modeFor(row.n) };
});

export type CategoryWithCount = {
  id: number;
  slug: string;
  name: string;
  tagline: string;
  image: string | null;
  count: number;
};

export const getCategories = cache(async (): Promise<CategoryWithCount[]> => {
  await ready();
  const scope = await getScope();
  const rows = await db
    .select({
      id: categories.id,
      slug: categories.slug,
      name: categories.name,
      tagline: categories.tagline,
      image: categories.image,
      count: count(products.id),
      cover: sql<string | null>`(array_agg(${products.images}->0->>'url' order by ${products.featured} desc, ${products.id}))[1]`,
    })
    .from(categories)
    .innerJoin(products, and(eq(products.categoryId, categories.id), ...live(scope)))
    .groupBy(categories.id)
    .orderBy(asc(categories.sort), asc(categories.id));
  return rows.map(({ cover, ...c }) => ({ ...c, image: c.image || cover }));
});

/* ---------------------------------------------------------------- listing */

let trgm: boolean | undefined;
async function hasTrgm() {
  if (trgm === undefined) {
    const r = await db.execute(sql`select 1 from pg_extension where extname = 'pg_trgm'`);
    trgm = r.rows.length > 0;
  }
  return trgm;
}

const like = (t: string) => `%${t.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;

const SYNONYMS: Record<string, string> = {
  jumper: "knit",
  sweater: "knit",
  pullover: "knit",
  pants: "trouser",
  jean: "denim",
  jeans: "denim",
  tshirt: "tee",
  "t-shirt": "tee",
  purse: "bag",
  handbag: "bag",
  jacket: "outerwear",
  suit: "tailoring",
  hoodie: "hoodie",
};

export function searchTerms(q: string): string[] {
  return q
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 6);
}

function searchCondition(q: string, fuzzy: boolean): SQL[] {
  return searchTerms(q).map((term) => {
    const stem = term.length > 4 ? term.replace(/(es|s)$/, "") : term;
    const options = [stem, SYNONYMS[term]].filter(Boolean) as string[];
    const parts = options.flatMap((t) => [
      sql`${products.title} ilike ${like(t)}`,
      sql`${products.hook} ilike ${like(t)}`,
      sql`${products.material} ilike ${like(t)}`,
      sql`array_to_string(${products.tags}, ' ') ilike ${like(t)}`,
      sql`exists (select 1 from categories sc where sc.id = ${products.categoryId} and sc.name ilike ${like(t)})`,
      sql`exists (select 1 from variants sv where sv.product_id = ${products.id} and (sv.color ilike ${like(t)} or sv.color_family ilike ${like(t)}))`,
    ]);
    if (fuzzy && term.length > 3) {
      parts.push(sql`word_similarity(${term}, ${products.title}) > 0.5`);
      parts.push(
        sql`exists (select 1 from categories sc where sc.id = ${products.categoryId} and word_similarity(${term}, sc.name) > 0.5)`,
      );
    }
    return sql`(${sql.join(parts, sql` or `)})`;
  });
}

const list = (items: string[]) =>
  sql.join(
    items.map((i) => sql`${i}`),
    sql`, `,
  );

async function conditions(f: Filters, skip?: keyof Filters): Promise<SQL[]> {
  const c = live(await getScope());
  if (f.q) c.push(...searchCondition(f.q, await hasTrgm()));
  if (f.category?.length && skip !== "category") {
    c.push(sql`${products.categoryId} in (select id from categories where slug in (${list(f.category)}))`);
  }
  if (f.department && skip !== "department") c.push(inArray(products.department, [f.department, "all"]));
  if (f.min != null && skip !== "min") c.push(sql`${products.priceCents} >= ${f.min}`);
  if (f.max != null && skip !== "min") c.push(sql`${products.priceCents} <= ${f.max}`);
  if (f.sale) c.push(sql`${products.compareAtCents} > ${products.priceCents}`);

  // Size and colour have to be true of the same variant: "red in M", not "red, and also M in blue".
  const v: SQL[] = [];
  if (f.size?.length && skip !== "size") v.push(sql`fv.size in (${list(f.size)})`);
  if (f.color?.length && skip !== "color") v.push(sql`fv.color_family in (${list(f.color)})`);
  if (v.length || f.stock) {
    v.push(sql`(fv.stock is null or fv.stock > 0)`);
    c.push(sql`exists (select 1 from variants fv where fv.product_id = ${products.id} and ${sql.join(v, sql` and `)})`);
  }
  return c;
}

function ordering(sort: string | undefined, q: string | undefined, fuzzy: boolean): SQL[] {
  switch (sort) {
    case "new":
      return [desc(products.createdAt), desc(products.id)];
    case "best":
      return [desc(products.soldCount), desc(products.featured), asc(products.id)];
    case "price-asc":
      return [asc(products.priceCents), asc(products.id)];
    case "price-desc":
      return [desc(products.priceCents), asc(products.id)];
    case "saving":
      return [
        sql`case when ${products.compareAtCents} > ${products.priceCents} then 1 - ${products.priceCents}::real / ${products.compareAtCents} else 0 end desc`,
        asc(products.id),
      ];
    case "rating":
      return [desc(products.ratingAvg), desc(products.ratingCount), asc(products.id)];
    default:
      return [
        ...(q && fuzzy ? [sql`word_similarity(${q.toLowerCase()}, ${products.title}) desc`] : []),
        desc(products.featured),
        desc(products.soldCount),
        asc(products.isScaleTest),
        asc(products.id),
      ];
  }
}

type Row = typeof products.$inferSelect;

async function toCards(rows: { p: Row; category: string | null; categorySlug: string | null }[]): Promise<ProductCard[]> {
  if (!rows.length) return [];
  const vs = await db
    .select()
    .from(variants)
    .where(
      inArray(
        variants.productId,
        rows.map((r) => r.p.id),
      ),
    )
    .orderBy(asc(variants.sort), asc(variants.id));
  const byProduct = new Map<number, CardVariant[]>();
  for (const v of vs) {
    const p = rows.find((r) => r.p.id === v.productId)!.p;
    const entry = { id: v.id, color: v.color, hex: v.colorHex, size: v.size, stock: v.stock, priceCents: v.priceCents ?? p.priceCents };
    byProduct.set(v.productId, [...(byProduct.get(v.productId) ?? []), entry]);
  }
  const fresh = Date.now() - 21 * 86_400_000;
  return rows.map(({ p, category, categorySlug }) => ({
    id: p.id,
    slug: p.slug,
    title: p.title,
    wordmark: p.wordmark,
    hook: p.hook,
    priceCents: p.priceCents,
    compareAtCents: p.compareAtCents,
    images: p.images.filter((i) => !isVideo(i.url)).slice(0, 6),
    category,
    categorySlug,
    department: p.department,
    fit: p.fit,
    variants: byProduct.get(p.id) ?? [],
    ratingAvg: p.ratingAvg,
    ratingCount: p.ratingCount,
    featured: p.featured,
    isNew: !p.isDemo && p.createdAt.getTime() > fresh,
  }));
}

const selectCard = () =>
  db
    .select({ p: products, category: categories.name, categorySlug: categories.slug })
    .from(products)
    .leftJoin(categories, eq(categories.id, products.categoryId));

export async function listProducts(f: Filters = {}, limit = PAGE_SIZE, offset = 0) {
  await ready();
  const where = and(...(await conditions(f)));
  const fuzzy = await hasTrgm();
  const [rows, [total]] = await Promise.all([
    selectCard()
      .where(where)
      .orderBy(...ordering(f.sort, f.q, fuzzy))
      .limit(limit)
      .offset(offset),
    db.select({ n: count() }).from(products).where(where),
  ]);
  return { items: await toCards(rows), total: total.n };
}

export async function getCards(ids: number[]): Promise<ProductCard[]> {
  if (!ids.length) return [];
  await ready();
  const rows = await selectCard().where(and(...live(await getScope()), inArray(products.id, ids)));
  const cards = await toCards(rows);
  return ids.map((id) => cards.find((c) => c.id === id)).filter((c): c is ProductCard => Boolean(c));
}

export type Facets = {
  categories: { slug: string; name: string; count: number }[];
  sizes: { name: string; count: number }[];
  colors: { name: string; hex: string; count: number }[];
  price: { min: number; max: number };
  onSale: number;
};

/** Each facet ignores its own filter, so picking "Blue" doesn't hide "Red". */
export async function getFacets(f: Filters): Promise<Facets> {
  await ready();
  const [wCat, wSize, wColor, wPrice, wAll] = await Promise.all([
    conditions(f, "category"),
    conditions(f, "size"),
    conditions(f, "color"),
    conditions(f, "min"),
    conditions(f),
  ]);
  const inStock = sql`(${variants.stock} is null or ${variants.stock} > 0)`;
  const [cats, sizes, colors, [price], [sale]] = await Promise.all([
    db
      .select({ slug: categories.slug, name: categories.name, count: count() })
      .from(products)
      .innerJoin(categories, eq(categories.id, products.categoryId))
      .where(and(...wCat))
      .groupBy(categories.id)
      .orderBy(asc(categories.sort), asc(categories.id)),
    db
      .select({ name: variants.size, count: sql<number>`count(distinct ${products.id})`.mapWith(Number) })
      .from(products)
      .innerJoin(variants, eq(variants.productId, products.id))
      .where(and(...wSize, inStock))
      .groupBy(variants.size),
    db
      .select({ name: variants.colorFamily, count: sql<number>`count(distinct ${products.id})`.mapWith(Number) })
      .from(products)
      .innerJoin(variants, eq(variants.productId, products.id))
      .where(and(...wColor, inStock))
      .groupBy(variants.colorFamily),
    db
      .select({ min: min(products.priceCents), max: max(products.priceCents) })
      .from(products)
      .where(and(...wPrice)),
    db
      .select({ n: count() })
      .from(products)
      .where(and(...wAll, sql`${products.compareAtCents} > ${products.priceCents}`)),
  ]);
  return {
    categories: cats,
    sizes: sizes.filter((s) => s.name && s.name !== "One size").sort((a, b) => bySize(a.name, b.name)),
    colors: FAMILIES.flatMap((fam) => {
      const hit = colors.find((c) => c.name === fam.name);
      return hit ? [{ name: fam.name, hex: fam.hex, count: hit.count }] : [];
    }),
    price: { min: price?.min ?? 0, max: price?.max ?? 0 },
    onSale: sale.n,
  };
}

/* ---------------------------------------------------------------- product */

export const getProduct = cache(async (slug: string) => {
  await ready();
  const [row] = await selectCard().where(eq(products.slug, slug));
  if (!row) return null;
  if (row.p.status !== "active" && !(await isAdmin())) return null;
  const vs = await db
    .select()
    .from(variants)
    .where(eq(variants.productId, row.p.id))
    .orderBy(asc(variants.sort), asc(variants.id));
  return {
    ...row.p,
    category: row.category,
    categorySlug: row.categorySlug,
    variants: vs.map((v): CardVariant => ({
      id: v.id,
      color: v.color,
      hex: v.colorHex,
      size: v.size,
      stock: v.stock,
      priceCents: v.priceCents ?? row.p.priceCents,
    })),
  };
});

export type FullProduct = NonNullable<Awaited<ReturnType<typeof getProduct>>>;

/** Pieces from other rooms that suit the same shopper, then more from this one. */
export async function getPairings(p: { id: number; categoryId: number | null; department: string }, limit = 8) {
  const scope = await getScope();
  const rows = await selectCard()
    .where(
      and(
        ...live(scope),
        sql`${products.id} <> ${p.id}`,
        p.department === "all" ? undefined : inArray(products.department, [p.department, "all"]),
        sql`exists (select 1 from variants sv where sv.product_id = ${products.id} and (sv.stock is null or sv.stock > 0))`,
      ),
    )
    .orderBy(
      sql`(${products.categoryId} is not distinct from ${p.categoryId}::int) asc`,
      sql`row_number() over (partition by ${products.categoryId} order by ${products.featured} desc, (${products.id} * 7919 + ${p.id} * 31) % 997)`,
      asc(products.id),
    )
    .limit(limit);
  return toCards(rows);
}

export async function getSimilar(p: { id: number; categoryId: number | null }, limit = 8) {
  if (!p.categoryId) return [];
  const rows = await selectCard()
    .where(and(...live(await getScope()), eq(products.categoryId, p.categoryId), sql`${products.id} <> ${p.id}`))
    .orderBy(desc(products.featured), asc(products.id))
    .limit(limit);
  return toCards(rows);
}

export async function getReviews(productId: number) {
  return db
    .select()
    .from(reviews)
    .where(and(eq(reviews.productId, productId), eq(reviews.status, "published")))
    .orderBy(desc(reviews.createdAt), desc(reviews.id))
    .limit(60);
}

/** Good reviews for the shop front, real ones first. Needs three before it says anything. */
export async function getVoices() {
  await ready();
  const rows = await db
    .select({ id: reviews.id, name: reviews.name, rating: reviews.rating, title: reviews.title, body: reviews.body, size: reviews.size, isSample: reviews.isSample, product: products.title, slug: products.slug })
    .from(reviews)
    .innerJoin(products, eq(products.id, reviews.productId))
    .where(and(...live(await getScope()), eq(reviews.status, "published"), sql`${reviews.rating} >= 4`, sql`length(${reviews.body}) between 40 and 280`))
    .orderBy(asc(reviews.isSample), desc(reviews.createdAt))
    .limit(60);
  const seen = new Set<string>();
  const picked = rows.filter((r) => !seen.has(r.body) && !seen.has(r.slug) && seen.add(r.body) && seen.add(r.slug)).slice(0, 8);
  return picked.length >= 3 ? picked : [];
}
export type Voice = Awaited<ReturnType<typeof getVoices>>[number];

export type Review = Awaited<ReturnType<typeof getReviews>>[number];
