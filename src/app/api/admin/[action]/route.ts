import { after, NextResponse } from "next/server";
import { and, eq, inArray, notInArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { categories, discounts, messages, orderEvents, orders, products, reviews, stockAlerts, variants, type Highlight, type ProductImage } from "@/db/schema";
import { ADMIN_COOKIE, changePassword, claimStore, requireAdmin, SESSION_SECONDS, signIn, signOut } from "@/lib/auth";
import { SCALE_COOKIE } from "@/lib/catalog";
import { familyFor, guessColor } from "@/lib/colors";
import { slugify, type ImportProduct } from "@/lib/csv";
import { emailOrder } from "@/lib/email";
import { cookieOptions, fail, int, intOrNull, rateLimit, readJson, str, UserError } from "@/lib/http";
import { isVideo } from "@/lib/img";
import { cancelOrder } from "@/lib/orders";
import { addScaleTest, removeDemo, removeScaleTest } from "@/lib/seed";
import { saveSettings } from "@/lib/settings";
import { normaliseSize, sizeRank } from "@/lib/sizes";
import { DEFAULT_SETTINGS, type StoreSettings } from "@/lib/store-config";

type Body = Record<string, unknown>;
type Handler = (b: Body, origin: string) => Promise<unknown>;

const ids = (v: unknown) => (Array.isArray(v) ? v.map((x) => int(x)).filter((n) => n > 0).slice(0, 5000) : []);
const url = (v: unknown) => {
  const u = str(v, 2000);
  return /^(https?:\/\/|\/(api\/media|images)\/)/.test(u) ? u : "";
};

async function uniqueSlug(wanted: string, exceptId?: number) {
  const base = slugify(wanted);
  const taken = new Set(
    (await db.select({ id: products.id, slug: products.slug }).from(products).where(sql`${products.slug} = ${base} or ${products.slug} like ${`${base}-%`}`))
      .filter((r) => r.id !== exceptId)
      .map((r) => r.slug),
  );
  if (!taken.has(base)) return base;
  for (let i = 2; ; i++) if (!taken.has(`${base}-${i}`)) return `${base}-${i}`;
}

async function categoryId(name: string): Promise<number | null> {
  const clean = name.trim().slice(0, 40);
  if (!clean) return null;
  const slug = slugify(clean);
  const [hit] = await db.select({ id: categories.id }).from(categories).where(eq(categories.slug, slug));
  if (hit) return hit.id;
  const [{ next }] = await db.select({ next: sql<number>`coalesce(max(${categories.sort}), 0) + 10`.mapWith(Number) }).from(categories);
  const [made] = await db.insert(categories).values({ slug, name: clean, sort: next }).returning({ id: categories.id });
  return made.id;
}

async function recount(productId: number) {
  await db.execute(sql`
    update products set
      rating_avg = coalesce((select avg(rating)::real from reviews where product_id = ${productId} and status = 'published'), 0),
      rating_count = (select count(*)::int from reviews where product_id = ${productId} and status = 'published')
    where id = ${productId}`);
}

const saveProduct: Handler = async (b) => {
  const id = intOrNull(b.id);
  const title = str(b.title, 140);
  if (!title) throw new UserError("Give the piece a name.", "title");
  const status = ["active", "draft", "archived"].includes(str(b.status)) ? str(b.status) : "draft";
  const priceCents = int(b.priceCents);
  if (status === "active" && priceCents <= 0) throw new UserError("Set a price before putting it in the shop.", "price");
  const compare = intOrNull(b.compareAtCents);
  if (compare !== null && compare > 0 && compare <= priceCents) throw new UserError("The old price should be higher than the price, or empty.", "compare");
  const images = (Array.isArray(b.images) ? b.images : [])
    .map((i: ProductImage) => ({ url: url(i?.url), alt: str(i?.alt, 160) || undefined, color: str(i?.color, 40) || undefined }))
    .filter((i) => i.url)
    .slice(0, 20)
    // Stills first, so there is always a photo for cards, bags and emails.
    .sort((x, y) => Number(isVideo(x.url)) - Number(isVideo(y.url)));
  const highlights = (Array.isArray(b.highlights) ? b.highlights : [])
    .map((h: Highlight) => ({ title: str(h?.title, 80), body: str(h?.body, 400) }))
    .filter((h) => h.title)
    .slice(0, 6);
  const values = {
    title,
    slug: await uniqueSlug(str(b.slug, 80) || title, id ?? undefined),
    wordmark: str(b.wordmark, 40),
    hook: str(b.hook, 200),
    description: str(b.description, 6000),
    categoryId: b.newCategory ? await categoryId(str(b.newCategory, 40)) : intOrNull(b.categoryId),
    department: ["women", "men", "all"].includes(str(b.department)) ? str(b.department) : "all",
    priceCents,
    compareAtCents: compare && compare > 0 ? compare : null,
    costCents: intOrNull(b.costCents),
    supplierName: str(b.supplierName, 80),
    supplierUrl: url(b.supplierUrl),
    supplierSku: str(b.supplierSku, 80),
    status,
    featured: Boolean(b.featured),
    tags: (Array.isArray(b.tags) ? b.tags : []).map((t) => str(t, 40)).filter(Boolean).slice(0, 20),
    highlights,
    images,
    material: str(b.material, 300),
    care: str(b.care, 400),
    fit: ["small", "true", "large"].includes(str(b.fit)) ? str(b.fit) : "true",
    fitNote: str(b.fitNote, 300),
    handlingDays: intOrNull(b.handlingDays),
    transitMinDays: intOrNull(b.transitMinDays),
    transitMaxDays: intOrNull(b.transitMaxDays),
    updatedAt: new Date(),
  };
  const rows = (Array.isArray(b.variants) ? (b.variants as Body[]) : []).slice(0, 300).map((v, i) => {
    const color = str(v.color, 40);
    const hex = /^#[0-9a-f]{6}$/i.test(str(v.hex)) ? str(v.hex) : color ? guessColor(color).hex : "";
    return {
      id: intOrNull(v.id),
      color,
      colorHex: hex,
      colorFamily: color ? familyFor(color, hex) : "",
      size: normaliseSize(str(v.size, 24)),
      sku: str(v.sku, 60),
      priceCents: intOrNull(v.priceCents),
      stock: intOrNull(v.stock) === null ? null : Math.max(0, int(v.stock)),
      sort: i,
    };
  });
  if (!rows.length) rows.push({ id: null, color: "", colorHex: "", colorFamily: "", size: "One size", sku: "", priceCents: null, stock: null, sort: 0 });

  return db.transaction(async (tx) => {
    const [p] = id
      ? await tx.update(products).set(values).where(eq(products.id, id)).returning({ id: products.id, slug: products.slug })
      : await tx.insert(products).values(values).returning({ id: products.id, slug: products.slug });
    if (!p) throw new UserError("That piece no longer exists.");
    const keep = rows.map((r) => r.id).filter((x): x is number => x !== null);
    await tx.delete(variants).where(and(eq(variants.productId, p.id), keep.length ? notInArray(variants.id, keep) : undefined));
    for (const { id: vid, ...r } of rows) {
      if (vid) await tx.update(variants).set(r).where(and(eq(variants.id, vid), eq(variants.productId, p.id)));
      else await tx.insert(variants).values({ ...r, productId: p.id });
    }
    return p;
  });
};

const importProducts: Handler = async (b) => {
  const list = (Array.isArray(b.products) ? (b.products as ImportProduct[]) : []).slice(0, 100);
  const factor = Math.min(20, Math.max(0, Number(b.markup) || 0));
  const publish = Boolean(b.publish);
  let created = 0;
  let updated = 0;
  for (const p of list) {
    const title = str(p.title, 140);
    if (!title) continue;
    const cost = intOrNull(p.costCents);
    const base = int(p.priceCents);
    const price = factor && cost ? Math.max(100, Math.round((cost * factor) / 100) * 100) : base;
    const slug = slugify(str(p.slug, 80) || title);
    const values = {
      title,
      description: str(p.description, 6000),
      categoryId: await categoryId(str(p.category, 40)),
      priceCents: price,
      compareAtCents: intOrNull(p.compareAtCents) && int(p.compareAtCents) > price ? int(p.compareAtCents) : null,
      costCents: cost,
      supplierName: str(p.supplierName, 80),
      supplierUrl: url(p.supplierUrl),
      tags: (p.tags ?? []).map((t) => str(t, 40)).filter(Boolean),
      images: (p.images ?? []).map((i) => ({ url: url(i.url), color: str(i.color, 40) || undefined })).filter((i) => i.url).slice(0, 20),
      status: publish && p.active && price > 0 ? "active" : "draft",
      updatedAt: new Date(),
    };
    const vs = (p.variants ?? []).slice(0, 150).map((v) => {
      const color = str(v.color, 40);
      const g = guessColor(color);
      const own = intOrNull(v.priceCents);
      return {
        color,
        colorHex: color ? g.hex : "",
        colorFamily: color ? familyFor(color, g.hex) : "",
        size: normaliseSize(str(v.size, 24)),
        sku: str(v.sku, 60),
        priceCents: !factor && own && own !== price ? own : null,
        stock: intOrNull(v.stock),
      };
    });
    // Suppliers list sizes in any order. Shoppers expect S before L.
    const order = [...new Set(vs.map((v) => v.color))];
    vs.sort((x, y) => order.indexOf(x.color) - order.indexOf(y.color) || sizeRank(x.size) - sizeRank(y.size));
    await db.transaction(async (tx) => {
      const [hit] = await tx.select({ id: products.id }).from(products).where(eq(products.slug, slug));
      const pid = hit
        ? (await tx.update(products).set(values).where(eq(products.id, hit.id)).returning({ id: products.id }))[0].id
        : (await tx.insert(products).values({ ...values, slug }).returning({ id: products.id }))[0].id;
      await tx.delete(variants).where(eq(variants.productId, pid));
      await tx.insert(variants).values((vs.length ? vs : [{ color: "", colorHex: "", colorFamily: "", size: "One size", sku: "", priceCents: null, stock: null }]).map((v, i) => ({ ...v, productId: pid, sort: i })));
      if (hit) updated++;
      else created++;
    });
  }
  return { created, updated };
};

const settingsPatch = (b: Body): Partial<StoreSettings> => {
  const out: Body = {};
  for (const [k, base] of Object.entries(DEFAULT_SETTINGS)) {
    if (!(k in b)) continue;
    const v = b[k];
    if (typeof base === "number") out[k] = Math.max(0, int(v));
    else if (typeof base === "boolean") out[k] = Boolean(v);
    else if (k === "bundleTiers") {
      out[k] = (Array.isArray(v) ? (v as Body[]) : []).map((t) => ({ qty: int(t.qty), percent: Math.min(80, int(t.percent)) })).filter((t) => t.qty > 1 && t.percent > 0).slice(0, 5);
    } else if (Array.isArray(base)) out[k] = (Array.isArray(v) ? v : []).map((t) => str(t, 140)).filter(Boolean).slice(0, 6);
    else out[k] = str(v, 400);
  }
  if ("heroLines" in out && !(out.heroLines as string[]).length) out.heroLines = DEFAULT_SETTINGS.heroLines;
  if ("cutoffHour" in out) out.cutoffHour = Math.min(23, out.cutoffHour as number);
  if ("timezone" in out) {
    try {
      new Intl.DateTimeFormat("en", { timeZone: out.timezone as string });
    } catch {
      throw new UserError("That time zone isn't recognised.", "timezone");
    }
  }
  if ("transitMinDays" in out && (out.transitMaxDays as number) < (out.transitMinDays as number)) throw new UserError("The longest delivery time should be at least the shortest.", "transitMaxDays");
  return out as Partial<StoreSettings>;
};

const HANDLERS: Record<string, Handler> = {
  "product.save": saveProduct,
  "product.delete": async (b) => { await db.delete(products).where(inArray(products.id, ids(b.ids))); },
  "product.status": async (b) => {
    const status = ["active", "draft", "archived"].includes(str(b.status)) ? str(b.status) : "draft";
    const list = ids(b.ids);
    const done = await db.update(products).set({ status, updatedAt: new Date() }).where(and(inArray(products.id, list), status === "active" ? sql`${products.priceCents} > 0` : undefined)).returning({ id: products.id });
    return { changed: done.length, skipped: list.length - done.length };
  },
  "product.feature": async (b) => { await db.update(products).set({ featured: Boolean(b.featured) }).where(eq(products.id, int(b.id))); },
  "product.adjust": async (b) => {
    const pct = Math.max(-90, Math.min(300, Number(b.percent) || 0));
    await db.update(products).set({ priceCents: sql`greatest(100, round(${products.priceCents} * ${1 + pct / 100}::numeric / 100) * 100)::int`, updatedAt: new Date() }).where(inArray(products.id, ids(b.ids)));
  },
  import: importProducts,
  "category.save": async (b) => {
    const name = str(b.name, 40);
    if (!name) throw new UserError("Give the room a name.", "name");
    const values = { name, tagline: str(b.tagline, 140), image: url(b.image) || null, sort: int(b.sort) };
    const id = intOrNull(b.id);
    if (id) await db.update(categories).set(values).where(eq(categories.id, id));
    else await db.insert(categories).values({ ...values, slug: slugify(name) }).onConflictDoUpdate({ target: categories.slug, set: values });
  },
  "category.delete": async (b) => { await db.delete(categories).where(eq(categories.id, int(b.id))); },
  "discount.save": async (b) => {
    const code = str(b.code, 30).toUpperCase().replace(/\s+/g, "");
    if (code.length < 3) throw new UserError("Codes need at least 3 characters.", "code");
    const kind = ["percent", "fixed", "shipping"].includes(str(b.kind)) ? str(b.kind) : "percent";
    const value = kind === "shipping" ? 0 : int(b.value);
    if (kind === "percent" && (value < 1 || value > 90)) throw new UserError("Choose a percentage between 1 and 90.", "value");
    if (kind === "fixed" && value < 1) throw new UserError("Set an amount to take off.", "value");
    const ends = str(b.endsAt, 40);
    const values = { code, kind, value, minSubtotalCents: Math.max(0, int(b.minSubtotalCents)), firstOrderOnly: Boolean(b.firstOrderOnly), usageLimit: intOrNull(b.usageLimit), endsAt: ends ? new Date(`${ends.slice(0, 10)}T23:59:59Z`) : null, active: b.active !== false };
    await db.insert(discounts).values(values).onConflictDoUpdate({ target: discounts.code, set: values });
  },
  "discount.delete": async (b) => { await db.delete(discounts).where(eq(discounts.id, int(b.id))); },
  "order.update": async (b, origin) => {
    const id = int(b.id);
    const status = str(b.status, 20);
    if (!["placed", "preparing", "shipped", "delivered", "cancelled"].includes(status)) throw new UserError("Unknown status.");
    const [before] = await db.select().from(orders).where(eq(orders.id, id));
    if (!before) throw new UserError("That order no longer exists.");
    if (before.status === "cancelled" && status !== "cancelled") throw new UserError("This order was cancelled and its stock went back on sale. Ask the customer to order again.");
    const link = str(b.trackingUrl, 500);
    await db.update(orders).set({
      carrier: str(b.carrier, 60),
      trackingNumber: str(b.trackingNumber, 80),
      trackingUrl: /^https?:\/\//.test(link) ? link : "",
      adminNote: str(b.adminNote, 1000),
      updatedAt: new Date(),
      ...(status === "delivered" && before.paymentMethod === "cod" ? { paymentStatus: "paid" } : {}),
    }).where(eq(orders.id, id));
    if (status === before.status) return;
    if (status === "cancelled") {
      await cancelOrder(id, "Cancelled by the shop");
      after(() => emailOrder(id, "cancelled", origin));
      return;
    }
    await db.update(orders).set({ status }).where(eq(orders.id, id));
    await db.insert(orderEvents).values({ orderId: id, status });
    if (status === "shipped" || status === "delivered") after(() => emailOrder(id, status, origin));
  },
  "review.status": async (b) => {
    const [r] = await db.update(reviews).set({ status: str(b.status) === "published" ? "published" : "hidden" }).where(eq(reviews.id, int(b.id))).returning({ productId: reviews.productId });
    if (r) await recount(r.productId);
  },
  "review.delete": async (b) => {
    const [r] = await db.delete(reviews).where(eq(reviews.id, int(b.id))).returning({ productId: reviews.productId });
    if (r) await recount(r.productId);
  },
  "message.status": async (b) => { await db.update(messages).set({ status: str(b.status) === "done" ? "done" : "open" }).where(eq(messages.id, int(b.id))); },
  "alert.done": async (b) => { await db.update(stockAlerts).set({ notified: true }).where(inArray(stockAlerts.id, ids(b.ids))); },
  "settings.save": async (b) => saveSettings(settingsPatch(b)),
  "demo.remove": async () => removeDemo(),
  "scale.add": async (b) => addScaleTest(Math.min(3000, Math.max(1, int(b.count, 1000)))),
  "scale.remove": async () => removeScaleTest(),
  password: async (b) => changePassword(str(b.current, 200), str(b.next, 200)),
};

export async function POST(req: Request, { params }: { params: Promise<{ action: string }> }) {
  try {
    const { action } = await params;
    const body = await readJson<Body>(req);
    if (action === "claim" || action === "login") {
      rateLimit(req, "login", 8);
      const password = str(body.password, 200);
      const token = action === "claim" ? await claimStore(password) : await signIn(password);
      const res = NextResponse.json({ ok: true });
      res.cookies.set(ADMIN_COOKIE, token, cookieOptions(req, SESSION_SECONDS));
      return res;
    }
    if (action === "logout") {
      await signOut();
      const res = NextResponse.json({ ok: true });
      res.cookies.set(ADMIN_COOKIE, "", cookieOptions(req, 0));
      return res;
    }
    await requireAdmin();
    const handler = HANDLERS[action];
    if (!handler) throw new UserError("Unknown action.", undefined, 404);
    const result = await handler(body, req.headers.get("origin") || new URL(req.url).origin);
    const res = NextResponse.json({ ok: true, result: result ?? null });
    // Once the demo stock is gone, stop previewing a slice of it.
    if (action === "demo.remove") res.cookies.set(SCALE_COOKIE, "", cookieOptions(req, 0));
    return res;
  } catch (e) {
    return fail(e);
  }
}
