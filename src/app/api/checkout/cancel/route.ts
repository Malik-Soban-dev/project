import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { fail, rateLimit, readJson, str } from "@/lib/http";
import { cancelOrder } from "@/lib/orders";
import { confirmCardPayment } from "@/lib/stripe";

/** Someone came back from the card page without paying. Release the stock, unless the payment did land. */
export async function POST(req: Request) {
  try {
    rateLimit(req, "cancel", 10);
    const token = str((await readJson(req)).token, 80);
    const [order] = await db.select().from(orders).where(eq(orders.token, token));
    if (order && !(await confirmCardPayment(order))) await cancelOrder(order.id, "Left the card payment page", true);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
