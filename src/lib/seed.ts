import { eq, inArray, sql } from "drizzle-orm";
import { db, pool } from "@/db";
import { ensureSchema } from "@/db/bootstrap";
import { categories, discounts, products, reviews, settings, variants } from "@/db/schema";
import { familyFor } from "./colors";
import { slugify } from "./csv";
import { CATEGORY_HIGHLIGHTS, DEMO_CATEGORIES, DEMO_PRODUCTS, SAMPLE_REVIEWS, careFor } from "./seed-data";
import { DEFAULT_SETTINGS } from "./store-config";

const SIZES = {
  alpha: ["XS", "S", "M", "L", "XL"],
  waist: ["30", "32", "34", "36"],
  one: ["One size"],
};

/** Repeatable, so the demo has sold-out, low-stock and untracked sizes in fixed places. */
function demoStock(a: number, b: number): number | null {
  const n = (a * 17 + b * 29 + a * b) % 13;
  if (n === 0) return 0;
  if (n === 1) return 2;
  if (n === 2) return 3;
  if (n === 3) return null;
  return 6 + n * 3;
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export async function insertDemo(tx: Tx) {
  const cats = await tx
    .insert(categories)
    .values(DEMO_CATEGORIES.map((c, i) => ({ ...c, sort: i * 10, isDemo: true })))
    .onConflictDoNothing()
    .returning();
  const all = cats.length ? cats : await tx.select().from(categories);
  const catId = (slug: string) => all.find((c) => c.slug === slug)?.id ?? null;
  const base = Date.now();

  const rows = await tx
    .insert(products)
    .values(
      DEMO_PRODUCTS.map((d, i) => ({
        slug: slugify(d.t),
        title: d.t,
        wordmark: d.w,
        hook: d.h,
        description: d.body,
        categoryId: catId(d.c),
        department: d.d,
        priceCents: d.p * 100,
        compareAtCents: d.was ? d.was * 100 : null,
        costCents: Math.round(d.p * 36),
        supplierName: "Demo supplier",
        supplierUrl: `https://example.com/supplier/${slugify(d.t)}`,
        supplierSku: `DEMO-${100 + i}`,
        status: "active",
        featured: Boolean(d.feat),
        isDemo: true,
        tags: d.tags,
        highlights: d.hl ?? CATEGORY_HIGHLIGHTS[d.c],
        images: d.img.map((url, n) => ({ url, color: d.colors[0][0], alt: n ? `${d.t}, view ${n + 1}` : d.t })),
        material: d.m,
        care: careFor(d.c),
        fit: d.fit ?? "true",
        createdAt: new Date(base - ((i * 37) % 58) * 86_400_000 - i * 1000),
      })),
    )
    .onConflictDoNothing()
    .returning({ id: products.id, slug: products.slug });

  const vs: (typeof variants.$inferInsert)[] = [];
  const rs: (typeof reviews.$inferInsert)[] = [];
  DEMO_PRODUCTS.forEach((d, i) => {
    const id = rows.find((r) => r.slug === slugify(d.t))?.id;
    if (!id) return;
    d.colors.forEach(([color, hex], ci) =>
      SIZES[d.sizes].forEach((size, si) =>
        vs.push({
          productId: id,
          color,
          colorHex: hex,
          colorFamily: familyFor(color, hex),
          size,
          sku: `DEMO-${100 + i}-${ci + 1}${si + 1}`,
          stock: i === 0 ? [7, 14, 3, 11, 5][si] ?? 6 : demoStock(i + 2, si + ci * 5 + 1),
          sort: ci * 10 + si,
        }),
      ),
    );
    if (d.feat) {
      const n = i === 0 ? 8 : 3 + (i % 4);
      for (let k = 0; k < n; k++) {
        const r = SAMPLE_REVIEWS[(i + k) % SAMPLE_REVIEWS.length];
        rs.push({
          productId: id,
          name: r.name,
          rating: r.rating,
          title: r.title,
          body: r.body,
          size: d.sizes === "one" ? "" : r.size,
          fit: r.fit,
          isSample: true,
          status: "published",
          createdAt: new Date(base - (k * 9 + i + 3) * 86_400_000),
        });
      }
    }
  });
  if (vs.length) await tx.insert(variants).values(vs);
  if (rs.length) {
    await tx.insert(reviews).values(rs);
    await tx.execute(sql`
      update products p set rating_avg = r.a, rating_count = r.n
      from (select product_id, avg(rating)::real a, count(*)::int n from reviews where status = 'published' group by product_id) r
      where r.product_id = p.id`);
  }
}

async function seed() {
  await ensureSchema(pool);
  // Typo-tolerant search. The shop still works without it.
  await pool.query("create extension if not exists pg_trgm").catch(() => undefined);
  await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(727274)`);
    const [done] = await tx.select().from(settings).where(eq(settings.key, "seeded"));
    if (done) return;
    await tx.insert(settings).values([
      { key: "store", value: DEFAULT_SETTINGS },
      { key: "seeded", value: { at: new Date().toISOString() } },
    ]).onConflictDoNothing();
    await tx
      .insert(discounts)
      .values({ code: DEFAULT_SETTINGS.welcomeCode, kind: "percent", value: 10, firstOrderOnly: true })
      .onConflictDoNothing();
    await insertDemo(tx);
  });
}

const store = globalThis as typeof globalThis & { __aasraReady?: Promise<void> };

/** First request sets up the shop. Every later one gets the same resolved promise. */
export function ready(): Promise<void> {
  store.__aasraReady ??= seed().catch((e) => {
    store.__aasraReady = undefined;
    throw e;
  });
  return store.__aasraReady;
}

export async function removeDemo() {
  await db.transaction(async (tx) => {
    await tx.delete(products).where(eq(products.isDemo, true));
    const used = await tx.selectDistinct({ id: products.categoryId }).from(products);
    const keep = used.map((u) => u.id).filter((v): v is number => v != null);
    if (keep.length) await tx.update(categories).set({ isDemo: false }).where(inArray(categories.id, keep));
    await tx.delete(categories).where(eq(categories.isDemo, true));
  });
}

const FIRST = "Morning,Harbour,Terrace,Monsoon,Lantern,Orchard,Verandah,Quarry,Meadow,Saffron,Pebble,Willow,Copper,Anchor,Juniper,Sundar,Noor,Sahil,Mehtab,Kashmir".split(",");

/** Fills the shop with cheap copies so the owner can see how it handles thousands of pieces. */
export async function addScaleTest(target: number) {
  const base = DEMO_PRODUCTS;
  const cats = await db.select().from(categories);
  const [{ n: from }] = (
    await db.execute(sql`select coalesce(max(id), 0)::int as n from products`)
  ).rows as { n: number }[];
  let made = 0;
  while (made < target) {
    const size = Math.min(250, target - made);
    const batch = Array.from({ length: size }, (_, k) => {
      const i = made + k;
      const d = base[(i * 11) % base.length];
      const name = `${FIRST[(i * 7) % FIRST.length]} ${d.t.replace(/^The /, "")}`;
      const price = Math.max(18, Math.round(d.p * (0.7 + ((i * 13) % 70) / 100)));
      return { d, i, name, price };
    });
    const rows = await db
      .insert(products)
      .values(
        batch.map(({ d, i, name, price }) => ({
          slug: `${slugify(name)}-${from + i + 1}`,
          title: name,
          wordmark: name.split(" ")[0],
          hook: d.h,
          description: d.body,
          categoryId: cats.find((c) => c.slug === d.c)?.id ?? cats[i % Math.max(1, cats.length)]?.id ?? null,
          department: d.d,
          priceCents: price * 100,
          compareAtCents: i % 5 === 0 ? Math.round(price * 1.25) * 100 : null,
          costCents: price * 36,
          status: "active",
          isDemo: true,
          isScaleTest: true,
          tags: d.tags,
          highlights: CATEGORY_HIGHLIGHTS[d.c],
          images: d.img.map((url) => ({ url, color: d.colors[0][0] })),
          material: d.m,
          care: careFor(d.c),
          fit: d.fit ?? "true",
          createdAt: new Date(Date.now() - (60 + (i % 300)) * 86_400_000),
        })),
      )
      .returning({ id: products.id });
    await db.insert(variants).values(
      batch.flatMap(({ d, i }, k) =>
        d.colors.flatMap(([color, hex], ci) =>
          SIZES[d.sizes].map((s, si) => ({
            productId: rows[k].id,
            color,
            colorHex: hex,
            colorFamily: familyFor(color, hex),
            size: s,
            stock: demoStock(i + 3, si + ci * 5 + 1),
            sort: ci * 10 + si,
          })),
        ),
      ),
    );
    made += size;
  }
}

export async function removeScaleTest() {
  await db.delete(products).where(eq(products.isScaleTest, true));
}
