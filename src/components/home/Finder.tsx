"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { InlineSelect } from "@/components/shop/InlineSelect";
import { useStore } from "@/components/store/StoreProvider";
import type { Facets } from "@/lib/catalog";
import { api } from "@/lib/client";
import { estimateSize } from "@/lib/sizes";

/** Round price steps that actually split this catalogue, whatever its currency. */
export function priceSteps(minCents: number, maxCents: number): number[] {
  const lo = minCents / 100;
  const hi = maxCents / 100;
  if (hi <= lo) return [];
  const raw = [0.2, 0.4, 0.65].map((f) => lo + (hi - lo) * f);
  const nice = raw.map((n) => {
    const mag = 10 ** Math.floor(Math.log10(n));
    const step = n / mag < 3 ? mag / 2 : mag;
    return Math.round(n / step) * step;
  });
  return [...new Set(nice)].filter((n) => n > lo && n < hi);
}

/** Thousands of pieces turned into one sentence you finish yourself. */
export function Finder({ facets, total }: { facets: Facets; total: number }) {
  const { money, profile } = useStore();
  const router = useRouter();
  const [cat, setCat] = useState("");
  const [size, setSize] = useState("");
  const [max, setMax] = useState("");
  const [count, setCount] = useState(total);
  const [pending, start] = useTransition();

  useEffect(() => {
    if (profile && !size) {
      const mine = estimateSize(profile);
      if (facets.sizes.some((s) => s.name === mine)) setSize(mine);
    }
    // Only when a saved profile first loads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile]);

  useEffect(() => {
    const q = new URLSearchParams({ count: "1" });
    if (cat) q.set("category", cat);
    if (size) q.set("size", size);
    if (max) q.set("max", max);
    let live = true;
    api<{ total: number }>(`/api/search?${q}`).then((r) => live && setCount(r.total)).catch(() => undefined);
    return () => {
      live = false;
    };
  }, [cat, size, max]);

  const go = () => {
    const q = new URLSearchParams();
    if (size) q.set("size", size);
    if (max) q.set("max", max);
    start(() => router.push(`/shop${cat ? `/${cat}` : ""}${q.size ? `?${q}` : ""}`));
  };

  return (
    <section className="mx-auto max-w-[96rem] px-5 pt-20 sm:px-8 lg:px-10 lg:pt-28" aria-label="Find a piece">
      <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
        <p className="wide max-w-[24ch] text-[clamp(1.9rem,4.6vw,4rem)] !leading-[1.22]">
          I&apos;m after{" "}
          <InlineSelect label="Kind of piece" value={cat} onChange={setCat} options={[{ value: "", label: "something good" }, ...facets.categories.map((c) => ({ value: c.slug, label: c.name.toLowerCase() }))]} />{" "}
          in{" "}
          <InlineSelect label="Size" value={size} onChange={setSize} options={[{ value: "", label: "any size" }, ...facets.sizes.map((s) => ({ value: s.name, label: `size ${s.name}` }))]} />{" "}
          at{" "}
          <InlineSelect label="Price" value={max} onChange={setMax} options={[{ value: "", label: "any price" }, ...priceSteps(facets.price.min, facets.price.max).map((n) => ({ value: String(n), label: `under ${money(n * 100)}` }))]} />
        </p>
        <button type="button" onClick={go} disabled={!count || pending} className="btn btn-lac tnum min-h-[3.75rem] shrink-0 px-8 text-lg" aria-live="polite">
          {count === 0 ? "Nothing yet, try loosening it" : count === 1 ? "Show me the one" : `Show me ${count.toLocaleString("en")} pieces`}
        </button>
      </div>
    </section>
  );
}
