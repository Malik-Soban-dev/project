import { NextResponse } from "next/server";
import { getPairings, type ProductCard } from "@/lib/catalog";
import { fail, readJson, str, UserError } from "@/lib/http";
import { cleanLines, findDiscount, resolveLines } from "@/lib/orders";
import type { DiscountRule } from "@/lib/pricing";

export async function POST(req: Request) {
  try {
    const body = await readJson(req);
    const resolved = await resolveLines(cleanLines(body.lines));
    const lines = resolved
      .filter((r) => r.line.stock === null || r.line.stock > 0)
      .map((r) => ({ ...r.line, qty: Math.min(r.line.qty, r.line.stock ?? 20) }));

    let discount: DiscountRule | null = null;
    let codeError: string | undefined;
    const code = str(body.code, 40);
    if (code) {
      try {
        discount = await findDiscount(code);
      } catch (e) {
        if (!(e instanceof UserError)) throw e;
        codeError = e.message;
      }
    }

    let suggestions: ProductCard[] = [];
    if (resolved.length) {
      const have = new Set(lines.map((l) => l.productId));
      suggestions = (await getPairings(resolved[0].product, 10)).filter((p) => !have.has(p.id)).slice(0, 4);
    }
    return NextResponse.json({ ok: true, lines, discount, codeError, suggestions });
  } catch (e) {
    return fail(e);
  }
}
