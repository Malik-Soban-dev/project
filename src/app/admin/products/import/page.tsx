import Link from "next/link";
import { Importer } from "@/components/admin/panels";
import { Title } from "@/components/admin/ui";
import { guard } from "@/lib/guard";

export default async function ImportPage() {
  await guard();
  return (
    <>
      <Link href="/admin/products" className="link mb-3 inline-flex min-h-9 items-center">All pieces</Link>
      <Title text="Bring in hundreds of pieces at once. Rooms, colours, sizes and photos are set up for you.">Import pieces</Title>
      <Importer />
    </>
  );
}
