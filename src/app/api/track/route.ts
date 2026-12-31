import { NextResponse } from "next/server";
import { db } from "@/db";
import { events } from "@/db/schema";
import { fail, intOrNull, rateLimit, readJson, str } from "@/lib/http";

const TYPES = new Set(["view", "product_view", "bag_add", "checkout_start", "purchase"]);

export async function POST(req: Request) {
  try {
    rateLimit(req, "track", 120);
    const body = await readJson(req);
    const type = str(body.type, 30);
    const sessionId = str(body.sessionId, 60);
    if (TYPES.has(type) && sessionId) {
      await db.insert(events).values({ type, sessionId, productId: intOrNull(body.productId), path: str(body.path, 200) });
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
