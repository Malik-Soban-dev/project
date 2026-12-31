/**
 * The AASRA lettering engine.
 *
 * The logo is a set of tall single-weight letters standing under a roofline.
 * This file holds a full alphabet drawn the same way: every glyph is a list of
 * centre-line strokes in a (u, t) space, where t = 0 touches the roof and
 * t = 1 touches the floor. Any word can be drawn at any width, under any roof,
 * with an even stroke, so product and category names always get their own mark.
 */

type T = number | "T" | "B";
type Pt = readonly [u: number, t: T, sharp?: number];
type Stroke = { p: readonly Pt[]; closed?: boolean };
type Glyph = { w: number; s: readonly Stroke[] };

/** Flush-left / flush-right terminals for horizontal strokes. */
const L = -9;
const R = 9;

const GLYPHS: Record<string, Glyph> = {
  A: { w: 1, s: [{ p: [[0, "B"], [0, 0], [1, 0], [1, "B"]] }, { p: [[0, 0.58], [1, 0.58]] }] },
  B: {
    w: 1,
    s: [
      { closed: true, p: [[0, 0, 1], [0.94, 0], [0.94, 0.49], [0, 0.49, 1]] },
      { p: [[0, 0.4], [0, 1, 1], [1, 1], [1, 0.49], [0.4, 0.49]] },
    ],
  },
  C: { w: 1, s: [{ p: [[1, 0.36], [1, 0], [0, 0], [0, 1], [1, 1], [1, 0.66]] }] },
  D: { w: 1, s: [{ closed: true, p: [[0, 0, 1], [1, 0], [1, 1], [0, 1, 1]] }] },
  E: { w: 0.92, s: [{ p: [[R, 0], [0, 0, 1], [0, 1, 1], [R, 1]] }, { p: [[0, 0.5], [0.96, 0.5]] }] },
  F: { w: 0.9, s: [{ p: [[R, 0], [0, 0, 1], [0, "B"]] }, { p: [[0, 0.5], [0.96, 0.5]] }] },
  G: { w: 1, s: [{ p: [[1, 0.36], [1, 0], [0, 0], [0, 1], [1, 1], [1, 0.56, 1], [0.42, 0.56]] }] },
  H: { w: 1, s: [{ p: [[0, "T"], [0, "B"]] }, { p: [[1, "T"], [1, "B"]] }, { p: [[0, 0.52], [1, 0.52]] }] },
  I: { w: 0, s: [{ p: [[0.5, "T"], [0.5, "B"]] }] },
  J: { w: 0.95, s: [{ p: [[1, "T"], [1, 1], [0, 1], [0, 0.66]] }] },
  K: {
    w: 1,
    s: [
      { p: [[0, "T"], [0, "B"]] },
      { p: [[1, "T"], [1, 0.38], [0.52, 0.51, 0.92], [1, 0.64], [1, "B"]] },
      { p: [[0, 0.51], [0.53, 0.51]] },
    ],
  },
  L: { w: 0.86, s: [{ p: [[0, "T"], [0, 1, 1], [R, 1]] }] },
  M: { w: 1.7, s: [{ p: [[0, "B"], [0, 0], [0.5, 0, 0.5], [1, 0], [1, "B"]] }, { p: [[0.5, 0], [0.5, "B"]] }] },
  N: { w: 1.06, s: [{ p: [[0, "B"], [0, "T"]] }, { p: [[1, "T"], [1, "B"]] }, { p: [[0, 0.2], [1, 0.8]] }] },
  O: { w: 1, s: [{ closed: true, p: [[0, 0], [1, 0], [1, 1], [0, 1]] }] },
  P: { w: 1, s: [{ p: [[0, "B"], [0, 0, 1], [1, 0], [1, 0.55], [0, 0.55]] }] },
  Q: { w: 1, s: [{ closed: true, p: [[0, 0], [1, 0], [1, 1], [0, 1]] }, { p: [[0.42, 0.76], [1, 0.97]] }] },
  R: {
    w: 1,
    s: [
      { p: [[0, "B"], [0, 0, 1], [1, 0], [1, 0.45], [0.6, 0.54, 0.92], [1, 0.63], [1, "B"]] },
      { p: [[0, 0.54], [0.61, 0.54]] },
    ],
  },
  S: { w: 1, s: [{ p: [[1, 0.4], [1, 0], [0, 0], [0, 0.42], [1, 0.62], [1, 1], [0, 1], [0, 0.64]] }] },
  T: { w: 1, s: [{ p: [[L, 0], [0.5, 0, 1], [R, 0]] }, { p: [[0.5, 0], [0.5, "B"]] }] },
  U: { w: 1, s: [{ p: [[0, "T"], [0, 1], [1, 1], [1, "T"]] }] },
  V: { w: 1.05, s: [{ p: [[0, "T"], [0, 0.6], [0.5, 1, 0.55], [1, 0.6], [1, "T"]] }] },
  W: { w: 1.7, s: [{ p: [[0, "T"], [0, 1], [1, 1], [1, "T"]] }, { p: [[0.5, 0.24], [0.5, 1]] }] },
  X: {
    w: 1,
    s: [
      { p: [[0, "T"], [0, 0.34], [1, 0.68], [1, "B"]] },
      { p: [[1, "T"], [1, 0.34], [0, 0.68], [0, "B"]] },
    ],
  },
  Y: { w: 1, s: [{ p: [[0, "T"], [0, 0.54], [1, 0.54], [1, "T"]] }, { p: [[0.5, 0.54], [0.5, "B"]] }] },
  Z: { w: 1, s: [{ p: [[L, 0], [1, 0, 1], [1, 0.32], [0, 0.7], [0, 1, 1], [R, 1]] }] },
  "0": { w: 1, s: [{ closed: true, p: [[0, 0], [1, 0], [1, 1], [0, 1]] }] },
  "1": { w: 0.56, s: [{ p: [[L, 0.14], [1, 0, 1], [1, "B"]] }] },
  "2": { w: 1, s: [{ p: [[0, 0.34], [0, 0], [1, 0], [1, 0.42], [0, 0.68], [0, 1, 1], [R, 1]] }] },
  "3": {
    w: 1,
    s: [{ p: [[0, 0.3], [0, 0], [1, 0], [1, 0.41], [0.5, 0.5, 0.5], [1, 0.59], [1, 1], [0, 1], [0, 0.7]] }],
  },
  "4": { w: 1, s: [{ p: [[0, "T"], [0, 0.64, 1], [R, 0.64]] }, { p: [[1, 0.3], [1, "B"]] }] },
  "5": { w: 1, s: [{ p: [[R, 0], [0, 0, 1], [0, 0.42, 1], [1, 0.42], [1, 1], [0, 1], [0, 0.7]] }] },
  "6": { w: 1, s: [{ p: [[1, 0.3], [1, 0], [0, 0], [0, 1], [1, 1], [1, 0.46], [0, 0.46]] }] },
  "7": { w: 1, s: [{ p: [[L, 0], [1, 0, 1], [1, 0.36], [0.36, 0.62], [0.36, "B"]] }] },
  "8": { w: 1, s: [{ closed: true, p: [[0, 0], [1, 0], [1, 1], [0, 1]] }, { p: [[0, 0.48], [1, 0.48]] }] },
  "9": { w: 1, s: [{ p: [[0, 0.7], [0, 1], [1, 1], [1, 0], [0, 0], [0, 0.54], [1, 0.54]] }] },
  "%": {
    w: 1.6,
    s: [
      { closed: true, p: [[0, 0], [0.34, 0], [0.34, 0.34], [0, 0.34]] },
      { closed: true, p: [[0.66, 0.66], [1, 0.66], [1, 1], [0.66, 1]] },
      { p: [[0.94, 0.06], [0.06, 0.94]] },
    ],
  },
  "&": { w: 0.8, s: [{ p: [[L, 0.54], [R, 0.54]] }, { p: [[0.5, 0.4], [0.5, 0.68]] }] },
  "+": { w: 0.8, s: [{ p: [[L, 0.54], [R, 0.54]] }, { p: [[0.5, 0.4], [0.5, 0.68]] }] },
  "-": { w: 0.6, s: [{ p: [[L, 0.54], [R, 0.54]] }] },
  ".": { w: 0, s: [{ p: [[0.5, 0.94], [0.5, "B"]] }] },
  "'": { w: 0, s: [{ p: [[0.5, "T"], [0.5, 0.12]] }] },
  " ": { w: 0.42, s: [] },
};

const round = (n: number) => Math.round(n * 10) / 10;

/** Clip ids carry a fingerprint of the drawing, so two marks can never borrow each other's roof. */
export function markId(...parts: unknown[]): string {
  let h = 5381;
  for (const c of JSON.stringify(parts)) h = ((h << 5) + h + c.charCodeAt(0)) >>> 0;
  return `m${h.toString(36)}`;
}

type XY = { x: number; y: number; r: number };

function strokePath(points: XY[], closed: boolean): string {
  const n = points.length;
  if (n < 2) return "";
  const K = 0.5523;
  const corner = (i: number) => {
    const prev = points[(i - 1 + n) % n];
    const v = points[i];
    const next = points[(i + 1) % n];
    const l1 = Math.hypot(prev.x - v.x, prev.y - v.y) || 1;
    const l2 = Math.hypot(next.x - v.x, next.y - v.y) || 1;
    const r = Math.min(v.r, l1 / 2, l2 / 2);
    const a = { x: v.x + ((prev.x - v.x) / l1) * r, y: v.y + ((prev.y - v.y) / l1) * r };
    const b = { x: v.x + ((next.x - v.x) / l2) * r, y: v.y + ((next.y - v.y) / l2) * r };
    const c1 = { x: a.x + (v.x - a.x) * K, y: a.y + (v.y - a.y) * K };
    const c2 = { x: b.x + (v.x - b.x) * K, y: b.y + (v.y - b.y) * K };
    return { a, b, c1, c2, r };
  };
  const f = (p: { x: number; y: number }) => `${round(p.x)} ${round(p.y)}`;
  const bend = (i: number) => {
    const c = corner(i);
    if (c.r < 0.2) return `L${f(points[i])}`;
    return `L${f(c.a)}C${f(c.c1)} ${f(c.c2)} ${f(c.b)}`;
  };
  if (closed) {
    const first = corner(0);
    let d = `M${f(first.r < 0.2 ? points[0] : first.b)}`;
    for (let i = 1; i < n; i++) d += bend(i);
    d += `${bend(0)}Z`;
    return d;
  }
  let d = `M${f(points[0])}`;
  for (let i = 1; i < n - 1; i++) d += bend(i);
  return `${d}L${f(points[n - 1])}`;
}

export type HouseOptions = {
  /** Drawing width in units. Omit to size from the longest line. */
  width?: number;
  /** Height of each line at the eaves. */
  wall?: number;
  /** Extra height of the first line at the ridge. 0 gives a flat top. */
  roof?: number;
  gap?: number;
  /** Stroke relative to the narrowest letter. The logo sits at about 0.35. */
  weight?: number;
};

export type House = {
  d: string;
  clip: string;
  stroke: number;
  width: number;
  height: number;
};

export function toLettering(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[’‘`]/g, "'")
    .split("")
    .filter((c) => c in GLYPHS)
    .join("")
    .replace(/\s+/g, " ")
    .trim();
}

export function house(input: string[], opts: HouseOptions = {}): House {
  const lines = input.map(toLettering).filter(Boolean);
  if (!lines.length) lines.push("AASRA");

  const letterGap = 13;
  const longest = Math.max(
    ...lines.map((l) => l.split("").reduce((a, c) => a + Math.max(GLYPHS[c].w, 0.34), 0) + l.length * 0.2),
  );
  const width = opts.width ?? Math.max(230, Math.round(longest * 62));
  const wall = opts.wall ?? 260;
  const roof = opts.roof ?? Math.min(width * 0.36, wall * 0.8);
  const gap = opts.gap ?? 18;
  const weight = opts.weight ?? 0.35;

  const metrics = lines.map((line) => {
    const chars = line.split("");
    const sum = chars.reduce((a, c) => a + GLYPHS[c].w, 0) || 0.6;
    const thin = chars.filter((c) => GLYPHS[c].w === 0).length;
    return { chars, sum, thin };
  });

  // One stroke weight for the whole mark, set by its most crowded line.
  let stroke = Infinity;
  for (const m of metrics) {
    const inner = width - letterGap * (m.chars.length - 1);
    const unit = inner / (m.sum + m.thin * weight);
    stroke = Math.min(stroke, unit * weight);
  }
  stroke = Math.max(5, Math.min(stroke, Math.max(width * 0.075, 38)));

  const centre = width / 2;
  const slope = roof / centre;
  const parts: string[] = [];
  let y = 0;

  metrics.forEach((m, lineIndex) => {
    const hasRoof = lineIndex === 0 && roof > 0;
    const top = (x: number) => (hasRoof ? y + Math.abs(x - centre) * slope : y);
    const base = y + wall + (hasRoof ? roof : 0);
    const inner = width - letterGap * (m.chars.length - 1) - m.thin * stroke;
    const unit = m.sum > 0.61 || m.thin === 0 ? inner / m.sum : 0;
    const crown = hasRoof ? (stroke / 2) * Math.sqrt(1 + slope * slope) : stroke / 2;

    let x = m.sum <= 0.61 && m.thin === m.chars.length ? (width - m.thin * (stroke + letterGap)) / 2 : 0;
    for (const char of m.chars) {
      const glyph = GLYPHS[char];
      const w = glyph.w === 0 ? stroke : glyph.w * unit;
      const left = x + stroke / 2;
      const right = x + w - stroke / 2;
      // Corners pointing up the roof stay crisp and the lower ones stay round, as in the logo.
      const uphill = !hasRoof ? null : x + w <= centre + 1 ? 1 : x >= centre - 1 ? 0 : null;
      const radius = Math.min(stroke * 1.15, Math.max(stroke * 0.7, (w - stroke) / 2));

      for (const s of glyph.s) {
        const pts = s.p.map(([u, t, sharp]): XY => {
          const px = u === L ? x : u === R ? x + w : glyph.w === 0 ? x + stroke / 2 : left + (right - left) * u;
          const roofAt = top(px);
          const y0 = roofAt + crown;
          const y1 = base - stroke / 2;
          const py = t === "T" ? roofAt - (hasRoof ? stroke : 0) : t === "B" ? base : y0 + (y1 - y0) * t;
          let r = radius * (1 - (sharp ?? 0));
          if (t === 0 && uphill !== null && u === uphill) r *= 0.12;
          return { x: px, y: py, r };
        });
        parts.push(strokePath(pts, Boolean(s.closed)));
      }
      x += w + letterGap;
    }
    y = base + gap;
  });

  const height = y - gap;
  const clip = roof
    ? `M0 ${round(roof)}L${round(centre)} 0L${round(width)} ${round(roof)}V${round(height)}H0Z`
    : `M0 0H${round(width)}V${round(height)}H0Z`;

  return { d: parts.join(""), clip, stroke: round(stroke), width: round(width), height: round(height) };
}

const FILLER = new Set(
  (
    "a an and the of for with in on to by from new hot sale women womens men mens woman man ladies unisex girls boys " +
    "fashion casual plus size quality high style styles stylish trend trendy loose korean vintage spring summer autumn " +
    "fall winter season 2020 2021 2022 2023 2024 2025 2026 pcs piece pieces set sets brand luxury designer long short " +
    "sleeve sleeves button down up neck collar solid color colour printed print elegant sexy slim oversized streetwear"
  ).split(" "),
);

/**
 * Pick the words that get drawn. Supplier titles can run to 20 words, so this
 * keeps the few that name the piece and drops the search-engine filler.
 */
export function wordmarkLines(title: string, maxLines = 3): string[] {
  const words = toLettering(title)
    .split(" ")
    .map((w) => w.replace(/^[-.'&+]+|[-.'&+]+$/g, ""))
    .filter((w) => w.length > 1 && w.length <= 12);
  const useful = words.length <= maxLines ? words : words.filter((w) => !FILLER.has(w.toLowerCase().replace(/'/g, "")));
  const picked = (useful.length ? useful : words).slice(0, maxLines);
  if (!picked.length) return ["AASRA"];
  return picked;
}
