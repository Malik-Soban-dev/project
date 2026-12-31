import type { Metadata } from "next";
import type { ReactNode } from "react";
import { and, count, eq, inArray } from "drizzle-orm";
import { AdminShell, Gate } from "@/components/admin/ui";
import { db } from "@/db";
import { messages, orders, reviews } from "@/db/schema";
import { adminExists, isAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const s = await getSettings();
  if (!(await isAdmin())) return <Gate first={!(await adminExists())} />;
  const [[o], [m], [r]] = await Promise.all([
    db.select({ n: count() }).from(orders).where(eq(orders.status, "placed")),
    db.select({ n: count() }).from(messages).where(eq(messages.status, "open")),
    db.select({ n: count() }).from(reviews).where(and(inArray(reviews.status, ["pending"]), eq(reviews.isSample, false))),
  ]);
  return <AdminShell currency={s.currency} badges={{ orders: o.n, inbox: m.n + r.n }}>{children}</AdminShell>;
}
