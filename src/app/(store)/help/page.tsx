import type { Metadata } from "next";
import Link from "next/link";
import { AskForm } from "@/components/checkout/OrderBits";
import { Gable } from "@/components/brand/Gable";
import { money } from "@/lib/money";
import { cardPaymentsEnabled, getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Help", description: "Delivery times and costs, returns, payment and how to reach us." };

export default async function HelpPage() {
  const s = await getSettings();
  const cards = cardPaymentsEnabled();
  const m = (c: number) => money(c, s.currency);
  const row = "flex flex-wrap justify-between gap-x-6 gap-y-1 border-b border-dip py-3.5";
  const h2 = "wide text-[clamp(1.7rem,3.2vw,2.6rem)]";
  const part = "scroll-mt-28 border-t-2 border-lac py-12 lg:py-16";
  return (
    <div className="mx-auto grid max-w-[96rem] gap-x-20 gap-y-10 px-5 pb-24 pt-16 sm:px-8 lg:grid-cols-[20rem_1fr] lg:px-10 lg:pt-24">
      <div className="lg:sticky lg:top-28 lg:self-start">
        <h1><Gable lines={["Help"]} wall={200} roof={120} label="Help" className="w-44 text-lac" /></h1>
        <nav aria-label="On this page" className="mt-6">
          <ul className="flex flex-wrap gap-x-5 lg:block">
            {[["delivery", "Delivery"], ["returns", "Returns and exchanges"], ["payment", "Payment"], ["orders", "Changing an order"], ["ask", "Ask us something"]].map(([id, t]) => <li key={id}><a href={`#${id}`} className="link inline-flex min-h-11 items-center text-lg">{t}</a></li>)}
            <li><Link href="/track" className="link inline-flex min-h-11 items-center text-lg">Track an order</Link></li>
          </ul>
        </nav>
      </div>
      <div className="max-w-3xl text-[1.08rem] leading-relaxed">
        <section id="delivery" className={part}>
          <h2 className={h2}>Delivery</h2>
          <p className="mt-4">We send orders within {s.handlingDays} working {s.handlingDays === 1 ? "day" : "days"}. Some pieces take a little longer, and their own page always shows the real dates.</p>
          <dl className="tnum mt-6">
            <div className={row}><dt className="font-semibold">Standard, {s.transitMinDays} to {s.transitMaxDays} working days</dt><dd>{m(s.standardShippingCents)}{s.freeShippingCents ? `, free over ${m(s.freeShippingCents)}` : ""}</dd></div>
            {s.expressEnabled && <div className={row}><dt className="font-semibold">Express, {s.expressMinDays} to {s.expressMaxDays} working days</dt><dd>{m(s.expressShippingCents)}</dd></div>}
          </dl>
          <p className="mt-5">Your order page shows a tracking link as soon as the parcel leaves. If pieces come from different places they may travel in separate parcels, at no extra cost.</p>
        </section>
        <section id="returns" className={part}>
          <h2 className={h2}>Returns and exchanges</h2>
          <p className="mt-4">You have {s.returnsDays} days from the day it arrives. Try it on at home, keep the tag attached and send it back unworn if it isn&apos;t right.</p>
          <ol className="mt-5 list-decimal space-y-2 pl-6">
            <li>Write to us below with your order number and what you&apos;d like: a refund or another size.</li>
            <li>We reply with the return address and next steps.</li>
            <li>Once it&apos;s back with us and checked, we refund you the way you paid, or send the new size.</li>
          </ol>
          <p className="mt-5">If something arrives damaged or wrong, send us a photo and we&apos;ll cover the return.</p>
        </section>
        <section id="payment" className={part}>
          <h2 className={h2}>Payment</h2>
          {s.codEnabled && <p className="mt-4"><strong>On delivery.</strong> Pay the courier in cash when your parcel arrives.{s.codFeeCents ? ` There's a ${m(s.codFeeCents)} handling fee.` : " There's no extra fee."}</p>}
          {cards && <p className="mt-4"><strong>By card.</strong> Payments run on Stripe. Your card number goes straight to them and never reaches our servers.</p>}
          <p className="mt-4">All prices are in {s.currency}. Customs charges outside our own country, if there are any, are paid by you on arrival.</p>
        </section>
        <section id="orders" className={part}>
          <h2 className={h2}>Changing an order</h2>
          <p className="mt-4">You can change the size, colour or address, or cancel, until the order ships. Write to us with your order number and we&apos;ll sort it out.</p>
        </section>
        <section id="ask" className={part}>
          <h2 className={h2}>Ask us something</h2>
          <p className="mb-6 mt-4">A person reads every message.{s.contactEmail ? <> You can also write to <a className="link" href={`mailto:${s.contactEmail}`}>{s.contactEmail}</a>.</> : ""}{s.whatsapp ? <> Or message us on <a className="link" href={`https://wa.me/${s.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer">WhatsApp</a>.</> : ""}</p>
          <AskForm />
        </section>
      </div>
    </div>
  );
}
