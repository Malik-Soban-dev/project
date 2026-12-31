import Link from "next/link";
import { and, count, desc, eq, sql } from "drizzle-orm";
import { PieceTable } from "@/components/admin/panels";
import { Title } from "@/components/admin/ui";
import { db } from "@/db";
import { categories, products } from "@/db/schema";
import { guard } from "@/lib/guard";
import { getSettings } from "@/lib/settings";

const SIZE = 40;

export default async function Pieces({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; page?: string }> }) {
  await guard();
  const [{ q, status, page: raw }, s] = await Promise.all([searchParams, getSettings()]);
  const page = Math.max(1, parseInt(raw ?? "1", 10) || 1);
  const stock = sql<number | null>`(select case when bool_or(v.stock is null) then null else sum(v.stock) end from variants v where v.product_id = ${products.id})`;
  const where = and(
    q ? sql`${products.title} ilike ${`%${q.replace(/[\\%_]/g, (m) => `\\${m}`)}%`}` : undefined,
    status === "active" || status === "draft" ? eq(products.status, status) : undefined,
    status === "low" ? sql`exists (select 1 from variants v where v.product_id = ${products.id} and v.stock <= ${s.lowStockAt})` : undefined,
  );
  const [rows, [total]] = await Promise.all([
    db.select({ p: products, category: categories.name, stock, variants: sql<number>`(select count(*) from variants v where v.product_id = ${products.id})`.mapWith(Number) }).from(products).leftJoin(categories, eq(categories.id, products.categoryId)).where(where).orderBy(products.isDemo, desc(products.updatedAt), desc(products.id)).limit(SIZE).offset((page - 1) * SIZE),
    db.select({ n: count() }).from(products).where(where),
  ]);
  return (
    <>
      <Title action={<><Link href="/admin/products/import" className="btn btn-line btn-sm">Import a file</Link><Link href="/admin/products/new" className="btn btn-lac btn-sm">Add a piece</Link></>}>Pieces</Title>
      <PieceTable total={total.n} page={page} pages={Math.ceil(total.n / SIZE)} rows={rows.map((r) => ({ id: r.p.id, slug: r.p.slug, title: r.p.title, image: r.p.images[0]?.url ?? null, status: r.p.status, featured: r.p.featured, priceCents: r.p.priceCents, costCents: r.p.costCents, category: r.category, stock: r.stock === null ? null : Number(r.stock), variants: r.variants, sold: r.p.soldCount, isDemo: r.p.isDemo }))} />
    </>
  );
}
