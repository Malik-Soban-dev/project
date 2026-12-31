import { money } from "./money";
import type { BundleTier } from "./pricing";

export type StoreSettings = {
  storeName: string;
  currency: string;
  /** Tokens like {free} are filled from the real rules, so the bar can't promise something untrue. */
  announcements: string[];
  heroLines: string[];
  heroText: string;
  heroImage: string;
  freeShippingCents: number;
  standardShippingCents: number;
  expressEnabled: boolean;
  expressShippingCents: number;
  expressMinDays: number;
  expressMaxDays: number;
  handlingDays: number;
  transitMinDays: number;
  transitMaxDays: number;
  cutoffHour: number;
  timezone: string;
  returnsDays: number;
  codEnabled: boolean;
  codFeeCents: number;
  lowStockAt: number;
  bundleTiers: BundleTier[];
  welcomeCode: string;
  exitOffer: boolean;
  contactEmail: string;
  whatsapp: string;
  instagram: string;
};

export const DEFAULT_SETTINGS: StoreSettings = {
  storeName: "AASRA",
  currency: "USD",
  announcements: [
    "Free delivery over {free}",
    "{returns} days to change your mind",
    "Take any {bundleQty} pieces, get {bundle}% off both",
  ],
  heroLines: ["Wear", "your", "shelter"],
  heroText: "Coats, knits and kurtas with room to lean into. Made to be the thing you reach for first.",
  heroImage: "/images/campaign-hero.jpg",
  freeShippingCents: 12000,
  standardShippingCents: 900,
  expressEnabled: true,
  expressShippingCents: 1900,
  expressMinDays: 2,
  expressMaxDays: 4,
  handlingDays: 2,
  transitMinDays: 5,
  transitMaxDays: 9,
  cutoffHour: 17,
  timezone: "UTC",
  returnsDays: 30,
  codEnabled: true,
  codFeeCents: 0,
  lowStockAt: 4,
  bundleTiers: [
    { qty: 2, percent: 8 },
    { qty: 3, percent: 12 },
  ],
  welcomeCode: "SHELTER10",
  exitOffer: true,
  contactEmail: "",
  whatsapp: "",
  instagram: "",
};

export function fillTokens(text: string, s: StoreSettings): string | null {
  const tier = [...s.bundleTiers].sort((a, b) => a.qty - b.qty)[0];
  const values: Record<string, string | null> = {
    free: s.freeShippingCents > 0 ? money(s.freeShippingCents, s.currency) : null,
    returns: s.returnsDays > 0 ? String(s.returnsDays) : null,
    bundle: tier ? String(tier.percent) : null,
    bundleQty: tier ? (["zero", "one", "two", "three", "four", "five"][tier.qty] ?? String(tier.qty)) : null,
  };
  let missing = false;
  const out = text.replace(/\{(\w+)\}/g, (_, k: string) => {
    const v = values[k];
    if (v == null) missing = true;
    return v ?? "";
  });
  return missing ? null : out;
}

/** How the shop should present itself for the number of pieces it has. */
export type StoreMode = "empty" | "solo" | "capsule" | "edit" | "house";

export function modeFor(total: number): StoreMode {
  if (total <= 0) return "empty";
  if (total === 1) return "solo";
  if (total <= 6) return "capsule";
  if (total <= 24) return "edit";
  return "house";
}

export const DEPARTMENTS = [
  { id: "women", label: "Women" },
  { id: "men", label: "Men" },
] as const;

export const SORTS = [
  { id: "featured", label: "Our picks first" },
  { id: "new", label: "Newest" },
  { id: "best", label: "Selling most" },
  { id: "price-asc", label: "Price, low to high" },
  { id: "price-desc", label: "Price, high to low" },
  { id: "saving", label: "Biggest saving" },
  { id: "rating", label: "Best reviewed" },
] as const;

export const ORDER_STEPS = [
  { id: "placed", label: "Order placed" },
  { id: "preparing", label: "Being prepared" },
  { id: "shipped", label: "On its way" },
  { id: "delivered", label: "Delivered" },
] as const;

export const FIT_LABEL: Record<string, string> = {
  small: "Runs small",
  true: "True to size",
  large: "Runs large",
};
