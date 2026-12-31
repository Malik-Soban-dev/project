"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowIcon } from "@/components/brand/icons";
import type { ProductCard as Card } from "@/lib/catalog";
import { api } from "@/lib/client";
import { ProductCard } from "./ProductCard";
import { useStore } from "./StoreProvider";

/** Pieces hung along one rail. Drag, scroll or use the arrows. */
export function ProductRail({ title, text, items, href, hrefLabel = "See all" }: { title: string; text?: string; items: Card[]; href?: string; hrefLabel?: string }) {
  const track = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });

  const measure = () => {
    const el = track.current;
    if (el) setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
  };
  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [items.length]);

  const move = (dir: 1 | -1) => track.current?.scrollBy({ left: dir * track.current.clientWidth * 0.8, behavior: "smooth" });
  const arrow = "grid size-12 place-items-center rounded-md border-[1.5px] border-lac/50 transition-colors enabled:hover:bg-lac enabled:hover:text-khadi disabled:opacity-30";

  return (
    <div>
      <div className="mx-auto flex max-w-[96rem] items-end justify-between gap-6 px-5 pb-7 sm:px-8 lg:px-10">
        <div>
          <h2 className="wide text-[clamp(1.7rem,3.4vw,2.9rem)]">{title}</h2>
          {text && <p className="mt-2 max-w-[52ch] text-lg">{text}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {href && <Link href={href} className="link mr-2 inline-flex min-h-11 items-center font-semibold">{hrefLabel}</Link>}
          {!(edge.start && edge.end) && (
            <span className="hidden gap-2 lg:flex">
              <button type="button" className={arrow} aria-label="Scroll back" disabled={edge.start} onClick={() => move(-1)}><ArrowIcon className="rotate-180" /></button>
              <button type="button" className={arrow} aria-label="Scroll on" disabled={edge.end} onClick={() => move(1)}><ArrowIcon /></button>
            </span>
          )}
        </div>
      </div>
      <ul ref={track} onScroll={measure} className="rail-scroll bleed-row gap-6 sm:gap-8">
        {items.map((p) => (
          <li key={p.id} className="w-[62vw] max-w-[19rem] shrink-0 snap-start sm:w-[17rem] lg:w-[19rem]">
            <ProductCard p={p} sizes="(min-width:640px) 19rem, 62vw" />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Arrows for a scrolling row that was rendered on the server. */
export function ScrollButtons({ target }: { target: string }) {
  const [edge, setEdge] = useState({ start: true, end: false });
  useEffect(() => {
    const el = document.getElementById(target);
    if (!el) return;
    const on = () => setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
    on();
    el.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      el.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, [target]);
  const move = (dir: 1 | -1) => {
    const el = document.getElementById(target);
    el?.scrollBy({ left: dir * el.clientWidth * 0.7, behavior: "smooth" });
  };
  if (edge.start && edge.end) return null;
  const arrow = "grid size-12 place-items-center rounded-md border-[1.5px] border-lac/50 transition-colors enabled:hover:bg-lac enabled:hover:text-khadi disabled:opacity-30";
  return (
    <span className="hidden shrink-0 gap-2 lg:flex">
      <button type="button" className={arrow} aria-label="Scroll back" disabled={edge.start} onClick={() => move(-1)}><ArrowIcon className="rotate-180" /></button>
      <button type="button" className={arrow} aria-label="Scroll on" disabled={edge.end} onClick={() => move(1)}><ArrowIcon /></button>
    </span>
  );
}

export function RecentlySeen({ exclude }: { exclude?: number }) {
  const { seen, ready } = useStore();
  const [items, setItems] = useState<Card[]>([]);
  const ids = seen.filter((i) => i !== exclude).slice(0, 10).join(",");
  useEffect(() => {
    if (!ready || !ids) return;
    let live = true;
    api<{ items: Card[] }>(`/api/search?ids=${ids}`).then((r) => live && setItems(r.items)).catch(() => undefined);
    return () => {
      live = false;
    };
  }, [ids, ready]);
  if (items.length < 2) return null;
  return (
    <section className="pb-20 lg:pb-28">
      <ProductRail title="You looked at these" items={items} />
    </section>
  );
}
