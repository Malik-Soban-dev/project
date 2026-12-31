import { NextResponse } from "next/server";
import { and, eq, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, orders, reviews } from "@/db/schema";
import { email, fail, int, rateLimit, readJson, str, UserError } from "@/lib/http";

/** Only people who bought the piece can review it. Reviews wait for the owner before going live. */
export async function POST(req: Request) {
  try {
    rateLimit(req, "reviews", 6);
    const b = await readJson(req);
    const productId = int(b.productId);
    const rating = int(b.rating);
    if (rating < 1 || rating > 5) throw new UserError("Pick a star rating first.", "rating");
    const text = str(b.body, 2000);
    if (text.length < 10) throw new UserError("Write a sentence or two about how it fits and feels.", "body");
    const number = str(b.order, 20).toUpperCase().replace(/^#/, "");
    const [match] = await db
      .select({ id: orders.id, name: orders.name, size: orderItems.size })
      .from(orders)
      .innerJoin(orderItems, eq(orderItems.orderId, orders.id))
      .where(
        and(
          eq(orders.number, number),
          sql`lower(${orders.email}) = ${email(b.email)}`,
          eq(orderItems.productId, productId),
          ne(orders.status, "cancelled"),
        ),
      );
    if (!match) throw new UserError("We couldn't match that order number and email to this piece.", "order");
    const [dupe] = await db.select({ id: reviews.id }).from(reviews).where(and(eq(reviews.orderId, match.id), eq(reviews.productId, productId)));
    if (dupe) throw new UserError("You've already reviewed this piece. Thank you.");
    const parts = (str(b.name, 60) || match.name).split(" ");
    await db.insert(reviews).values({
      productId,
      orderId: match.id,
      name: parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : parts[0],
      rating,
      title: str(b.title, 100),
      body: text,
      size: match.size === "One size" ? "" : match.size,
      fit: ["small", "true", "large"].includes(str(b.fit)) ? str(b.fit) : "true",
      verified: true,
      status: "pending",
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
