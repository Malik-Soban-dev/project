import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { and, desc, eq, isNull, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { checkouts } from "@/db/schema";
import { email, fail, rateLimit, readJson, str } from "@/lib/http";
import { cleanLines, resolveLines } from "@/lib/orders";

/** Keeps the bag under the shopper's email so the owner can send it back to them. */
export async function POST(req: Request) {
  try {
    rateLimit(req, "save", 30);
    const b = await readJson(req);
    const resolved = await resolveLines(cleanLines(b.lines));
    if (!resolved.length) return NextResponse.json({ ok: true });
    const values = {
      email: email(b.email),
      phone: str(b.phone, 40),
      name: str(b.name, 120),
      lines: resolved.map(({ line: l }) => ({ variantId: l.variantId, qty: l.qty, title: l.title, color: l.color, size: l.size, image: l.image, unitCents: l.unitCents })),
      subtotalCents: resolved.reduce((a, { line }) => a + line.unitCents * line.qty, 0),
      updatedAt: new Date(),
    };
    const token = str(b.token, 80);
    // Blur events can land together, so writes for one email take turns.
    const saved = await db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${values.email}))`);
      const match = token ? or(eq(checkouts.token, token), eq(checkouts.email, values.email)) : eq(checkouts.email, values.email);
      const [open] = await tx.select({ id: checkouts.id }).from(checkouts).where(and(isNull(checkouts.orderId), match)).orderBy(desc(checkouts.updatedAt)).limit(1);
      if (open) {
        await tx.update(checkouts).set(values).where(eq(checkouts.id, open.id));
        return token || null;
      }
      const fresh = randomBytes(15).toString("base64url");
      await tx.insert(checkouts).values({ ...values, token: fresh });
      return fresh;
    });
    // A bag link is private, so typing someone's email never returns theirs.
    return NextResponse.json({ ok: true, ...(saved ? { token: saved } : {}) });
  } catch (e) {
    return fail(e);
  }
}
