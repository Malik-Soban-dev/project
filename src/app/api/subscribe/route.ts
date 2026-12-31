import { NextResponse } from "next/server";
import { db } from "@/db";
import { subscribers } from "@/db/schema";
import { email, fail, rateLimit, readJson, str } from "@/lib/http";
import { findDiscount } from "@/lib/orders";
import { getSettings } from "@/lib/settings";

export async function POST(req: Request) {
  try {
    rateLimit(req, "subscribe", 8);
    const body = await readJson(req);
    const address = email(body.email);
    await db.insert(subscribers).values({ email: address, source: str(body.source, 30) || "footer" }).onConflictDoNothing();
    const { welcomeCode } = await getSettings();
    // Only hand out the code if it would work at checkout.
    const discount = welcomeCode ? await findDiscount(welcomeCode, address).catch(() => null) : null;
    return NextResponse.json({ ok: true, discount });
  } catch (e) {
    return fail(e);
  }
}
