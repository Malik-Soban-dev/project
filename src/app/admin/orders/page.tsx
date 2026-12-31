import Link from "next/link";
import { and, count, desc, eq, ilike, or, sql } from "drizzle-orm";
import { StatusDot, Title } from "@/components/admin/ui";
import { db } from "@/db";
import { orderItems, orders } from "@/db/schema";
import { guard } from "@/lib/guard";
import { money } from "@/lib/money";

const TABS = [["", "All"], ["placed", "To order"], ["preparing", "With supplier"], ["shipped", "On the way"], ["delivered", "Delivered"], ["cancelled", "Cancelled"]];
const LABEL: Record<string, [string, "good" | "wait" | "off" | "bad"]> = { placed: ["To order", "wait"], preparing: ["With supplier", "bad"], shipped: ["On the way", "bad"], delivered: ["Delivered", "good"], cancelled: ["Cancelled", "off"] };

export default async function Orders({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  await guard();
  const { status, q } = await searchParams;
  const term = q ? `%${q.replace(/[\\%_]/g, (m) => `\\${m}`)}%` : "";
  const rows = await db
    .select({ o: orders, pieces: sql<number>`coalesce(sum(${orderItems.qty}), 0)`.mapWith(Number), titles: sql<string>`string_agg(${orderItems.title}, ', ')` })
    .from(orders).leftJoin(orderItems, eq(orderItems.orderId, orders.id))
    .where(and(status ? eq(orders.status, status) : undefined, term ? or(ilike(orders.number, term), ilike(orders.email, term), ilike(orders.name, term)) : undefined))
    .groupBy(orders.id).orderBy(desc(orders.id)).limit(200);
  const counts = await db.select({ status: orders.status, n: count() }).from(orders).groupBy(orders.status);
  return (
    <>
      <Title action={rows.length > 0 && <a href={`/api/admin-export${status ? `?status=${status}` : ""}`} className="btn btn-line btn-sm" download>Download for your supplier</a>}>Orders</Title>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Order status" className="flex flex-wrap gap-1.5">{TABS.map(([id, t]) => <Link key={id} href={`/admin/orders${id ? `?status=${id}` : ""}`} aria-current={(status ?? "") === id ? "page" : undefined} className={`flex min-h-11 items-center gap-2 rounded-md px-3.5 font-medium ${(status ?? "") === id ? "bg-lac text-khadi" : "bg-paper hover:bg-dip/60"}`}>{t}{id && <span className="opacity-70">{counts.find((c) => c.status === id)?.n ?? 0}</span>}</Link>)}</nav>
        <form className="w-full sm:w-64"><input type="search" name="q" defaultValue={q} aria-label="Search orders" placeholder="Number, name or email" className="field" /></form>
      </div>
      <div className="overflow-x-auto rounded-lg bg-paper">
        <table className="w-full min-w-[44rem] text-left">
          <thead><tr className="border-b border-dip text-[0.95rem]"><th className="px-4 py-3 font-semibold">Order</th><th className="px-3 font-semibold">Customer</th><th className="px-3 font-semibold">Pieces</th><th className="px-3 font-semibold">Status</th><th className="px-4 text-right font-semibold">Total</th></tr></thead>
          <tbody>
            {rows.map(({ o, pieces, titles }) => (
              <tr key={o.id} className="border-b border-dip/70 last:border-0 hover:bg-dip/20">
                <td className="px-4 py-3"><Link href={`/admin/orders/${o.id}`} className="text-lg font-bold hover:underline">{o.number}</Link><br /><span className="text-[0.92rem] text-lac-soft">{o.createdAt.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span></td>
                <td className="px-3">{o.name}<br /><span className="text-[0.92rem] text-lac-soft">{o.city}, {o.country}</span></td>
                <td className="max-w-[18rem] px-3"><span className="line-clamp-1">{titles}</span><span className="text-[0.92rem] text-lac-soft">{pieces} {pieces === 1 ? "piece" : "pieces"}</span></td>
                <td className="px-3"><StatusDot tone={LABEL[o.status]?.[1] ?? "off"}>{LABEL[o.status]?.[0] ?? o.status}</StatusDot>{o.paymentStatus === "awaiting" && <span className="block text-[0.9rem] text-sindoor-deep">Not paid yet</span>}</td>
                <td className="px-4 text-right font-semibold">{money(o.totalCents, o.currency)}<br /><span className="text-[0.92rem] font-normal text-lac-soft">{o.paymentStatus === "paid" ? "Paid" : o.paymentMethod === "cod" ? "On delivery" : "Card"}</span></td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={5} className="px-4 py-12 text-center text-lg">{q || status ? "No orders match that." : "No orders yet. The first one will land right here."}</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
