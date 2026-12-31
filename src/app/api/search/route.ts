import { NextResponse } from "next/server";
import { getCards, getCategories, listProducts, searchTerms } from "@/lib/catalog";
import { fail, str } from "@/lib/http";

export async function GET(req: Request) {
  try {
    const p = new URL(req.url).searchParams;
    const ids = p.get("ids");
    if (ids) {
      const list = ids.split(",").map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(0, 60);
      return NextResponse.json({ ok: true, items: await getCards(list) });
    }
    const max = Number(p.get("max"));
    const filters = {
      q: str(p.get("q"), 80) || undefined,
      category: p.get("category") ? [p.get("category")!] : undefined,
      size: p.get("size") ? [p.get("size")!] : undefined,
      max: Number.isFinite(max) && max > 0 ? max * 100 : undefined,
    };
    const { items, total } = await listProducts(filters, p.get("count") ? 0 : 6);
    const terms = searchTerms(filters.q ?? "");
    const rooms = terms.length
      ? (await getCategories()).filter((c) => terms.some((t) => t.length > 1 && c.name.toLowerCase().includes(t.replace(/s$/, ""))))
      : [];
    return NextResponse.json({ ok: true, items, total, rooms: rooms.slice(0, 4) });
  } catch (e) {
    return fail(e);
  }
}
