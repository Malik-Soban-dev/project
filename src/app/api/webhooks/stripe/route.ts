import { NextResponse } from "next/server";
import { handleWebhook } from "@/lib/stripe";

export async function POST(req: Request) {
  const ok = await handleWebhook(await req.text(), req.headers.get("stripe-signature"), new URL(req.url).origin);
  return NextResponse.json({ received: ok }, { status: ok ? 200 : 400 });
}
