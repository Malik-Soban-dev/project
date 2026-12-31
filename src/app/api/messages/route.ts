import { NextResponse } from "next/server";
import { db } from "@/db";
import { messages } from "@/db/schema";
import { email, fail, intOrNull, rateLimit, readJson, str, UserError } from "@/lib/http";

export async function POST(req: Request) {
  try {
    rateLimit(req, "messages", 5);
    const b = await readJson(req);
    const body = str(b.body, 2000);
    if (body.length < 5) throw new UserError("Tell us a little more so we can help.", "body");
    const name = str(b.name, 80);
    if (!name) throw new UserError("Add your name so we know who to reply to.", "name");
    await db.insert(messages).values({ name, email: email(b.email), body, productId: intOrNull(b.productId), productTitle: str(b.productTitle, 140) });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
