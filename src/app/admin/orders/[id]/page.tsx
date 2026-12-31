import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderActions } from "@/components/admin/panels";
import { Panel, Title } from "@/components/admin/ui";
import { LinkIcon } from "@/components/brand/icons";
import { Img } from "@/components/Img";
import { dateRange } from "@/lib/delivery";
import { guard } from "@/lib/guard";
import { money } from "@/lib/money";
import { getOrder } from "@/lib/orders";

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  await guard();
  const o = await getOrder({ id: Number((await params).id) || 0 });
  if (!o) notFound();
  const m = (c: number) => money(c, o.currency);
  const cost = o.items.reduce((a, i) => a + i.costCents * i.qty, 0);
  const keep = o.totalCents - o.shippingCents - o.feeCents - cost;
  const lines = [o.name, o.address1, o.address2, [o.city, o.region].filter(Boolean).join(", "), o.postcode, o.country, o.phone].filter(Boolean);
  const row = "flex justify-between gap-4";
  return (
    <>
      <Link href="/admin/orders" className="link mb-3 inline-flex min-h-9 items-center">All orders</Link>
      <Title text={`${o.createdAt.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}. ${o.shippingMethod === "express" ? "Express" : "Standard"} delivery${o.etaFrom && o.etaTo ? `, promised ${dateRange(o.etaFrom, o.etaTo)}` : ""}.`} action={<Link href={`/order/${o.token}`} target="_blank" className="btn btn-line btn-sm">Customer&apos;s view</Link>}>Order {o.number}</Title>
      <div className="grid gap-6 xl:grid-cols-[1fr_23rem]">
        <div className="space-y-6">
          <Panel title="Order these">
            <ul className="divide-y divide-dip">
              {o.items.map((i) => (
                <li key={i.id} className="flex flex-wrap items-center gap-4 py-3.5">
                  <span className="gable-card h-20 w-16 shrink-0 overflow-hidden bg-dip/60"><Img src={i.image} alt="" label={i.title} sizes="64px" className="sink size-full object-cover" /></span>
                  <div className="min-w-0 flex-1"><p className="font-semibold">{i.qty} × {i.title}</p><p>{[i.color, i.size].filter(Boolean).join(", ")}</p><p className="text-[0.92rem] text-lac-soft">{[i.supplierName, i.sku && `SKU ${i.sku}`, i.costCents ? `costs you ${m(i.costCents)}` : ""].filter(Boolean).join(", ")}</p></div>
                  {i.supplierUrl ? <a href={i.supplierUrl} target="_blank" rel="noreferrer" className="btn btn-line btn-sm">Open supplier <LinkIcon width={17} /></a> : <span className="text-[0.92rem] text-lac-soft">No supplier link</span>}
                </li>
              ))}
            </ul>
            <dl className="mt-3 space-y-1 border-t border-dip pt-4">
              <div className={row}><dt>Pieces</dt><dd>{m(o.subtotalCents)}</dd></div>
              {o.bundleCents > 0 && <div className={row}><dt>Multi-piece saving</dt><dd>−{m(o.bundleCents)}</dd></div>}
              {o.discountCents > 0 && <div className={row}><dt>Code {o.discountCode}</dt><dd>−{m(o.discountCents)}</dd></div>}
              <div className={row}><dt>Delivery</dt><dd>{o.shippingCents ? m(o.shippingCents) : "Free"}</dd></div>
              {o.feeCents > 0 && <div className={row}><dt>Pay on delivery fee</dt><dd>{m(o.feeCents)}</dd></div>}
              <div className={`${row} border-t border-dip pt-2 text-lg font-bold`}><dt>{o.paymentMethod === "cod" && o.paymentStatus !== "paid" ? "To collect" : "Total"}</dt><dd>{m(o.totalCents)}</dd></div>
              <div className={`${row} text-moss`}><dt>You keep, after stock</dt><dd className="font-semibold">{m(keep)}</dd></div>
            </dl>
          </Panel>
          {(o.note || o.giftNote) && <Panel title="Notes from the customer">{o.giftNote && <p><strong>This is a gift.</strong> Leave the prices out of the parcel. Note: “{o.giftNote}”</p>}{o.note && <p className="mt-2"><strong>Order note:</strong> {o.note}</p>}</Panel>}
          <div className="grid gap-6 sm:grid-cols-2">
            <Panel title="Send to"><address className="not-italic leading-relaxed">{lines.map((l) => <span key={l} className="block">{l}</span>)}</address><a className="link mt-2 inline-block break-all" href={`mailto:${o.email}?subject=${encodeURIComponent(`Your AASRA order ${o.number}`)}`}>{o.email}</a></Panel>
            <Panel title="History"><ol className="space-y-1.5">{o.log.map((l) => <li key={l.id}><span className="font-medium capitalize">{l.status}</span> <span className="text-lac-soft">{l.createdAt.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>{l.note && <span className="block text-[0.92rem]">{l.note}</span>}</li>)}</ol></Panel>
          </div>
        </div>
        <OrderActions key={o.status} order={o} address={lines.join("\n")} />
      </div>
    </>
  );
}
