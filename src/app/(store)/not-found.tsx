import Link from "next/link";
import { Gable } from "@/components/brand/Gable";
import { ProductRail } from "@/components/store/Rails";
import { listProducts } from "@/lib/catalog";

export default async function NotFound() {
  const { items } = await listProducts({}, 8);
  return (
    <>
      <section className="mx-auto max-w-[96rem] px-5 pb-16 pt-20 sm:px-8 lg:px-10 lg:pb-24 lg:pt-28">
        <Gable lines={["Nobody", "home"]} width={560} wall={150} roof={140} className="w-full max-w-[26rem] text-lac" />
        <h1 className="wide mt-9 text-[clamp(1.6rem,3vw,2.4rem)]">This page has moved out</h1>
        <p className="mt-3 max-w-[48ch] text-lg">The piece may have sold through, or the link has a typo in it. The rest of the street is still open.</p>
        <Link href="/shop" className="btn btn-lac mt-6">Back to the shop</Link>
      </section>
      {items.length > 1 && <div className="pb-24"><ProductRail title="Still here" items={items} href="/shop" /></div>}
    </>
  );
}
