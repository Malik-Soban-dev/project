import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductExperience } from "@/components/product/ProductExperience";
import { getProduct } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ color?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProduct((await params).slug);
  if (!p) return { title: "Piece not found" };
  const description = (p.hook || p.description).slice(0, 180);
  return {
    title: p.title,
    description,
    openGraph: { title: `${p.title} | AASRA`, description },
  };
}

export default async function ProductPage({ params, searchParams }: Props) {
  const [p, s, q] = await Promise.all([getProduct((await params).slug), getSettings(), searchParams]);
  if (!p) notFound();

  const real = p.images.map((i) => i.url).filter((u) => u.startsWith("http"));
  const available = p.variants.some((v) => v.stock === null || v.stock > 0);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.title,
    description: p.description || p.hook,
    ...(real.length ? { image: real } : {}),
    sku: p.supplierSku || String(p.id),
    brand: { "@type": "Brand", name: "AASRA" },
    offers: {
      "@type": "Offer",
      priceCurrency: s.currency,
      price: (p.priceCents / 100).toFixed(2),
      availability: available ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
    // Sample reviews never reach search engines.
    ...(p.ratingCount > 0 && !p.isDemo ? { aggregateRating: { "@type": "AggregateRating", ratingValue: p.ratingAvg.toFixed(1), reviewCount: p.ratingCount } } : {}),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <ProductExperience product={p} color={q.color} />
    </>
  );
}
