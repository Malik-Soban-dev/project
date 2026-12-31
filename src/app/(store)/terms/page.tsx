import type { Metadata } from "next";
import Link from "next/link";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Terms" };

export default async function TermsPage() {
  const s = await getSettings();
  const h = "wide mb-3 mt-12 text-2xl";
  return (
    <article className="mx-auto max-w-3xl px-5 pb-24 pt-20 text-[1.08rem] leading-relaxed sm:px-8 lg:pt-28">
      <h1 className="wide text-[clamp(2.2rem,5vw,4rem)]">Terms</h1>
      <p className="mt-5 text-xl">The agreement between you and {s.storeName} when you buy something here.</p>
      <h2 className={h}>Ordering</h2>
      <p>Your order is placed when you see the confirmation page with an order number. If a piece turns out to be unavailable or was listed at an obvious wrong price, we&apos;ll tell you and refund anything you&apos;ve paid.</p>
      <h2 className={h}>Prices</h2>
      <p>Prices are in {s.currency}. Delivery is added at checkout before you confirm. The price you confirm is the price you pay.</p>
      <h2 className={h}>Delivery</h2>
      <p>The dates we show are careful estimates. If your parcel is much later than the last date shown, write to us and we&apos;ll trace it, resend it or refund it.</p>
      <h2 className={h}>Returns</h2>
      <p>You have {s.returnsDays} days from delivery to return anything unworn with its tag attached. <Link href="/help#returns" className="link">How returns work</Link>. Your rights under local consumer law are not affected.</p>
      <h2 className={h}>Colours and photos</h2>
      <p>We show colours as closely as screens allow. Handmade and natural fabrics vary a little from piece to piece.</p>
    </article>
  );
}
