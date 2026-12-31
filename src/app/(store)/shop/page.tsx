import type { Metadata } from "next";
import { ShopView, type ShopParams } from "@/components/shop/ShopView";

export async function generateMetadata({ searchParams }: { searchParams: Promise<ShopParams> }): Promise<Metadata> {
  const q = (await searchParams).q;
  return q ? { title: `Results for ${Array.isArray(q) ? q[0] : q}`, robots: { index: false } } : { title: "Shop everything", description: "Every AASRA piece in one place. Narrow it down by room, size, colour or price." };
}

export default async function ShopPage({ searchParams }: { searchParams: Promise<ShopParams> }) {
  return <ShopView params={await searchParams} />;
}
