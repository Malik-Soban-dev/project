import type { Metadata } from "next";
import { and, eq, isNull } from "drizzle-orm";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { COUNTRY_CODES } from "@/components/checkout/countries";
import { db } from "@/db";
import { checkouts } from "@/db/schema";
import { deliveryWindow } from "@/lib/delivery";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ restore?: string; cancelled?: string }> }) {
  const [{ restore, cancelled }, s] = await Promise.all([searchParams, getSettings()]);
  let restored: { email: string; name: string; lines: { variantId: number; qty: number }[]; token: string } | null = null;
  if (restore) {
    const [c] = await db.select().from(checkouts).where(and(eq(checkouts.token, restore), isNull(checkouts.orderId)));
    if (c) restored = { email: c.email, name: c.name, token: c.token, lines: c.lines.map(({ variantId, qty }) => ({ variantId, qty })) };
  }
  // Named on the server, because browsers disagree about a few of them.
  const names = new Intl.DisplayNames(["en"], { type: "region" });
  const countries = COUNTRY_CODES.map((code) => ({ code, name: names.of(code) ?? code })).sort((a, b) => a.name.localeCompare(b.name));
  const base = { handlingDays: s.handlingDays, cutoffHour: s.cutoffHour, timezone: s.timezone };
  return (
    <CheckoutForm
      countries={countries}
      restored={restored}
      cancelled={cancelled ?? null}
      standard={deliveryWindow({ ...base, transitMinDays: s.transitMinDays, transitMaxDays: s.transitMaxDays })}
      express={deliveryWindow({ ...base, transitMinDays: s.expressMinDays, transitMaxDays: s.expressMaxDays })}
    />
  );
}
