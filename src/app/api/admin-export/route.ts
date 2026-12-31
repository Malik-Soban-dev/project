import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, orders, subscribers } from "@/db/schema";
import { isAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Customers type some of these values, so anything a spreadsheet would run as a formula is defused. */
const cell = (v: unknown) => {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s) && !/^\+?[\d\s()-]+$/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const csv = (rows: unknown[][]) => `\ufeff${rows.map((r) => r.map(cell).join(",")).join("\r\n")}`;

export async function GET(req: Request) {
  if (!(await isAdmin())) return new Response("Please sign in.", { status: 401 });
  const params = new URL(req.url).searchParams;
  let rows: unknown[][];
  let name: string;
  if (params.get("type") === "list") {
    const list = await db.select().from(subscribers).orderBy(asc(subscribers.id));
    rows = [["Email", "Joined", "From"], ...list.map((s) => [s.email, s.createdAt.toISOString().slice(0, 10), s.source])];
    name = "mailing-list";
  } else {
    const status = params.get("status");
    const list = await db
      .select({ o: orders, i: orderItems })
      .from(orderItems)
      .innerJoin(orders, eq(orders.id, orderItems.orderId))
      .where(status ? eq(orders.status, status) : undefined)
      .orderBy(asc(orders.id), asc(orderItems.id));
    rows = [
      ["Order", "Date", "Status", "Payment", "Name", "Phone", "Email", "Address 1", "Address 2", "City", "Region", "Postcode", "Country", "Piece", "Colour", "Size", "SKU", "Quantity", "Price", "Cost", "Supplier", "Supplier link", "Note", "Gift note"],
      ...list.map(({ o, i }) => [
        o.number, o.createdAt.toISOString().slice(0, 10), o.status, o.paymentMethod === "cod" ? "On delivery" : o.paymentStatus,
        o.name, o.phone, o.email, o.address1, o.address2, o.city, o.region, o.postcode, o.country,
        i.title, i.color, i.size, i.sku, i.qty, (i.unitCents / 100).toFixed(2), (i.costCents / 100).toFixed(2), i.supplierName, i.supplierUrl, o.note, o.giftNote,
      ]),
    ];
    name = `orders-${status || "all"}`;
  }
  return new Response(csv(rows), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="aasra-${name.replace(/[^a-z-]/g, "")}.csv"`,
      "cache-control": "no-store",
    },
  });
}
