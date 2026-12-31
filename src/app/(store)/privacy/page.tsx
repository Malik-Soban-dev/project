import type { Metadata } from "next";
import Link from "next/link";
import { cardPaymentsEnabled, getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Privacy" };

export default async function PrivacyPage() {
  const s = await getSettings();
  const h = "wide mb-3 mt-12 text-2xl";
  return (
    <article className="mx-auto max-w-3xl px-5 pb-24 pt-20 text-[1.08rem] leading-relaxed sm:px-8 lg:pt-28">
      <h1 className="wide text-[clamp(2.2rem,5vw,4rem)]">Privacy</h1>
      <p className="mt-5 text-xl">We collect what we need to send you clothes and to answer you. We don&apos;t sell it.</p>
      <h2 className={h}>What we keep</h2>
      <ul className="list-disc space-y-2 pl-6">
        <li><strong>Orders:</strong> your name, email, phone, address and what you bought.</li>
        <li><strong>Unfinished checkouts:</strong> if you type your email at checkout, we save your bag with it so we can send it back to you.</li>
        <li><strong>Messages, reviews and stock alerts:</strong> what you write and the email you give.</li>
        <li><strong>Visits:</strong> which pages are opened, under a random number that lasts until you close the tab. It isn&apos;t linked to your name.</li>
      </ul>
      <h2 className={h}>What stays on your device</h2>
      <p>Your bag, saved pieces, recently viewed pieces and the height and weight you give the size finder are stored in your own browser. Clearing your browser data removes them.</p>
      <h2 className={h}>Who else sees it</h2>
      <p>The supplier or courier who sends your parcel gets your name, address and phone number.{cardPaymentsEnabled() ? " Card payments are handled by Stripe, who receive your card details directly." : ""} Nobody else does unless the law requires it.</p>
      <h2 className={h}>Seeing or deleting your data</h2>
      <p>Write to us through the <Link href="/help#ask" className="link">help page</Link>{s.contactEmail ? <> or at <a className="link" href={`mailto:${s.contactEmail}`}>{s.contactEmail}</a></> : null} and we&apos;ll send you what we hold, correct it or delete it. We keep order records for as long as tax law asks us to.</p>
    </article>
  );
}
