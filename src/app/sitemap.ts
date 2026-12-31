import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { products } from "@/db/schema";
import { getCategories } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const h = await headers();
  const site = process.env.NEXT_PUBLIC_SITE_URL || `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
  const [cats, rows] = await Promise.all([
    getCategories(),
    db.select({ slug: products.slug, updatedAt: products.updatedAt }).from(products).where(eq(products.status, "active")).limit(45_000),
  ]);
  return [
    ...["", "/shop", "/story", "/help", "/size-guide"].map((p) => ({ url: `${site}${p}` })),
    ...cats.map((c) => ({ url: `${site}/shop/${c.slug}` })),
    ...rows.map((p) => ({ url: `${site}/p/${p.slug}`, lastModified: p.updatedAt })),
  ];
}
