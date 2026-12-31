"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CheckIcon, HeartIcon, PlusIcon, StarIcon } from "@/components/brand/icons";
import { RibbonKnot } from "@/components/brand/Ribbon";
import { Img } from "@/components/Img";
import type { CardVariant, ProductCard as Card } from "@/lib/catalog";
import { percentOff } from "@/lib/money";
import type { BagLine } from "@/lib/orders";
import { bySize, closestSize, estimateSize } from "@/lib/sizes";
import { useStore } from "./StoreProvider";

export const inStock = (v: { stock: number | null }) => v.stock === null || v.stock > 0;

export function toLine(p: Card, v: CardVariant): BagLine {
  return {
    variantId: v.id,
    productId: p.id,
    slug: p.slug,
    title: p.title,
    color: v.color,
    hex: v.hex,
    size: v.size,
    image: p.images.find((i) => i.color === v.color)?.url ?? p.images[0]?.url ?? null,
    unitCents: v.priceCents,
    compareAtCents: p.compareAtCents,
    stock: v.stock,
    qty: 1,
  };
}

type Props = {
  p: Card;
  sizes?: string;
  eager?: boolean;
  /** Draws the hanging rail across the top of the row. */
  rail?: boolean;
  compact?: boolean;
};

export function ProductCard({ p, sizes = "(min-width:1024px) 25vw, 50vw", eager, rail = true, compact }: Props) {
  const { money, add, saved, toggleSaved, profile, s } = useStore();
  const [tray, setTray] = useState(false);
  const [color, setColor] = useState(p.variants[0]?.color ?? "");
  const [added, setAdded] = useState(false);

  const colors = useMemo(() => {
    const seen = new Map<string, string>();
    p.variants.forEach((v) => v.color && !seen.has(v.color) && seen.set(v.color, v.hex));
    return [...seen];
  }, [p.variants]);

  const options = p.variants.filter((v) => v.color === color).sort((a, b) => bySize(a.size, b.size));
  const available = p.variants.filter(inStock);
  const soldOut = !available.length;
  const off = percentOff(p.priceCents, p.compareAtCents);
  const isSaved = saved.includes(p.id);
  const mine = profile ? closestSize(estimateSize(profile, p.fit), options.filter(inStock).map((v) => v.size)) : null;
  const href = `/p/${p.slug}${color && color !== colors[0]?.[0] ? `?color=${encodeURIComponent(color)}` : ""}`;
  const main = p.images.find((i) => i.color === color) ?? p.images[0];
  const alt = p.images.find((i) => i.url !== main?.url && (!i.color || i.color === color));
  const tracked = available.reduce((a, v) => (a === null || v.stock === null ? null : a + v.stock), 0 as number | null);
  const low = !soldOut && tracked !== null && tracked <= s.lowStockAt;

  const quick = () => {
    if (available.length === 1) {
      add(toLine(p, available[0]));
      return;
    }
    setTray((t) => !t);
  };

  return (
    <article className={`hang-group group relative ${rail ? "pt-6" : ""}`}>
      {rail && (
        <>
          <span aria-hidden className="absolute -left-3 right-[-0.75rem] top-0 h-[2px] bg-lac/80 sm:-left-4 sm:right-[-1rem]" />
          <span aria-hidden className="ribbon absolute left-1/2 top-0 h-9 w-[7px] -translate-x-1/2" />
        </>
      )}
      <div className={rail ? "hang" : ""}>
        <div className="relative">
          <Link href={href} className="gable-card relative block aspect-[100/128] overflow-hidden bg-dip/70" aria-label={p.title}>
            <Img
              src={main?.url}
              alt={main?.alt || p.title}
              label={p.wordmark || p.title}
              sizes={sizes}
              eager={eager}
              className="sink absolute inset-0 size-full object-cover"
            />
            {alt && (
              <Img
                src={alt.url}
                alt=""
                label={p.title}
                sizes={sizes}
                className="absolute inset-0 hidden size-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100 lg:block"
              />
            )}
          </Link>
          {rail && <span aria-hidden className="absolute left-1/2 top-[1.7%] size-[7px] -translate-x-1/2 rounded-full bg-mist ring-[1.5px] ring-sindoor" />}
          {rail && (
            <RibbonKnot className="pointer-events-none absolute left-1/2 top-[1.7%] z-10 h-auto w-[52px] -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_3px_5px_rgba(51,6,15,0.45)] lg:w-[60px]" />
          )}

          {(soldOut || low || p.isNew) && (
            <span className="absolute bottom-3 left-3 rounded-sm bg-khadi px-2 py-1 text-[0.8rem] font-semibold leading-none text-lac-deep">
              {soldOut ? "Sold out" : low ? `Last ${tracked}` : "New"}
            </span>
          )}

          {!soldOut && (
            <button
              type="button"
              onClick={quick}
              aria-expanded={available.length > 1 ? tray : undefined}
              aria-label={available.length === 1 ? `Add ${p.title} to bag` : `Choose a size of ${p.title}`}
              className={`absolute bottom-3 right-3 z-10 grid size-11 place-items-center rounded-md bg-lac text-khadi transition-[background-color,rotate] duration-300 hover:bg-sindoor-deep ${tray ? "rotate-45" : ""}`}
            >
              <PlusIcon width={19} height={19} />
            </button>
          )}

          {tray && (
            <div className="rise-in absolute inset-x-0 bottom-0 bg-khadi/95 p-3 pb-[4.25rem]">
              <p className="mb-2 text-[0.85rem] font-medium">{added ? "In your bag" : "Tap your size"}</p>
              <div className="flex flex-wrap gap-1.5">
                {options.map((v) => {
                  const ok = inStock(v);
                  return (
                    <button
                      key={v.id}
                      type="button"
                      disabled={!ok}
                      onClick={() => {
                        add(toLine(p, v));
                        setAdded(true);
                        setTimeout(() => {
                          setTray(false);
                          setAdded(false);
                        }, 700);
                      }}
                      className={`tnum relative min-h-11 min-w-11 rounded-md border-[1.5px] px-2.5 text-[0.95rem] font-semibold transition-colors ${
                        ok ? "border-lac/40 hover:border-lac hover:bg-lac hover:text-khadi" : "border-lac/15 text-lac-soft/60 line-through"
                      } ${mine === v.size ? "border-lac bg-dip/60" : ""}`}
                    >
                      {v.size}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="flex items-start justify-between gap-2 pt-3">
        <div className="min-w-0">
          <h3 className={`semiwide font-semibold leading-snug ${compact ? "text-[0.95rem]" : "text-[1.02rem]"}`}>
            <Link href={href} className="line-clamp-2 hover:underline hover:decoration-1 hover:underline-offset-4">
              {p.title}
            </Link>
          </h3>
          <p className="tnum mt-1 flex flex-wrap items-baseline gap-x-2 text-[0.98rem]">
            <span className={off ? "font-semibold text-sindoor-deep" : "font-medium"}>{money(p.priceCents)}</span>
            {off > 0 && (
              <>
                <s className="text-[0.9rem] text-lac-soft">
                  <span className="sr-only">Was </span>
                  {money(p.compareAtCents!)}
                </s>
                <span className="text-[0.85rem] text-sindoor-deep">{off}% off</span>
              </>
            )}
          </p>
          {!compact && (colors.length > 1 || p.ratingCount > 0) && (
            <div className="mt-2 flex min-h-6 flex-wrap items-center gap-x-3 gap-y-1">
              {colors.length > 1 && (
                <span className="flex">
                  {colors.slice(0, 5).map(([name, hex]) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => setColor(name)}
                      aria-label={`Show ${name}`}
                      aria-pressed={color === name}
                      className="grid size-7 place-items-center first:-ml-1"
                    >
                      <span
                        className={`gable-mini block h-5 w-[1.05rem] transition-transform ${color === name ? "scale-110" : "scale-[0.82] opacity-85"}`}
                        style={{ background: hex, boxShadow: "inset 0 0 0 1px rgba(51,6,15,.22)" }}
                      />
                    </button>
                  ))}
                  {colors.length > 5 && <span className="self-center text-[0.85rem] text-lac-soft">+{colors.length - 5}</span>}
                </span>
              )}
              {p.ratingCount > 0 && (
                <span className="tnum inline-flex items-center gap-1 text-[0.88rem] text-lac-soft">
                  <StarIcon width={14} height={14} className="text-lac" />
                  {p.ratingAvg.toFixed(1)}
                  <span className="sr-only"> out of 5, {p.ratingCount} reviews</span>
                </span>
              )}
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => toggleSaved(p.id, p.title)}
          aria-pressed={isSaved}
          aria-label={isSaved ? `Remove ${p.title} from saved` : `Save ${p.title}`}
          className={`-mr-2 -mt-1 grid size-11 shrink-0 place-items-center rounded-md transition-colors hover:bg-dip/60 ${isSaved ? "text-sindoor" : ""}`}
        >
          <HeartIcon filled={isSaved} width={20} height={20} />
        </button>
      </div>
      {added && (
        <span className="sr-only" role="status">
          <CheckIcon /> Added
        </span>
      )}
    </article>
  );
}
