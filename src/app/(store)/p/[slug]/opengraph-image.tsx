import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { getProduct } from "@/lib/catalog";
import { wordmarkLines } from "@/lib/gable";
import { sized } from "@/lib/img";
import { money } from "@/lib/money";
import { getSettings } from "@/lib/settings";
import { shareImage, shareSize } from "@/lib/share-image";

export const size = shareSize;
export const contentType = "image/png";
export const alt = "AASRA piece";
export const dynamic = "force-dynamic";

/** The renderer reads JPEG and PNG only, and a supplier's server may be slow or gone. */
async function load(url: string | undefined): Promise<string | null> {
  if (!url) return null;
  try {
    if (/^\/images\/[\w-]+\.jpg$/.test(url)) return `data:image/jpeg;base64,${(await readFile(join(process.cwd(), "public", url))).toString("base64")}`;
    if (!url.startsWith("https://")) return null;
    const r = await fetch(sized(url, 640), { signal: AbortSignal.timeout(4000) });
    const type = r.headers.get("content-type") ?? "";
    if (!r.ok || !/image\/(jpeg|png)/.test(type)) return null;
    return `data:${type};base64,${Buffer.from(await r.arrayBuffer()).toString("base64")}`;
  } catch {
    return null;
  }
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const [p, s] = await Promise.all([getProduct((await params).slug), getSettings()]);
  if (!p) return shareImage({ lines: s.heroLines });
  return shareImage({ lines: wordmarkLines(p.wordmark || p.title), photo: await load(p.images[0]?.url), price: money(p.priceCents, s.currency) });
}
