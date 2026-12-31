/** Every supported currency uses two minor digits, so amounts are always stored in hundredths. */
export const CURRENCIES = [
  { code: "USD", locale: "en-US", label: "US dollar" },
  { code: "EUR", locale: "en-IE", label: "Euro" },
  { code: "GBP", locale: "en-GB", label: "British pound" },
  { code: "INR", locale: "en-IN", label: "Indian rupee" },
  { code: "PKR", locale: "en-PK", label: "Pakistani rupee" },
  { code: "BDT", locale: "en-BD", label: "Bangladeshi taka" },
  { code: "AED", locale: "en-AE", label: "UAE dirham" },
  { code: "SAR", locale: "en-SA", label: "Saudi riyal" },
  { code: "CAD", locale: "en-CA", label: "Canadian dollar" },
  { code: "AUD", locale: "en-AU", label: "Australian dollar" },
  { code: "ZAR", locale: "en-ZA", label: "South African rand" },
  { code: "MYR", locale: "en-MY", label: "Malaysian ringgit" },
] as const;

export function localeFor(currency: string): string {
  return CURRENCIES.find((c) => c.code === currency)?.locale ?? "en-US";
}

export function money(cents: number, currency: string): string {
  const whole = cents % 100 === 0;
  return new Intl.NumberFormat(localeFor(currency), {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2,
  })
    .format(cents / 100)
    .replace(/\u00a0/g, " ");
}

export function percentOff(price: number, compareAt: number | null | undefined): number {
  if (!compareAt || compareAt <= price) return 0;
  return Math.round((1 - price / compareAt) * 100);
}

export function toCents(value: unknown): number {
  const n = typeof value === "number" ? value : parseFloat(String(value ?? "").replace(/[^0-9.-]/g, ""));
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
}
