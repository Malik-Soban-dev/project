import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ShopView, type ShopParams } from "@/components/shop/ShopView";
import { getCategories } from "@/lib/catalog";

type Props = { params: Promise<{ category: string }>; searchParams: Promise<ShopParams> };

const find = async (slug: string) => (await getCategories()).find((c) => c.slug === slug);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await find((await params).category);
  return c ? { title: c.name, description: c.tagline || `Shop ${c.name.toLowerCase()} at AASRA.` } : { title: "Room not found" };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { category } = await params;
  if (!(await find(category))) notFound();
  return <ShopView params={await searchParams} category={category} />;
}
