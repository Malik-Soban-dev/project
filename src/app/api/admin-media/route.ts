import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { media } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { fail, UserError } from "@/lib/http";

const TYPES = ["image/jpeg", "image/png", "image/webp"];

/** Photos are shrunk in the browser first, then kept in the database so nothing depends on a disk. */
export async function POST(req: Request) {
  try {
    if (req.headers.get("x-aasra") !== "1") throw new UserError("Bad request.", undefined, 403);
    await requireAdmin();
    const mime = req.headers.get("content-type") ?? "";
    if (!TYPES.includes(mime)) throw new UserError("Use a JPG, PNG or WebP photo.");
    const bytes = Buffer.from(await req.arrayBuffer());
    if (!bytes.length || bytes.length > 6_000_000) throw new UserError("That photo is too large. Keep it under 6 MB.");
    const id = randomBytes(12).toString("hex");
    await db.insert(media).values({ id, mime, bytes });
    return NextResponse.json({ ok: true, url: `/api/media/${id}` });
  } catch (e) {
    return fail(e);
  }
}
