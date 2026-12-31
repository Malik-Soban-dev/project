import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { CopyLink, OrderPlaced } from "@/components/checkout/OrderBits";
import { Gable } from "@/components/brand/Gable";
import { RibbonKnot } from "@/components/brand/Ribbon";
import { LinkIcon } from "@/components/brand/icons";
import { Img } from "@/components/Img";
import { ProductRail } from "@/components/store/Rails";
import { getCards, getPairings } from "@/lib/catalog";
import { dateRange, shortDate } from "@/lib/delivery";
import { emailEnabled } from "@/lib/email";
import { money } from "@/lib/money";
import { getOrder } from "@/lib/orders";
import { getSettings } from "@/lib/settings";
import { ORDER_STEPS } from "@/lib/store-config";
import { confirmCardPayment } from "@/lib/stripe";

export const metadata: Metadata = { title: "Your order", robots: { index: false } };

export default async function OrderPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ new?: string; session_id?: string }> }) {
  const [{ token }, q, s] = await Promise.all([params, searchParams, getSettings()]);
  let o = await getOrder({ token });
  if (!o) notFound();
  let justPaid = false;
  if (q.session_id && o.paymentStatus === "awaiting") {
    const h = await headers();
    justPaid = await confirmCardPayment(o, `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`);
    if (justPaid) o = (await getOrder({ token }))!;
  }
  const fresh = Boolean(q.new) || justPaid;
  const bought = new Set(o.items.map((i) => i.productId));
  const lead = o.items[0]?.productId ? (await getCards([o.items[0].productId]))[0] : undefined;
  const next = lead ? (await getPairings({ id: lead.id, categoryId: null, department: lead.department }, 12)).filter((p) => !bought.has(p.id)) : [];
  const cancelled = o.status === "cancelled";
  const at = ORDER_STEPS.findIndex((x) => x.id === o.status);
  const m = (c: number) => money(c, o.currency);
  const first = o.name.split(" ")[0];
  const when = (id: string) => o.log.find((l) => l.status === id)?.createdAt;
  const pay = o.paymentStatus === "paid" ? "Paid by card" : o.paymentMethod === "cod" ? (o.status === "delivered" ? "Paid on delivery" : "Pay on delivery") : "Payment not finished";

  return (
    <>
    <div className="mx-auto max-w-[80rem] px-5 pb-24 pt-14 sm:px-8 lg:pt-20">
      <OrderPlaced paidByCard={justPaid} />
      <div className="grid gap-x-20 gap-y-12 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <Gable lines={cancelled ? ["Called", "off"] : fresh ? ["It's", "yours"] : o.status === "delivered" ? ["Home"] : ["On its", "way"]} width={540} wall={150} roof={140} className="w-full max-w-[25rem] text-lac" />
          <h1 className="wide mt-8 text-[clamp(1.7rem,3.2vw,2.6rem)]">
            {cancelled ? "This order was cancelled" : fresh ? `Thank you, ${first}. We've got it from here.` : `Hello ${first}, here's your order`}
          </h1>
          {!cancelled && o.etaFrom && o.etaTo && o.status !== "delivered" && <p className="mt-3 text-xl">Expect it between <strong className="tnum">{dateRange(o.etaFrom, o.etaTo)}</strong>.</p>}
          {o.paymentStatus === "awaiting" && !cancelled && <p className="mt-4 rounded-md bg-khadi px-4 py-3">We haven&apos;t seen your card payment yet. If you did pay, refresh in a minute. If not, <Link className="link" href={`/checkout?cancelled=${o.token}`}>go back to checkout</Link>.</p>}

          {!cancelled && (
            <ol className="mt-10">
              {ORDER_STEPS.map((step, i) => {
                const done = i <= at;
                const t = when(step.id);
                return (
                  <li key={step.id} className="relative flex gap-5 pb-8 last:pb-0">
                    {i < ORDER_STEPS.length - 1 && <span aria-hidden className={`absolute bottom-0 left-[8px] top-3 w-[2px] ${i < at ? "bg-sindoor" : "bg-dip-deep/50"}`} />}
                    <span aria-hidden className={`relative z-10 mt-1 shrink-0 ${i === ORDER_STEPS.length - 1 ? "gable-mini h-5 w-[18px]" : "size-[18px] rounded-full"} ${done ? "bg-sindoor" : "border-2 border-dip-deep bg-mist"}`} />
                    <div>
                      <p className={`semiwide text-lg ${i === at ? "font-bold" : done ? "font-semibold" : "text-lac-soft"}`}>{step.label}{i === at && <span className="sr-only"> (current step)</span>}</p>
                      {t && <p className="text-lac-soft">{shortDate(t, true)}</p>}
                      {step.id === "shipped" && done && o.trackingNumber && (
                        <p className="mt-1">{o.carrier || "Courier"}, {o.trackingUrl ? <a className="link inline-flex items-center gap-1 font-semibold" href={o.trackingUrl} target="_blank" rel="noreferrer">{o.trackingNumber} <LinkIcon width={16} /></a> : <strong>{o.trackingNumber}</strong>}</p>
                      )}
                      {i === at + 1 && step.id === "shipped" && <p className="text-lac-soft">Your tracking link will appear here.</p>}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
          {fresh && (
            <div className="mt-10 rounded-md bg-dip px-5 py-5">
              <p className="mb-3 text-[1.08rem]"><strong>Keep this page.</strong> {emailEnabled() ? `We've sent a copy to ${o.email}. ` : ""}It updates as your parcel moves. You can also find it from <Link href="/track" className="link">Track an order</Link> with your number and email.</p>
              <CopyLink />
            </div>
          )}
          <p className="mt-8">Something not right? <Link href="/help#ask" className="link font-semibold">Write to us</Link> with your order number. You have {s.returnsDays} days to return anything after it arrives.</p>
        </div>

        <aside className="relative lg:pt-6" aria-label="Order details">
          <span aria-hidden className="rope absolute left-1/2 top-[-3.5rem] h-[6.5rem] w-[9px] -translate-x-1/2" />
          <div className={`${fresh ? "drop-in" : ""} relative bg-khadi px-6 pb-7 pt-24 text-kohl sm:px-8 [clip-path:polygon(50%_0,100%_4.8rem,100%_100%,0_100%,0_4.8rem)]`} style={{ mask: "radial-gradient(circle at 50% 2.3rem, transparent 9px, #000 9.6px)" }}>
            <RibbonKnot variant="knot" className="pointer-events-none absolute left-1/2 top-[2.3rem] z-10 h-auto w-[72px] -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_3px_5px_rgba(51,6,15,0.4)]" />
            <div className="flex items-start justify-between gap-4">
              <div><p>Order</p><p className="tnum wide text-3xl">{o.number}</p></div>
              <p className={`${fresh ? "stamp-in" : "-rotate-[9deg]"} rounded-md border-[2.5px] border-current px-3 py-1.5 text-center text-[1.02rem] font-bold leading-tight ${cancelled ? "text-kohl" : "text-sindoor-deep"}`}>{cancelled ? "Cancelled" : pay}</p>
            </div>
            <ul className="mt-6">
              {o.items.map((i) => (
                <li key={i.id} className="flex items-center gap-4 border-t border-kohl/15 py-3.5">
                  <span className="gable-card relative h-[5.2rem] w-[4rem] shrink-0 overflow-hidden bg-dip"><Img src={i.image} alt="" label={i.title} sizes="72px" className="size-full object-cover" /></span>
                  <span className="min-w-0 flex-1">
                    {i.slug ? <Link href={`/p/${i.slug}${o.status === "delivered" ? "#reviews" : ""}`} className="semiwide block font-semibold leading-snug hover:underline">{i.title}</Link> : <span className="semiwide block font-semibold">{i.title}</span>}
                    <span className="text-[0.95rem] opacity-80">{[i.color, i.size, i.qty > 1 ? `${i.qty} of them` : ""].filter(Boolean).join(", ")}</span>
                  </span>
                  <span className="tnum">{m(i.unitCents * i.qty)}</span>
                </li>
              ))}
            </ul>
            <dl className="tnum space-y-1.5 border-t border-kohl/15 pt-4">
              {o.bundleCents > 0 && <div className="flex justify-between"><dt>Multi-piece saving</dt><dd>−{m(o.bundleCents)}</dd></div>}
              {o.discountCents > 0 && <div className="flex justify-between"><dt>Code {o.discountCode}</dt><dd>−{m(o.discountCents)}</dd></div>}
              <div className="flex justify-between"><dt>{o.shippingMethod === "express" ? "Express delivery" : "Delivery"}</dt><dd>{o.shippingCents ? m(o.shippingCents) : "Free"}</dd></div>
              {o.feeCents > 0 && <div className="flex justify-between"><dt>Pay on delivery fee</dt><dd>{m(o.feeCents)}</dd></div>}
              <div className="flex items-baseline justify-between border-t border-kohl/15 pt-3"><dt className="semiwide text-lg font-semibold">{o.paymentMethod === "cod" && o.status !== "delivered" && !cancelled ? "To pay at the door" : "Total"}</dt><dd className="semiwide text-2xl font-bold">{m(o.totalCents)}</dd></div>
            </dl>
            <div className="mt-6 border-t border-kohl/15 pt-5">
              <p className="font-semibold">Going to</p>
              <address className="not-italic leading-relaxed">{[o.name, o.address1, o.address2, [o.city, o.region, o.postcode].filter(Boolean).join(", "), o.country].filter(Boolean).map((l, i) => <span key={i} className="block">{l}</span>)}</address>
              {o.giftNote && <p className="mt-4"><span className="font-semibold">Sent as a gift.</span> {o.giftNote === "No message" ? "We'll leave the prices out." : `Note: “${o.giftNote}”`}</p>}
            </div>
          </div>
        </aside>
      </div>
    </div>
    {next.length > 1 && !cancelled && <section className="pb-24"><ProductRail title="Goes well with it" items={next} /></section>}
    </>
  );
}
