import { NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { email, fail, rateLimit, readJson, str, UserError } from "@/lib/http";

export async function POST(req: Request) {
  try {
    rateLimit(req, "lookup", 10);
    const b = await readJson(req);
    const number = str(b.number, 20).toUpperCase().replace(/^#/, "");
    if (!number) throw new UserError("Add your order number. It starts with an A.", "number");
    const [o] = await db.select({ token: orders.token }).from(orders).where(and(eq(orders.number, number), sql`lower(${orders.email}) = ${email(b.email)}`));
    if (!o) throw new UserError("We can't find an order with that number and email. Check both and try again.", "number", 404);
    return NextResponse.json({ ok: true, token: o.token });
  } catch (e) {
    return fail(e);
  }
}
