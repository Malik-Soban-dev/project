/**
 * Supplier photos live on other people's servers. The big CDNs can resize by
 * URL, so ask them for the size we need instead of downloading 4000px files.
 */
export const isVideo = (url: string) => /\.(mp4|webm|mov)(\?|#|$)/i.test(url);

const NEXT_WIDTHS = [384, 640, 828, 1080, 1200, 1920];

export function sized(src: string, width: number): string {
  if (src.startsWith("/images/")) {
    const w = NEXT_WIDTHS.find((n) => n >= width) ?? 1920;
    return `/_next/image?url=${encodeURIComponent(src)}&w=${w}&q=75`;
  }
  if (src.startsWith("/") || src.startsWith("data:")) return src;
  try {
    const u = new URL(src);
    if (u.hostname === "images.pexels.com") {
      u.search = `?auto=compress&cs=tinysrgb&w=${width}`;
      return u.toString();
    }
    if (u.hostname === "images.unsplash.com") {
      u.searchParams.set("w", String(width));
      u.searchParams.set("auto", "format");
      u.searchParams.set("q", "75");
      return u.toString();
    }
    if (u.hostname === "cdn.shopify.com") {
      u.searchParams.set("width", String(width));
      return u.toString();
    }
    if (/alicdn\.com$/.test(u.hostname) && /\.(jpe?g|png|webp)$/i.test(u.pathname)) {
      const step = width <= 350 ? 350 : width <= 640 ? 640 : 960;
      return `${src}_${step}x${step}.jpg`;
    }
    if (u.hostname === "res.cloudinary.com") {
      return src.replace("/upload/", `/upload/f_auto,q_auto,w_${width}/`);
    }
  } catch {
    return src;
  }
  return src;
}

const WIDTHS = [384, 640, 828, 1080, 1200];

export function srcSet(src: string): string | undefined {
  if (sized(src, 384) === src) return undefined;
  const seen = new Set<string>();
  return WIDTHS.map((w) => [sized(src, w), w] as const)
    .filter(([u]) => !seen.has(u) && seen.add(u))
    .map(([u, w]) => `${u} ${w}w`)
    .join(", ");
}
