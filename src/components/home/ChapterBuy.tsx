"use client";

import Link from "next/link";
import { useState } from "react";
import { inStock, toLine } from "@/components/store/ProductCard";
import { useStore } from "@/components/store/StoreProvider";
import type { ProductCard } from "@/lib/catalog";
import { bySize, closestSize, estimateSize } from "@/lib/sizes";

/** Buy straight from the chapter, without opening the product page. */
export function ChapterBuy({ p, dark }: { p: ProductCard; dark: boolean }) {
  const { add, money, profile } = useStore();
  const colors = [...new Map(p.variants.map((v) => [v.color, v.hex])).entries()];
  const [color, setColor] = useState(p.variants.find(inStock)?.color ?? colors[0]?.[0] ?? "");
  const sizes = p.variants.filter((v) => v.color === color).sort((a, b) => bySize(a.size, b.size));
  const mine = profile ? closestSize(estimateSize(profile, p.fit), sizes.filter(inStock).map((v) => v.size)) : null;
  const [size, setSize] = useState("");
  const [warn, setWarn] = useState(false);
  const chosen = size || mine || (sizes.length === 1 ? sizes[0].size : "");
  const variant = sizes.find((v) => v.size === chosen && inStock(v));
  const soldOut = !p.variants.some(inStock);

  const on = dark ? "border-khadi bg-khadi text-lac-deep" : "border-lac bg-lac text-khadi";
  const off = dark ? "border-dip/45 enabled:hover:border-khadi" : "border-lac/35 enabled:hover:border-lac";

  return (
    <div className="mt-6 max-w-[30rem]">
      {colors.length > 1 && (
        <div className="mb-4 flex items-center gap-1.5">
          {colors.map(([name, hex]) => (
            <button key={name} type="button" aria-pressed={color === name} aria-label={name} title={name} onClick={() => { setColor(name); setSize(""); }} className={`grid h-12 w-11 place-items-center rounded-md ${color === name ? (dark ? "bg-khadi/20" : "bg-lac/10") : ""}`}>
              <span className="gable-mini block h-8 w-[1.6rem]" style={{ background: hex, boxShadow: `inset 0 0 0 1.5px ${dark ? "rgba(244,237,224,.45)" : "rgba(51,6,15,.22)"}` }} />
            </button>
          ))}
          <span className="ml-2">{color}</span>
        </div>
      )}
      {sizes.length > 1 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Size">
          {sizes.map((v) => (
            <button key={v.id} type="button" disabled={!inStock(v)} aria-pressed={chosen === v.size} onClick={() => { setSize(v.size); setWarn(false); }} className={`tnum min-h-12 min-w-13 rounded-md border-[1.5px] px-3 font-semibold transition-colors disabled:line-through disabled:opacity-40 ${chosen === v.size ? on : off}`}>{v.size}</button>
          ))}
        </div>
      )}
      {warn && !variant && <p role="alert" className="mt-2 font-medium">Choose a size first.</p>}
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
        <button type="button" disabled={soldOut} onClick={() => (variant ? add(toLine(p, variant)) : setWarn(true))} className={`btn tnum ${dark ? "btn-khadi" : "btn-lac"}`}>{soldOut ? "Sold out" : `Add to bag, ${money(variant?.priceCents ?? p.priceCents)}`}</button>
        <Link href={`/p/${p.slug}`} className="link inline-flex min-h-11 items-center font-semibold">See everything about it</Link>
      </div>
    </div>
  );
}
