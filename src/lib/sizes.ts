const ALPHA = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "3XL", "4XL", "5XL", "6XL"];

const ALIAS: Record<string, string> = {
  "2XS": "XXS",
  SMALL: "S",
  MEDIUM: "M",
  LARGE: "L",
  "2XL": "XXL",
  XXXL: "3XL",
  XXXXL: "4XL",
  "ONE SIZE": "One size",
  "FREE SIZE": "One size",
  ONESIZE: "One size",
  OS: "One size",
  "": "One size",
};

/** Suppliers write the same size ten ways. Store one. */
export function normaliseSize(raw: string): string {
  const s = raw.trim().replace(/^(asian|eu|us|uk|size)\s+/i, "").trim();
  const up = s.toUpperCase();
  return ALIAS[up] ?? (ALPHA.includes(up) ? up : s);
}

export function sizeRank(size: string): number {
  const i = ALPHA.indexOf(size.toUpperCase());
  if (i >= 0) return i;
  const n = parseFloat(size);
  if (Number.isFinite(n)) return 100 + n;
  return 1000;
}

export const bySize = (a: string, b: string) => sizeRank(a) - sizeRank(b) || a.localeCompare(b);

export const isAlphaSize = (size: string) => ALPHA.includes(size.toUpperCase());

export type FitAnswers = {
  heightCm: number;
  weightKg: number;
  body: "women" | "men";
  feel: "close" | "regular" | "relaxed";
};

const STEPS = {
  women: [46, 51, 58, 67, 78, 90, 104, 118],
  men: [50, 57, 66, 77, 89, 102, 116, 130],
};

/** Estimate an alpha size from height and weight, before a product's own fit is considered. */
export function estimateSize(a: FitAnswers, runs: string = "true"): string {
  let score = a.weightKg + (((a.body === "women" ? 165 : 176) - a.heightCm) * 0.32);
  if (a.feel === "relaxed") score += 5;
  if (a.feel === "close") score -= 4;
  if (runs === "small") score += 6;
  if (runs === "large") score -= 6;
  const steps = STEPS[a.body];
  let i = steps.findIndex((max) => score < max);
  if (i < 0) i = steps.length;
  return ALPHA[Math.min(i, ALPHA.length - 1)];
}

/** Closest size this product is actually made in. */
export function closestSize(target: string, available: string[]): string | null {
  const alpha = available.filter(isAlphaSize);
  if (!alpha.length) return null;
  const t = sizeRank(target);
  return [...alpha].sort((a, b) => Math.abs(sizeRank(a) - t) - Math.abs(sizeRank(b) - t) || sizeRank(b) - sizeRank(a))[0];
}

export const BODY_CHART = {
  women: {
    head: ["Size", "Bust", "Waist", "Hip"],
    rows: [
      ["XS", 80, 62, 87],
      ["S", 85, 67, 92],
      ["M", 91, 73, 98],
      ["L", 98, 80, 105],
      ["XL", 106, 88, 113],
      ["XXL", 115, 97, 122],
    ] as [string, number, number, number][],
  },
  men: {
    head: ["Size", "Chest", "Waist", "Hip"],
    rows: [
      ["XS", 86, 72, 88],
      ["S", 92, 78, 94],
      ["M", 99, 85, 100],
      ["L", 107, 93, 107],
      ["XL", 116, 102, 115],
      ["XXL", 126, 112, 124],
    ] as [string, number, number, number][],
  },
};
