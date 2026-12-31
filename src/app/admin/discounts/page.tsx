import { desc } from "drizzle-orm";
import { DiscountList } from "@/components/admin/panels";
import { Title } from "@/components/admin/ui";
import { db } from "@/db";
import { discounts } from "@/db/schema";
import { guard } from "@/lib/guard";

export default async function Discounts() {
  await guard();
  const rows = await db.select().from(discounts).orderBy(desc(discounts.id));
  return (
    <>
      <Title text="Codes work on top of the money off for taking several pieces, so check what you keep before going high.">Discounts</Title>
      <DiscountList rows={rows.map((d) => ({ ...d, endsAt: d.endsAt?.toISOString() ?? null }))} />
    </>
  );
}
