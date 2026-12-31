import Link from "next/link";
import { and, count, eq, gte, isNull, lt, lte, ne, sql } from "drizzle-orm";
import { DemoTools } from "@/components/admin/panels";
import { Panel, Title } from "@/components/admin/ui";
import { CheckIcon } from "@/components/brand/icons";
import { db } from "@/db";
import { checkouts, events, orderItems, orders, products, variants } from "@/db/schema";
import { isAdmin } from "@/lib/auth";
import { demoState } from "@/lib/catalog";
import { money } from "@/lib/money";
import { cardPaymentsEnabled, getSettings } from "@/lib/settings";
import { DEFAULT_SETTINGS } from "@/lib/store-config";

export default async function Overview() {
  if (!(await isAdmin())) return null;
  const s = await getSettings();
  const since = new Date(Date.now() - 30 * 86_400_000);
  const real = and(gte(orders.createdAt, since), ne(orders.status, "cancelled"), ne(orders.paymentStatus, "awaiting"));
  const [[sum], [cost], steps, days, [left], [low], demo, best] = await Promise.all([
    db.select({ n: count(), total: sql<number>`coalesce(sum(${orders.totalCents}), 0)`.mapWith(Number), goods: sql<number>`coalesce(sum(${orders.totalCents} - ${orders.shippingCents} - ${orders.feeCents}), 0)`.mapWith(Number) }).from(orders).where(real),
    db.select({ total: sql<number>`coalesce(sum(${orderItems.costCents} * ${orderItems.qty}), 0)`.mapWith(Number) }).from(orderItems).innerJoin(orders, eq(orders.id, orderItems.orderId)).where(real),
    db.select({ type: events.type, n: sql<number>`count(distinct ${events.sessionId})`.mapWith(Number) }).from(events).where(gte(events.createdAt, since)).groupBy(events.type),
    db.select({ day: sql<string>`to_char(${orders.createdAt}, 'YYYY-MM-DD')`, total: sql<number>`sum(${orders.totalCents})`.mapWith(Number) }).from(orders).where(real).groupBy(sql`1`),
    db.select({ n: count(), total: sql<number>`coalesce(sum(${checkouts.subtotalCents}), 0)`.mapWith(Number) }).from(checkouts).where(and(isNull(checkouts.orderId), gte(checkouts.updatedAt, since), lt(checkouts.updatedAt, new Date(Date.now() - 1_800_000)))),
    db.select({ n: count() }).from(variants).innerJoin(products, eq(products.id, variants.productId)).where(and(eq(products.status, "active"), lte(variants.stock, s.lowStockAt), eq(products.isDemo, false))),
    demoState(),
    db.select({ title: orderItems.title, slug: orderItems.slug, qty: sql<number>`sum(${orderItems.qty})`.mapWith(Number) }).from(orderItems).innerJoin(orders, eq(orders.id, orderItems.orderId)).where(real).groupBy(orderItems.title, orderItems.slug).orderBy(sql`3 desc`).limit(5),
  ]);
  const m = (c: number) => money(c, s.currency);
  const at = (t: string) => steps.find((x) => x.type === t)?.n ?? 0;
  const funnel = [["Visited", at("view")], ["Opened a piece", at("product_view")], ["Added to bag", at("bag_add")], ["Reached checkout", at("checkout_start")], ["Ordered", at("purchase")]] as [string, number][];
  const top = Math.max(1, funnel[0][1]);
  const street = Array.from({ length: 30 }, (_, i) => {
    const day = new Date(Date.now() - (29 - i) * 86_400_000).toISOString().slice(0, 10);
    return { day, total: days.find((d) => d.day === day)?.total ?? 0 };
  });
  const peak = Math.max(1, ...street.map((d) => d.total));
  const own = demo.total - demo.demo;
  const todo = [
    { done: own > 0, label: "Add your first piece", href: "/admin/products/new" },
    { done: s.currency !== DEFAULT_SETTINGS.currency || own > 0, label: `Check your currency (it's ${s.currency})`, href: "/admin/settings" },
    { done: Boolean(s.contactEmail || s.whatsapp), label: "Add an email or WhatsApp number", href: "/admin/settings" },
    { done: cardPaymentsEnabled(), label: "Turn on card payments", href: "/admin/settings" },
    { done: demo.demo === 0, label: "Remove the demo pieces", href: "#demo" },
  ];
  const conv = funnel[0][1] && funnel[4][1] ? ((funnel[4][1] / funnel[0][1]) * 100).toFixed(1) : "0";

  return (
    <>
      <Title text="The last 30 days." action={<><Link href="/admin/products/import" className="btn btn-line btn-sm">Import a file</Link><Link href="/admin/products/new" className="btn btn-lac btn-sm">Add a piece</Link></>}>How the shop is doing</Title>

      {todo.some((t) => !t.done) && (
        <Panel title="Before you open" className="mb-6 !bg-khadi text-kohl">
          <ul className="grid gap-x-8 sm:grid-cols-2 xl:grid-cols-3">
            {todo.map((t) => <li key={t.label}><Link href={t.href} className={`flex min-h-11 items-center gap-3 ${t.done ? "opacity-60" : "font-semibold hover:underline"}`}><span className={`grid size-6 shrink-0 place-items-center rounded-full border-2 ${t.done ? "border-moss bg-moss text-white" : "border-current"}`}>{t.done && <CheckIcon width={14} />}</span>{t.label}</Link></li>)}
          </ul>
        </Panel>
      )}

      <div className="mb-6 grid gap-x-10 gap-y-6 rounded-lg bg-lac px-6 py-7 text-khadi sm:grid-cols-2 xl:grid-cols-4">
        {[["Taken", m(sum.total), `${sum.n} ${sum.n === 1 ? "order" : "orders"}`], ["Yours after stock costs", m(sum.goods - cost.total), "before ads and fees"], ["Average order", m(sum.n ? Math.round(sum.total / sum.n) : 0), "delivery included"], ["Visitors who buy", `${conv}%`, `${funnel[4][1]} of ${funnel[0][1]} visits`]].map(([t, v, h]) => <div key={t}><p className="text-dip">{t}</p><p className="wide mt-1 text-[2.1rem]">{v}</p><p className="text-[0.92rem] text-dip">{h}</p></div>)}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.3fr_1fr]">
        <Panel title="Day by day" hint="Every house is a day. Taller means you took more.">
          <div className="flex h-44 items-end gap-[3px] border-b-2 border-lac" role="img" aria-label={`Daily takings for 30 days. The best day was ${m(peak === 1 ? 0 : peak)}.`}>
            {street.map((d) => <span key={d.day} title={`${d.day}: ${m(d.total)}`} className={`flex-1 [clip-path:polygon(50%_0,100%_7px,100%_100%,0_100%,0_7px)] ${d.total ? "bg-sindoor" : "bg-dip"}`} style={{ height: `${d.total ? 14 + (d.total / peak) * 86 : 10}%` }} />)}
          </div>
          <div className="mt-1.5 flex justify-between text-[0.9rem] text-lac-soft"><span>{street[0].day.slice(5)}</span><span>Today</span></div>
        </Panel>
        <Panel title="Where people stop" hint="The biggest drop is the one to work on first.">
          <ol className="space-y-3">
            {funnel.map(([t, n], i) => {
              const prev = i ? funnel[i - 1][1] : n;
              const lost = prev ? Math.round((1 - n / prev) * 100) : 0;
              return <li key={t}><div className="flex justify-between"><span>{t}</span><span><strong>{n}</strong>{i > 0 && lost > 0 && <span className="ml-2 text-lac-soft">{lost}% left</span>}</span></div><div className="mt-1 h-2 bg-dip"><div className="h-full bg-lac" style={{ width: `${Math.min(100, (n / top) * 100)}%` }} /></div></li>;
            })}
          </ol>
        </Panel>
      </div>

      <div className="my-6 grid gap-6 lg:grid-cols-3">
        <Panel title="Unfinished checkouts"><p className="wide text-3xl">{left.n}</p><p className="mt-1">{left.n ? <>{m(left.total)} waiting. <Link className="link font-semibold" href="/admin/inbox#unfinished">Send their bags back</Link></> : "Nobody has left a bag at checkout."}</p></Panel>
        <Panel title="Running low"><p className="wide text-3xl">{low.n}</p><p className="mt-1">{low.n ? <Link className="link font-semibold" href="/admin/products?status=low">See which sizes</Link> : "None of your own sizes are running low."}</p></Panel>
        <Panel title="Selling most">{best.length ? <ul className="space-y-1">{best.map((b) => <li key={b.title} className="flex justify-between gap-4"><Link href={`/p/${b.slug}`} className="truncate hover:underline">{b.title}</Link><strong>{b.qty}</strong></li>)}</ul> : <p>Your best sellers will show up here.</p>}</Panel>
      </div>
      <div id="demo" className="scroll-mt-8"><DemoTools demo={demo.demo} scale={demo.scale} own={own} /></div>
    </>
  );
}
