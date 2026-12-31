/**
 * Suppliers name colours however they like ("Army", "Khaki 02", "Deep wine").
 * Shoppers filter by twelve plain words. This file maps one to the other.
 */
export const FAMILIES = [
  { name: "Black", hex: "#1d1b1c" },
  { name: "White", hex: "#fbfaf7" },
  { name: "Grey", hex: "#8d9196" },
  { name: "Cream", hex: "#eadfc9" },
  { name: "Brown", hex: "#8a5a3a" },
  { name: "Red", hex: "#a51c2a" },
  { name: "Pink", hex: "#e79bb0" },
  { name: "Orange", hex: "#e2752f" },
  { name: "Yellow", hex: "#e5b52c" },
  { name: "Green", hex: "#5d7d4d" },
  { name: "Blue", hex: "#3f66a8" },
  { name: "Purple", hex: "#7b5a94" },
] as const;

const WORDS: [RegExp, string, string][] = [
  [/black|onyx|\bink\b|jet|night|kohl/i, "Black", "#1d1b1c"],
  [/ivory|cream|beige|sand|khadi|oat|bone|ecru|nude|stone|natural|khaki/i, "Cream", "#e6dac3"],
  [/white|snow|cloud|chalk|milk/i, "White", "#fbfaf7"],
  [/gr[ea]y|charcoal|ash|slate|silver|smoke|graphite/i, "Grey", "#8d9196"],
  [/camel|tan|brown|coffee|chocolate|espresso|caramel|clay|mocha|rust|walnut|honey/i, "Brown", "#8a5a3a"],
  [/wine|burgundy|maroon|red|crimson|lac\b|madder|cherry|sindoor|oxblood|ruby/i, "Red", "#8c1a2b"],
  [/pink|rose|blush|rani|gulabi|fuchsia|magenta|coral|mauve/i, "Pink", "#dd8ea6"],
  [/orange|tangerine|terracotta|apricot|peach|persimmon/i, "Orange", "#e2752f"],
  [/yellow|mustard|gold|haldi|marigold|lemon|saffron/i, "Yellow", "#dfae2a"],
  [/green|olive|army|mint|sage|fern|leaf|emerald|moss|peacock|teal/i, "Green", "#5d7d4d"],
  [/blue|navy|indigo|denim|sky|cobalt|aqua|rinse|dip/i, "Blue", "#3f66a8"],
  [/purple|lilac|lavender|violet|plum|aubergine/i, "Purple", "#7b5a94"],
];

export function guessColor(name: string): { family: string; hex: string } {
  for (const [re, family, hex] of WORDS) if (re.test(name)) return { family, hex };
  return { family: "", hex: "#b9b9b9" };
}

const rgb = (hex: string): [number, number, number] | null => {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

export function familyFor(name: string, hex: string): string {
  const byName = guessColor(name).family;
  if (byName) return byName;
  const c = rgb(hex);
  if (!c) return "";
  let best = "";
  let bestD = Infinity;
  for (const f of FAMILIES) {
    const t = rgb(f.hex)!;
    const d = (c[0] - t[0]) ** 2 + (c[1] - t[1]) ** 2 + (c[2] - t[2]) ** 2;
    if (d < bestD) {
      bestD = d;
      best = f.name;
    }
  }
  return best;
}
