"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import type { Highlight, ProductImage } from "@/db/schema";
import type { CardVariant } from "@/lib/catalog";
import { track } from "@/lib/client";
import type { DeliveryRules, DeliveryWindow } from "@/lib/delivery";
import type { BagLine } from "@/lib/orders";
import { bySize, closestSize, estimateSize } from "@/lib/sizes";
import { inStock } from "@/components/store/ProductCard";
import { useStore } from "@/components/store/StoreProvider";

export type ProductData = {
  id: number;
  slug: string;
  title: string;
  lettering: string[];
  hook: string;
  description: string;
  category: string | null;
  categorySlug: string | null;
  department: string;
  priceCents: number;
  compareAtCents: number | null;
  images: ProductImage[];
  videos: string[];
  variants: CardVariant[];
  highlights: Highlight[];
  material: string;
  care: string;
  fit: string;
  fitNote: string;
  ratingAvg: number;
  ratingCount: number;
  sold: number;
  delivery: DeliveryRules;
  /** Worked out on the server, so the dates are there before any script runs. */
  arrives: DeliveryWindow;
};

type Ctx = {
  p: ProductData;
  colors: { name: string; hex: string; available: boolean }[];
  color: string;
  setColor: (c: string) => void;
  sizes: CardVariant[];
  size: string;
  setSize: (s: string) => void;
  variant: CardVariant | null;
  price: number;
  mine: string | null;
  soldOut: boolean;
  nudge: number;
  justAdded: boolean;
  add: () => boolean;
  buyNow: () => void;
  line: (v: CardVariant) => BagLine;
  sizeRef: RefObject<HTMLDivElement | null>;
  ctaRef: RefObject<HTMLDivElement | null>;
};

const C = createContext<Ctx | null>(null);
export const useProduct = () => {
  const c = useContext(C);
  if (!c) throw new Error("useProduct needs ProductProvider");
  return c;
};

export function ProductProvider({ p, initialColor, children }: { p: ProductData; initialColor?: string; children: ReactNode }) {
  const { add: addLine, profile, markSeen, ready } = useStore();
  const router = useRouter();

  const colors = useMemo(() => {
    const map = new Map<string, { name: string; hex: string; available: boolean }>();
    for (const v of p.variants) {
      const c = map.get(v.color);
      if (c) c.available ||= inStock(v);
      else map.set(v.color, { name: v.color, hex: v.hex, available: inStock(v) });
    }
    return [...map.values()];
  }, [p.variants]);

  const [color, setColorState] = useState(
    () => colors.find((c) => c.name === initialColor)?.name ?? colors.find((c) => c.available)?.name ?? colors[0]?.name ?? "",
  );
  const sizes = useMemo(() => p.variants.filter((v) => v.color === color).sort((a, b) => bySize(a.size, b.size)), [p.variants, color]);
  const only = sizes.length === 1 ? sizes[0].size : "";
  const [size, setSize] = useState(only);
  const [nudge, setNudge] = useState(0);
  const [justAdded, setJustAdded] = useState(false);
  const sizeRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);
  const touched = useRef(false);

  const mine = profile ? closestSize(estimateSize(profile, p.fit), sizes.map((v) => v.size)) : null;
  const variant = sizes.find((v) => v.size === size) ?? null;
  const soldOut = !p.variants.some(inStock);

  // Returning shoppers get their size picked already, unless it has sold out.
  useEffect(() => {
    if (!ready || touched.current || size || !mine) return;
    const v = sizes.find((x) => x.size === mine);
    if (v && inStock(v)) setSize(mine);
  }, [ready, mine, size, sizes]);

  useEffect(() => {
    markSeen(p.id);
    track("product_view", p.id);
  }, [markSeen, p.id]);

  const setColor = (next: string) => {
    setColorState(next);
    const options = p.variants.filter((v) => v.color === next);
    if (options.length === 1) setSize(options[0].size);
    else if (size && !options.some((v) => v.size === size && inStock(v))) setSize("");
  };

  const line = useCallback(
    (v: CardVariant): BagLine => ({
      variantId: v.id,
      productId: p.id,
      slug: p.slug,
      title: p.title,
      color: v.color,
      hex: v.hex,
      size: v.size,
      image: p.images.find((i) => i.color && i.color === v.color)?.url ?? p.images[0]?.url ?? null,
      unitCents: v.priceCents,
      compareAtCents: p.compareAtCents,
      stock: v.stock,
      qty: 1,
    }),
    [p],
  );

  const askForSize = () => {
    setNudge((n) => n + 1);
    const el = sizeRef.current;
    if (!el) return;
    const box = el.getBoundingClientRect();
    if (box.top < 90 || box.bottom > window.innerHeight - 90) el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.querySelector<HTMLElement>("button:not(:disabled)")?.focus({ preventScroll: true });
  };

  const add = () => {
    if (!variant || !inStock(variant)) {
      askForSize();
      return false;
    }
    addLine(line(variant));
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1800);
    return true;
  };

  const buyNow = () => {
    if (!variant || !inStock(variant)) {
      askForSize();
      return;
    }
    addLine(line(variant), false);
    router.push("/checkout");
  };

  return (
    <C.Provider
      value={{
        p,
        colors,
        color,
        setColor,
        sizes,
        size,
        setSize: (z) => {
          touched.current = true;
          setSize(z);
        },
        variant,
        price: variant?.priceCents ?? p.priceCents,
        mine,
        soldOut,
        nudge,
        justAdded,
        add,
        buyNow,
        line,
        sizeRef,
        ctaRef,
      }}
    >
      {children}
    </C.Provider>
  );
}
