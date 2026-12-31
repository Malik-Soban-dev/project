import { randomBytes } from "node:crypto";
import { and, asc, count, eq, inArray, isNull, ne, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { checkouts, discounts, orderEvents, orderItems, orders, products, variants } from "@/db/schema";
import { deliveryWindow } from "./delivery";
import { UserError } from "./http";
import { isVideo } from "./img";
import { priceBag, type DiscountRule } from "./pricing";
import { getSettings } from "./settings";
import type { StoreSettings } from "./store-config";

export type BagLineInput = { variantId: number; qty: number };

export type BagLine = {
  variantId: number;
  productId: number;
  slug: string;
  title: string;
  color: string;
  hex: string;
  size: string;
  image: string | null;
  unitCents: number;
  compareAtCents: number | null;
  stock: number | null;
  qty: number;
};

export function cleanLines(input: unknown): BagLineInput[] {
  if (!Array.isArray(input)) return [];
  const merged = new Map<number, number>();
  for (const raw of input.slice(0, 60)) {
    const variantId = Number((raw as BagLineInput)?.variantId);
    const qty = Math.min(20, Math.max(0, Math.trunc(Number((raw as BagLineInput)?.qty))));
    if (Number.isInteger(variantId) && variantId > 0 && qty > 0) {
      merged.set(variantId, Math.min(20, (merged.get(variantId) ?? 0) + qty));
    }
  }
  return [...merged].map(([variantId, qty]) => ({ variantId, qty }));
}

/** Prices and stock always come from the database, never from the browser. */
export async function resolveLines(input: BagLineInput[]) {
  if (!input.length) return [];
  const rows = await db
    .select({ v: variants, p: products })
    .from(variants)
    .innerJoin(products, eq(products.id, variants.productId))
    .where(
      and(
        inArray(
          variants.id,
          input.map((l) => l.variantId),
        ),
        eq(products.status, "active"),
      ),
    );
  return input.flatMap((l) => {
    const row = rows.find((r) => r.v.id === l.variantId);
    if (!row) return [];
    const { v, p } = row;
    const stills = p.images.filter((i) => !isVideo(i.url));
    const image = stills.find((i) => i.color && i.color === v.color)?.url ?? stills[0]?.url ?? null;
    return [
      {
        line: {
          variantId: v.id,
          productId: p.id,
          slug: p.slug,
          title: p.title,
          color: v.color,
          hex: v.colorHex,
          size: v.size,
          image,
          unitCents: v.priceCents ?? p.priceCents,
          compareAtCents: p.compareAtCents,
          stock: v.stock,
          qty: l.qty,
        } satisfies BagLine,
        product: p,
        variant: v,
      },
    ];
  });
}

export async function findDiscount(code: string, email?: string): Promise<DiscountRule> {
  const [d] = await db.select().from(discounts).where(eq(discounts.code, code.trim().toUpperCase()));
  if (!d || !d.active) throw new UserError("We don't recognise that code. Check the spelling.", "code");
  if (d.endsAt && d.endsAt < new Date()) throw new UserError("That code has expired.", "code");
  if (d.usageLimit != null && d.usedCount >= d.usageLimit) {
    throw new UserError("That code has been fully used.", "code");
  }
  if (d.firstOrderOnly && email) {
    const [prior] = await db
      .select({ n: count() })
      .from(orders)
      .where(and(eq(orders.email, email), ne(orders.status, "cancelled")));
    if (prior.n > 0) throw new UserError("That code is for a first order only.", "code");
  }
  return { code: d.code, kind: d.kind, value: d.value, minSubtotalCents: d.minSubtotalCents };
}

export type OrderInput = {
  lines: BagLineInput[];
  email: string;
  phone: string;
  name: string;
  address1: string;
  address2: string;
  city: string;
  region: string;
  postcode: string;
  country: string;
  method: "standard" | "express";
  payment: "cod" | "card";
  code: string;
  note: string;
  giftNote: string;
  checkoutToken: string;
  expectedTotal: number;
};

export function etaFor(
  s: StoreSettings,
  items: { handlingDays: number | null; transitMinDays: number | null; transitMaxDays: number | null }[],
  method: "standard" | "express",
) {
  // A bag arrives when its slowest piece does.
  const worst = (pick: (i: (typeof items)[number]) => number | null, base: number) =>
    Math.max(...items.map((i) => pick(i) ?? base), items.length ? 0 : base);
  return deliveryWindow({
    handlingDays: worst((i) => i.handlingDays, s.handlingDays),
    transitMinDays: method === "express" ? s.expressMinDays : worst((i) => i.transitMinDays, s.transitMinDays),
    transitMaxDays: method === "express" ? s.expressMaxDays : worst((i) => i.transitMaxDays, s.transitMaxDays),
    cutoffHour: s.cutoffHour,
    timezone: s.timezone,
  });
}

export async function createOrder(input: OrderInput) {
  const s = await getSettings();
  const resolved = await resolveLines(input.lines);
  if (!resolved.length) throw new UserError("Your bag is empty. Add a piece before checking out.");
  if (resolved.length !== input.lines.length) {
    throw new UserError("A piece in your bag is no longer sold. We've refreshed the bag for you.", "bag", 409);
  }
  const discount = input.code ? await findDiscount(input.code, input.email) : null;
  const priced = priceBag(
    resolved.map((r) => r.line),
    s,
    { discount, method: input.method, cod: input.payment === "cod" },
  );
  if (input.expectedTotal && input.expectedTotal !== priced.total) {
    throw new UserError("A price changed while you were checking out. Look over the new total, then place the order.", "total", 409);
  }
  const eta = etaFor(
    s,
    resolved.map((r) => r.product),
    input.method,
  );

  return db.transaction(async (tx) => {
    for (const { line } of resolved) {
      const updated = await tx
        .update(variants)
        .set({ stock: sql`case when ${variants.stock} is null then null else ${variants.stock} - ${line.qty} end` })
        .where(and(eq(variants.id, line.variantId), sql`(${variants.stock} is null or ${variants.stock} >= ${line.qty})`))
        .returning({ id: variants.id });
      if (!updated.length) {
        const label = [line.title, line.size].filter(Boolean).join(", ");
        throw new UserError(
          line.stock ? `Only ${line.stock} left of ${label}. Lower the quantity to continue.` : `${label} just sold out. Remove it to continue.`,
          "bag",
          409,
        );
      }
    }
    const next = await tx.execute(sql`select nextval(pg_get_serial_sequence('orders', 'id')) as id`);
    const id = Number((next.rows[0] as { id: string }).id);
    const token = randomBytes(18).toString("base64url");
    const [order] = await tx
      .insert(orders)
      .values({
        id,
        number: `A${1000 + id}`,
        token,
        email: input.email,
        phone: input.phone,
        name: input.name,
        address1: input.address1,
        address2: input.address2,
        city: input.city,
        region: input.region,
        postcode: input.postcode,
        country: input.country,
        currency: s.currency,
        subtotalCents: priced.subtotal,
        bundleCents: priced.bundle,
        discountCents: priced.discount,
        shippingCents: priced.shipping,
        feeCents: priced.fee,
        totalCents: priced.total,
        discountCode: discount?.code ?? null,
        shippingMethod: input.method,
        paymentMethod: input.payment,
        paymentStatus: input.payment === "card" ? "awaiting" : "pending",
        note: input.note,
        giftNote: input.giftNote,
        etaFrom: new Date(eta.from),
        etaTo: new Date(eta.to),
      })
      .returning();
    await tx.insert(orderItems).values(
      resolved.map(({ line, product, variant }) => ({
        orderId: id,
        productId: product.id,
        variantId: line.variantId,
        title: line.title,
        slug: line.slug,
        color: line.color,
        size: line.size,
        sku: variant.sku || product.supplierSku,
        image: line.image,
        unitCents: line.unitCents,
        costCents: product.costCents ?? 0,
        qty: line.qty,
        supplierName: product.supplierName,
        supplierUrl: product.supplierUrl,
      })),
    );
    await tx.insert(orderEvents).values({ orderId: id, status: "placed" });
    for (const { line } of resolved) {
      await tx
        .update(products)
        .set({ soldCount: sql`${products.soldCount} + ${line.qty}` })
        .where(eq(products.id, line.productId));
    }
    if (discount) {
      await tx
        .update(discounts)
        .set({ usedCount: sql`${discounts.usedCount} + 1` })
        .where(eq(discounts.code, discount.code));
    }
    await tx
      .update(checkouts)
      .set({ orderId: id, updatedAt: new Date() })
      .where(and(isNull(checkouts.orderId), or(eq(checkouts.email, input.email), eq(checkouts.token, input.checkoutToken))));
    return order;
  });
}

/** Cancel an order and put its stock back. Safe to call twice. */
export async function cancelOrder(orderId: number, note: string, onlyIfAwaiting = false) {
  return db.transaction(async (tx) => {
    const [o] = await tx
      .update(orders)
      .set({ status: "cancelled", updatedAt: new Date() })
      .where(
        and(
          eq(orders.id, orderId),
          ne(orders.status, "cancelled"),
          onlyIfAwaiting ? eq(orders.paymentStatus, "awaiting") : undefined,
        ),
      )
      .returning();
    if (!o) return false;
    const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, orderId));
    for (const i of items) {
      if (i.variantId) {
        await tx
          .update(variants)
          .set({ stock: sql`case when ${variants.stock} is null then null else ${variants.stock} + ${i.qty} end` })
          .where(eq(variants.id, i.variantId));
      }
      if (i.productId) {
        await tx
          .update(products)
          .set({ soldCount: sql`greatest(0, ${products.soldCount} - ${i.qty})` })
          .where(eq(products.id, i.productId));
      }
    }
    if (o.discountCode) {
      await tx
        .update(discounts)
        .set({ usedCount: sql`greatest(0, ${discounts.usedCount} - 1)` })
        .where(eq(discounts.code, o.discountCode));
    }
    await tx.insert(orderEvents).values({ orderId, status: "cancelled", note });
    return true;
  });
}

export async function getOrder(where: { token: string } | { id: number }) {
  const [order] = await db
    .select()
    .from(orders)
    .where("token" in where ? eq(orders.token, where.token) : eq(orders.id, where.id));
  if (!order) return null;
  const [items, log] = await Promise.all([
    db.select().from(orderItems).where(eq(orderItems.orderId, order.id)).orderBy(asc(orderItems.id)),
    db.select().from(orderEvents).where(eq(orderEvents.orderId, order.id)).orderBy(asc(orderEvents.id)),
  ]);
  return { ...order, items, log };
}
