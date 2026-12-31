import { toCents } from "./money";
import { normaliseSize } from "./sizes";

export type ImportVariant = {
  color: string;
  size: string;
  sku: string;
  priceCents: number | null;
  stock: number | null;
};

export type ImportProduct = {
  slug: string;
  title: string;
  description: string;
  category: string;
  tags: string[];
  priceCents: number;
  compareAtCents: number | null;
  costCents: number | null;
  supplierName: string;
  supplierUrl: string;
  images: { url: string; color?: string }[];
  variants: ImportVariant[];
  active: boolean;
};

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const src = text.replace(/^\ufeff/, "");
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i++;
        } else quoted = false;
      } else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(cell);
      cell = "";
      if (row.some((x) => x.trim())) rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x.trim())) rows.push(row);
  return rows;
}

const strip = (html: string) =>
  html
    .replace(/<(br|\/p|\/li|\/h\d|\/div)[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#39;|&rsquo;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n+/g, "\n")
    .trim();

export const slugify = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70) || "piece";

/** Supplier titles are written for search engines. Trim them into something a person would say. */
export function tidyTitle(raw: string): string {
  let t = raw
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "")
    .replace(/\b(20\d\d|new arrivals?|new|hot sale|hot|free shipping|dropshipping|wholesale|high quality|big size|plus size)\b/gi, " ")
    .replace(/[|/\\,;:]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const seen = new Set<string>();
  const words = t.split(" ").filter((w) => {
    const k = w.toLowerCase();
    if (k.length > 3 && seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  t = words.slice(0, 7).join(" ").replace(/\s(for|with|and|in|of)$/i, "");
  return t ? t[0].toUpperCase() + t.slice(1) : raw.trim().slice(0, 80);
}

/**
 * Reads the Shopify product export (which most dropshipping tools can produce)
 * and plain sheets with title, price, image, category, sizes and colours columns.
 */
export function rowsToProducts(rows: string[][], tidy: boolean): { products: ImportProduct[]; problems: string[] } {
  const problems: string[] = [];
  if (rows.length < 2) return { products: [], problems: ["The file has no product rows under the header."] };
  const head = rows[0].map((h) => h.trim().toLowerCase());
  const at = (...names: string[]) => names.map((n) => head.indexOf(n)).find((i) => i >= 0) ?? -1;
  const col = {
    handle: at("handle", "slug", "url handle"),
    title: at("title", "name", "product name"),
    body: at("body (html)", "description", "body"),
    vendor: at("vendor", "supplier"),
    type: at("type", "category", "product type", "product category"),
    tags: at("tags"),
    published: at("published", "status"),
    o1n: at("option1 name"),
    o1v: at("option1 value"),
    o2n: at("option2 name"),
    o2v: at("option2 value"),
    price: at("variant price", "price"),
    compare: at("variant compare at price", "compare at price", "was"),
    cost: at("cost per item", "cost"),
    sku: at("variant sku", "sku"),
    qty: at("variant inventory qty", "stock", "quantity"),
    image: at("image src", "image", "images", "image url"),
    vimage: at("variant image"),
    sizes: at("sizes", "size"),
    colors: at("colors", "colours", "color", "colour"),
    link: at("supplier url", "link", "url"),
  };
  if (col.title < 0) return { products: [], problems: ["No Title column found. The first row should hold the column names."] };

  const get = (r: string[], i: number) => (i >= 0 ? (r[i] ?? "").trim() : "");
  const map = new Map<string, ImportProduct>();
  let last = "";
  rows.slice(1).forEach((r, index) => {
    const title = get(r, col.title);
    const key = get(r, col.handle) || (title ? slugify(title) : last);
    if (!key) return;
    last = key;
    let p = map.get(key);
    if (!p) {
      if (!title) return;
      const price = toCents(get(r, col.price));
      if (price <= 0) problems.push(`Row ${index + 2}: "${title.slice(0, 40)}" has no price, so it will be saved as a draft.`);
      const compare = toCents(get(r, col.compare));
      const status = get(r, col.published).toLowerCase();
      p = {
        slug: slugify(key),
        title: tidy ? tidyTitle(title) : title.slice(0, 140),
        description: strip(get(r, col.body)).slice(0, 4000),
        category: get(r, col.type).split(">").pop()!.trim().slice(0, 40),
        tags: get(r, col.tags).split(",").map((t) => t.trim()).filter(Boolean).slice(0, 12),
        priceCents: price,
        compareAtCents: compare > price ? compare : null,
        costCents: toCents(get(r, col.cost)) || null,
        supplierName: get(r, col.vendor).slice(0, 80),
        supplierUrl: /^https?:\/\//.test(get(r, col.link)) ? get(r, col.link) : "",
        images: [],
        variants: [],
        active: price > 0 && !["false", "draft", "no", "0", "archived"].includes(status),
      };
      map.set(key, p);
    }
    for (const url of get(r, col.image).split(/[\s|;]+/)) {
      if (/^https?:\/\//.test(url) && !p.images.some((i) => i.url === url)) p.images.push({ url });
    }

    const options: Record<string, string> = {};
    for (const [n, v] of [
      [col.o1n, col.o1v],
      [col.o2n, col.o2v],
    ]) {
      const value = get(r, v);
      if (!value || value === "Default Title") continue;
      // Shopify only writes the option name on a product's first row.
      const name = get(r, n).toLowerCase();
      const isColor = name ? /colou?r|style|pattern/.test(name) : !/^(\d|x*[sml]$|\dxl|one|free)/i.test(value);
      options[isColor ? "color" : "size"] = value;
    }
    const qtyRaw = get(r, col.qty);
    const base = {
      sku: get(r, col.sku),
      priceCents: toCents(get(r, col.price)) || null,
      stock: qtyRaw === "" ? null : Math.max(0, parseInt(qtyRaw, 10) || 0),
    };
    if (options.color || options.size) {
      p.variants.push({ ...base, color: options.color ?? "", size: normaliseSize(options.size ?? "") });
      const vi = get(r, col.vimage);
      if (options.color && /^https?:\/\//.test(vi)) {
        const hit = p.images.find((i) => i.url === vi);
        if (hit) hit.color = options.color;
        else p.images.push({ url: vi, color: options.color });
      }
    } else if (title && (col.sizes >= 0 || col.colors >= 0)) {
      const sizes = get(r, col.sizes).split(/[,|;/]+/).map((x) => x.trim()).filter(Boolean);
      const colors = get(r, col.colors).split(/[,|;/]+/).map((x) => x.trim()).filter(Boolean);
      for (const c of colors.length ? colors : [""])
        for (const z of sizes.length ? sizes : [""]) p.variants.push({ ...base, color: c, size: normaliseSize(z) });
    }
  });
  const list = [...map.values()].map((p) => ({
    ...p,
    images: p.images.slice(0, 12),
    variants: p.variants.length ? p.variants.slice(0, 120) : [{ color: "", size: "One size", sku: "", priceCents: null, stock: null }],
  }));
  return { products: list, problems };
}
