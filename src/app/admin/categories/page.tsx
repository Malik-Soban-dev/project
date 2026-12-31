import { asc, count, eq } from "drizzle-orm";
import { RoomList } from "@/components/admin/panels";
import { Title } from "@/components/admin/ui";
import { db } from "@/db";
import { categories, products } from "@/db/schema";
import { guard } from "@/lib/guard";

export default async function Rooms() {
  await guard();
  const rows = await db.select({ c: categories, n: count(products.id) }).from(categories).leftJoin(products, eq(products.categoryId, categories.id)).groupBy(categories.id).orderBy(asc(categories.sort), asc(categories.id));
  return (
    <>
      <Title text="Each room is a house on the street. Empty ones stay hidden until they have a piece in them.">Rooms</Title>
      <RoomList rooms={rows.map(({ c, n }) => ({ id: c.id, name: c.name, tagline: c.tagline, image: c.image ?? "", sort: c.sort, count: n }))} />
    </>
  );
}
