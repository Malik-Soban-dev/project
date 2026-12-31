/**
 * One pricing function for the product page, the bag, checkout and the order
 * record. The browser uses it to show totals and the server uses it to charge.
 */
export type BundleTier = { qty: number; percent: number };

export type DiscountRule = {
  code: string;
  kind: string;
  value: number;
  minSubtotalCents: number;
};

export type PricingSettings = {
  bundleTiers: BundleTier[];
  freeShippingCents: number;
  standardShippingCents: number;
  expressShippingCents: number;
  codFeeCents: number;
};

export type PricedBag = {
  pieces: number;
  subtotal: number;
  tier: BundleTier | null;
  nextTier: (BundleTier & { missing: number }) | null;
  bundle: number;
  discount: number;
  discountNote: string | null;
  merchandise: number;
  shipping: number;
  toFreeShipping: number;
  fee: number;
  total: number;
  saved: number;
};

export function tierFor(tiers: BundleTier[], pieces: number): BundleTier | null {
  return [...tiers].sort((a, b) => b.qty - a.qty).find((t) => t.percent > 0 && pieces >= t.qty) ?? null;
}

export function priceBag(
  lines: { unitCents: number; compareAtCents?: number | null; qty: number }[],
  s: PricingSettings,
  opts: { discount?: DiscountRule | null; method?: "standard" | "express"; cod?: boolean } = {},
): PricedBag {
  const pieces = lines.reduce((a, l) => a + l.qty, 0);
  const subtotal = lines.reduce((a, l) => a + l.unitCents * l.qty, 0);
  const wasTotal = lines.reduce((a, l) => a + Math.max(l.compareAtCents ?? 0, l.unitCents) * l.qty, 0);

  const tier = tierFor(s.bundleTiers, pieces);
  const upcoming = [...s.bundleTiers].sort((a, b) => a.qty - b.qty).find((t) => t.qty > pieces && t.percent > 0);
  const bundle = tier ? Math.round((subtotal * tier.percent) / 100) : 0;
  const afterBundle = subtotal - bundle;

  let discount = 0;
  let discountNote: string | null = null;
  let freeByCode = false;
  const d = opts.discount;
  if (d && pieces) {
    if (afterBundle < d.minSubtotalCents) {
      discountNote = "below-minimum";
    } else if (d.kind === "percent") {
      discount = Math.round((afterBundle * Math.min(100, d.value)) / 100);
    } else if (d.kind === "fixed") {
      discount = Math.min(afterBundle, d.value);
    } else if (d.kind === "shipping") {
      freeByCode = true;
    }
  }

  const merchandise = Math.max(0, afterBundle - discount);
  const reachedFree = s.freeShippingCents > 0 && merchandise >= s.freeShippingCents;
  let shipping = 0;
  if (pieces) {
    if (opts.method === "express") shipping = s.expressShippingCents;
    else if (!reachedFree && !freeByCode) shipping = s.standardShippingCents;
  }
  const fee = pieces && opts.cod ? s.codFeeCents : 0;

  return {
    pieces,
    subtotal,
    tier,
    nextTier: upcoming ? { ...upcoming, missing: upcoming.qty - pieces } : null,
    bundle,
    discount,
    discountNote,
    merchandise,
    shipping,
    toFreeShipping: s.freeShippingCents > 0 && !freeByCode ? Math.max(0, s.freeShippingCents - merchandise) : 0,
    fee,
    total: merchandise + shipping + fee,
    saved: Math.max(0, wasTotal - subtotal) + bundle + discount,
  };
}
