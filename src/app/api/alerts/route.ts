import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { stockAlerts, variants } from "@/db/schema";
import { email, fail, int, rateLimit, readJson, UserError } from "@/lib/http";

export async function POST(req: Request) {
  try {
    rateLimit(req, "alerts", 10);
    const body = await readJson(req);
    const variantId = int(body.variantId);
    const [v] = await db.select({ id: variants.id }).from(variants).where(eq(variants.id, variantId));
    if (!v) throw new UserError("That size is no longer listed.");
    await db.insert(stockAlerts).values({ variantId, email: email(body.email) }).onConflictDoNothing();
    return NextResponse.json({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
