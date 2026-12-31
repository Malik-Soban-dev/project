import { createHmac, timingSafeEqual } from "node:crypto";
import { and, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { orderEvents, orders } from "@/db/schema";
import { emailOrder } from "./email";
import { cancelOrder } from "./orders";

/** Card payments switch on by themselves once STRIPE_SECRET_KEY is set. */
const API = "https://api.stripe.com/v1";

async function call<T>(path: string, body?: Record<string, string>): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
      ...(body ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
    },
    body: body ? new URLSearchParams(body).toString() : undefined,
    cache: "no-store",
  });
  const json = (await res.json()) as T & { error?: { message?: string } };
  if (!res.ok) throw new Error(`Stripe: ${json.error?.message ?? res.status}`);
  return json;
}

type Order = typeof orders.$inferSelect;
type Session = { id: string; url: string | null; payment_status: string; client_reference_id: string | null };

export async function startCardPayment(order: Order, pieces: number, origin: string): Promise<string> {
  const session = await call<Session>("/checkout/sessions", {
    mode: "payment",
    customer_email: order.email,
    client_reference_id: order.number,
    success_url: `${origin}/order/${order.token}?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/checkout?cancelled=${order.token}`,
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": order.currency.toLowerCase(),
    "line_items[0][price_data][unit_amount]": String(order.totalCents),
    "line_items[0][price_data][product_data][name]": `AASRA order ${order.number}`,
    "line_items[0][price_data][product_data][description]": `${pieces} ${pieces === 1 ? "piece" : "pieces"}, delivery included`,
    "metadata[order_number]": order.number,
  });
  if (!session.url) throw new Error("Stripe returned no checkout URL");
  await db.update(orders).set({ stripeSessionId: session.id }).where(eq(orders.id, order.id));
  return session.url;
}

async function markPaid(sessionId: string, origin: string) {
  const [o] = await db
    .update(orders)
    .set({ paymentStatus: "paid", updatedAt: new Date() })
    .where(and(eq(orders.stripeSessionId, sessionId), ne(orders.paymentStatus, "paid")))
    .returning({ id: orders.id });
  if (!o) return;
  await db.insert(orderEvents).values({ orderId: o.id, status: "paid", note: "Card payment received" });
  await emailOrder(o.id, "placed", origin);
}

export async function confirmCardPayment(order: Order, origin = "") {
  if (order.paymentStatus !== "awaiting" || !order.stripeSessionId || !process.env.STRIPE_SECRET_KEY) return false;
  try {
    const session = await call<Session>(`/checkout/sessions/${encodeURIComponent(order.stripeSessionId)}`);
    if (session.payment_status !== "paid" || session.client_reference_id !== order.number) return false;
    await markPaid(session.id, origin);
    return true;
  } catch (e) {
    console.error(e);
    return false;
  }
}

export async function handleWebhook(payload: string, signature: string | null, origin: string): Promise<boolean> {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !signature) return false;
  const parts = signature.split(",").map((p) => p.split("=") as [string, string]);
  const t = parts.find(([k]) => k === "t")?.[1];
  if (!t || Math.abs(Date.now() / 1000 - Number(t)) > 300) return false;
  const expected = Buffer.from(createHmac("sha256", secret).update(`${t}.${payload}`).digest("hex"));
  const valid = parts.some(([k, v]) => {
    const given = Buffer.from(v ?? "");
    return k === "v1" && given.length === expected.length && timingSafeEqual(given, expected);
  });
  if (!valid) return false;
  const event = JSON.parse(payload) as { type: string; data: { object: Session } };
  const session = event.data.object;
  if (["checkout.session.completed", "checkout.session.async_payment_succeeded"].includes(event.type) && session.payment_status === "paid") {
    await markPaid(session.id, origin);
  }
  if (["checkout.session.expired", "checkout.session.async_payment_failed"].includes(event.type)) {
    const [o] = await db.select({ id: orders.id }).from(orders).where(eq(orders.stripeSessionId, session.id));
    if (o) await cancelOrder(o.id, "Card payment was never finished", true);
  }
  return true;
}
