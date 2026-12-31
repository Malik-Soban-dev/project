import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { ProductEditor, type EditorProduct } from "@/components/admin/ProductEditor";
import { Title } from "@/components/admin/ui";
import { db } from "@/db";
import { categories, products, variants } from "@/db/schema";
import { guard } from "@/lib/guard";

const EMPTY: EditorProduct = { id: null, slug: "", title: "", wordmark: "", hook: "", description: "", categoryId: null, department: "all", priceCents: null, compareAtCents: null, costCents: null, supplierName: "", supplierUrl: "", supplierSku: "", status: "draft", featured: false, tags: [], highlights: [], images: [], material: "", care: "", fit: "true", fitNote: "", handlingDays: null, transitMinDays: null, transitMaxDays: null, variants: [] };

export default async function EditPiece({ params }: { params: Promise<{ id: string }> }) {
  await guard();
  const { id } = await params;
  const cats = await db.select({ id: categories.id, name: categories.name }).from(categories).orderBy(asc(categories.sort));
  let initial = EMPTY;
  if (id !== "new") {
    const [p] = await db.select().from(products).where(eq(products.id, Number(id) || 0));
    if (!p) notFound();
    const vs = await db.select().from(variants).where(eq(variants.productId, p.id)).orderBy(asc(variants.sort), asc(variants.id));
    initial = { ...EMPTY, ...Object.fromEntries(Object.keys(EMPTY).filter((k) => k in p).map((k) => [k, p[k as keyof typeof p]])), id: p.id, variants: vs.map((v) => ({ id: v.id, color: v.color, hex: v.colorHex, size: v.size, sku: v.sku, priceCents: v.priceCents, stock: v.stock })) } as EditorProduct;
  }
  return (
    <>
      <Link href="/admin/products" className="link mb-3 inline-flex min-h-9 items-center">All pieces</Link>
      <Title>{initial.title || "Add a piece"}</Title>
      <ProductEditor key={initial.id ?? "new"} initial={initial} categories={cats} />
    </>
  );
}
