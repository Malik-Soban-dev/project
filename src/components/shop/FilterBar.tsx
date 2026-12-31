"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { createContext, useContext, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { CloseIcon, FilterIcon } from "@/components/brand/icons";
import { priceSteps } from "@/components/home/Finder";
import { Dialog } from "@/components/store/Dialog";
import { useStore } from "@/components/store/StoreProvider";
import type { Facets } from "@/lib/catalog";
import { estimateSize } from "@/lib/sizes";
import { DEPARTMENTS, SORTS } from "@/lib/store-config";
import { InlineSelect } from "./InlineSelect";

type Patch = Record<string, string | null>;
type Nav = { go: (patch: Patch, category?: string | null) => void; pending: boolean; params: URLSearchParams; category: string | null };

const Ctx = createContext<Nav | null>(null);
const useNav = () => useContext(Ctx)!;

/** Every filter lives in the address bar, so a narrowed-down shop can be shared or reopened. */
export function ShopNav({ category, children }: { category: string | null; children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const go = (patch: Patch, next?: string | null) => {
    const q = new URLSearchParams(params.toString());
    if (!("page" in patch)) {
      q.delete("page");
      q.delete("start");
    }
    for (const [k, v] of Object.entries(patch)) {
      if (v) q.set(k, v);
      else q.delete(k);
    }
    const path = next === undefined ? pathname : next ? `/shop/${next}` : "/shop";
    start(() => router.push(`${path}${q.size ? `?${q}` : ""}`, { scroll: false }));
  };
  return <Ctx.Provider value={{ go, pending, params: new URLSearchParams(params.toString()), category }}>{children}</Ctx.Provider>;
}

export function Pending({ children }: { children: ReactNode }) {
  const { pending } = useNav();
  return <div aria-busy={pending} className={`transition-opacity duration-200 ${pending ? "opacity-45" : ""}`}>{children}</div>;
}

const listOf = (v: string | null) => (v ? v.split(",").filter(Boolean) : []);
const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]).join(",") || null;

export function FilterSentence({ facets }: { facets: Facets }) {
  const { go, params, category } = useNav();
  const { money } = useStore();
  const sizes = listOf(params.get("size"));
  const colors = listOf(params.get("color"));
  const max = params.get("max") ?? "";
  const steps = priceSteps(facets.price.min, facets.price.max);
  const many = (list: string[], unit: string) => (list.length > 1 ? [{ value: list.join(","), label: `${list.length} ${unit}`, disabled: true }] : []);
  return (
    <p className="semiwide max-w-[38ch] text-[clamp(1.45rem,2.7vw,2.25rem)] font-semibold leading-[1.4] tracking-[-0.02em]">
      Show me{" "}
      <InlineSelect label="Kind of piece" value={category ?? ""} onChange={(v) => go({}, v || null)} options={[{ value: "", label: "everything" }, ...facets.categories.map((c) => ({ value: c.slug, label: c.name.toLowerCase() }))]} />{" "}
      for{" "}
      <InlineSelect label="Who it's for" value={params.get("for") ?? ""} onChange={(v) => go({ for: v || null })} options={[{ value: "", label: "anyone" }, ...DEPARTMENTS.map((d) => ({ value: d.id, label: d.label.toLowerCase() }))]} />{" "}
      in{" "}
      <InlineSelect label="Colour" value={colors.join(",")} onChange={(v) => go({ color: v || null })} options={[{ value: "", label: "any colour" }, ...many(colors, "colours"), ...facets.colors.map((c) => ({ value: c.name, label: c.name.toLowerCase() }))]} />
      {facets.sizes.length > 1 && (
        <>
          ,{" "}
          <InlineSelect label="Size" value={sizes.join(",")} onChange={(v) => go({ size: v || null })} options={[{ value: "", label: "any size" }, ...many(sizes, "sizes"), ...facets.sizes.map((s) => ({ value: s.name, label: `size ${s.name}` }))]} />
        </>
      )}
      ,{" "}
      <InlineSelect label="Price" value={max} onChange={(v) => go({ max: v || null, min: null })} options={[{ value: "", label: "at any price" }, ...(max && !steps.includes(Number(max)) ? [{ value: max, label: `under ${money(Number(max) * 100)}` }] : []), ...steps.map((n) => ({ value: String(n), label: `under ${money(n * 100)}` }))]} />.
    </p>
  );
}

const Tick = ({ on, onClick, children, count, disabled }: { on: boolean; onClick: () => void; children: ReactNode; count?: number; disabled?: boolean }) => (
  <button type="button" aria-pressed={on} onClick={onClick} disabled={disabled} className={`flex min-h-11 items-center gap-2 rounded-md border-[1.5px] px-3.5 font-medium transition-colors disabled:opacity-40 ${on ? "border-lac bg-lac text-khadi" : "border-dip-deep enabled:hover:border-lac"}`}>
    {children}
    {count !== undefined && <span className="tnum text-[0.88rem] opacity-70">{count}</span>}
  </button>
);

export function FilterBar({ facets, total, view }: { facets: Facets; total: number; view: string }) {
  const { go, params, category, pending } = useNav();
  const { money, profile } = useStore();
  const [open, setOpen] = useState(false);
  const [stuck, setStuck] = useState(false);
  const mark = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = mark.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting), { rootMargin: "-65px 0px 0px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const sizes = listOf(params.get("size"));
  const colors = listOf(params.get("color"));
  const mine = profile ? estimateSize(profile) : null;
  const chips: { label: string; clear: () => void }[] = [
    ...(params.get("q") ? [{ label: `“${params.get("q")}”`, clear: () => go({ q: null }) }] : []),
    ...(params.get("for") ? [{ label: DEPARTMENTS.find((d) => d.id === params.get("for"))?.label ?? "", clear: () => go({ for: null }) }] : []),
    ...colors.map((c) => ({ label: c, clear: () => go({ color: toggle(colors, c) }) })),
    ...sizes.map((z) => ({ label: `Size ${z}`, clear: () => go({ size: toggle(sizes, z) }) })),
    ...(params.get("min") || params.get("max") ? [{ label: params.get("min") ? `${money(Number(params.get("min")) * 100)} to ${params.get("max") ? money(Number(params.get("max")) * 100) : "any"}` : `Under ${money(Number(params.get("max")) * 100)}`, clear: () => go({ min: null, max: null }) }] : []),
    ...(params.get("sale") ? [{ label: "On sale", clear: () => go({ sale: null }) }] : []),
    ...(params.get("stock") ? [{ label: "In stock", clear: () => go({ stock: null }) }] : []),
  ].filter((c) => c.label);
  const clearAll = () => go({ q: null, for: null, color: null, size: null, min: null, max: null, sale: null, stock: null });

  const steps = priceSteps(facets.price.min, facets.price.max);
  const bands = steps.length ? [[null, steps[0]], ...steps.slice(1).map((n, i) => [steps[i], n]), [steps[steps.length - 1], null]] : [];

  return (
    <>
      <div ref={mark} aria-hidden className="h-px" />
      <div className={`sticky top-16 z-20 bg-mist ${stuck ? "shadow-[0_1px_0_var(--color-dip)]" : ""}`}>
        <div className="mx-auto flex max-w-[96rem] items-center gap-3 px-5 py-2.5 sm:px-8 lg:px-10">
          <p className="tnum shrink-0 font-semibold" aria-live="polite">{total.toLocaleString("en")} {total === 1 ? "piece" : "pieces"}</p>
          <div className="rail-scroll min-w-0 flex-1 gap-2">
            {chips.map((c) => (
              <button key={c.label} type="button" onClick={c.clear} aria-label={`Remove filter: ${c.label}`} className="flex min-h-10 shrink-0 items-center gap-1.5 rounded-md bg-dip/70 pl-3 pr-2 text-[0.95rem] font-medium hover:bg-dip">{c.label} <CloseIcon width={14} /></button>
            ))}
            {chips.length > 1 && <button type="button" onClick={clearAll} className="link min-h-10 shrink-0 px-2 text-[0.95rem]">Clear all</button>}
          </div>
          <div className="hidden shrink-0 items-center gap-0.5 md:flex" role="group" aria-label="How many across">
            {[["large", 2], ["", 3], ["dense", 4]].map(([v, n]) => (
              <button key={v} type="button" aria-pressed={view === v} aria-label={v === "large" ? "Bigger photos" : v === "dense" ? "More at once" : "Standard"} onClick={() => go({ view: (v as string) || null, page: params.get("page"), start: params.get("start") })} className={`flex h-11 items-center gap-[3px] rounded-md px-2.5 ${view === v ? "text-lac" : "text-dip-deep hover:text-lac-soft"}`}>
                {Array.from({ length: n as number }, (_, i) => <span key={i} className="gable-mini block h-4 bg-current" style={{ width: `${26 / (n as number)}px` }} />)}
              </button>
            ))}
          </div>
          <select aria-label="Sort by" value={params.get("sort") ?? "featured"} onChange={(e) => go({ sort: e.target.value === "featured" ? null : e.target.value })} className="hidden h-11 shrink-0 rounded-md bg-transparent px-2 text-[0.98rem] font-medium hover:bg-dip/50 sm:block">
            {SORTS.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
          </select>
          <button type="button" onClick={() => setOpen(true)} className="btn btn-line btn-sm shrink-0"><FilterIcon width={19} /> Filter{chips.length ? ` (${chips.length})` : ""}</button>
        </div>
      </div>

      <Dialog open={open} onClose={() => setOpen(false)} title="Filter">
        <div className={`flex-1 space-y-8 overflow-y-auto px-5 pb-8 pt-2 transition-opacity sm:px-6 ${pending ? "opacity-60" : ""}`}>
          <section className="sm:hidden">
            <h3 className="mb-2.5 font-semibold">Sort by</h3>
            <select value={params.get("sort") ?? "featured"} onChange={(e) => go({ sort: e.target.value === "featured" ? null : e.target.value })} className="field" aria-label="Sort by">{SORTS.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</select>
          </section>
          {facets.sizes.length > 1 && (
            <section>
              <div className="mb-2.5 flex items-baseline justify-between"><h3 className="font-semibold">Size</h3>{mine && !sizes.includes(mine) && facets.sizes.some((s) => s.name === mine) && <button type="button" className="link min-h-8 text-[0.95rem]" onClick={() => go({ size: mine })}>Only my size, {mine}</button>}</div>
              <div className="flex flex-wrap gap-2">{facets.sizes.map((z) => <Tick key={z.name} on={sizes.includes(z.name)} count={z.count} onClick={() => go({ size: toggle(sizes, z.name) })}>{z.name}</Tick>)}</div>
            </section>
          )}
          {facets.colors.length > 1 && (
            <section>
              <h3 className="mb-2.5 font-semibold">Colour</h3>
              <div className="flex flex-wrap gap-2">{facets.colors.map((c) => <Tick key={c.name} on={colors.includes(c.name)} count={c.count} onClick={() => go({ color: toggle(colors, c.name) })}><span className="gable-mini block h-5 w-4" style={{ background: c.hex, boxShadow: "inset 0 0 0 1px rgba(51,6,15,.3)" }} />{c.name}</Tick>)}</div>
            </section>
          )}
          {bands.length > 0 && (
            <section>
              <h3 className="mb-2.5 font-semibold">Price</h3>
              <div className="flex flex-wrap gap-2">
                {bands.map(([lo, hi]) => {
                  const on = (params.get("min") ?? "") === String(lo ?? "") && (params.get("max") ?? "") === String(hi ?? "");
                  return <Tick key={`${lo}-${hi}`} on={on} onClick={() => go(on ? { min: null, max: null } : { min: lo ? String(lo) : null, max: hi ? String(hi) : null })}>{lo === null ? `Under ${money(hi! * 100)}` : hi === null ? `${money(lo * 100)} and up` : `${money(lo * 100)} to ${money(hi * 100)}`}</Tick>;
                })}
              </div>
            </section>
          )}
          <section>
            <h3 className="mb-2.5 font-semibold">For</h3>
            <div className="flex flex-wrap gap-2">{DEPARTMENTS.map((d) => <Tick key={d.id} on={params.get("for") === d.id} onClick={() => go({ for: params.get("for") === d.id ? null : d.id })}>{d.label}</Tick>)}</div>
          </section>
          <section>
            <h3 className="mb-2.5 font-semibold">Only show</h3>
            <div className="flex flex-wrap gap-2">
              <Tick on={Boolean(params.get("sale"))} count={facets.onSale} disabled={!facets.onSale && !params.get("sale")} onClick={() => go({ sale: params.get("sale") ? null : "1" })}>On sale</Tick>
              <Tick on={Boolean(params.get("stock"))} onClick={() => go({ stock: params.get("stock") ? null : "1" })}>In stock</Tick>
            </div>
          </section>
          {facets.categories.length > 1 && (
            <section>
              <h3 className="mb-2.5 font-semibold">Room</h3>
              <div className="flex flex-wrap gap-2">{facets.categories.map((c) => <Tick key={c.slug} on={category === c.slug} count={c.count} onClick={() => go({}, category === c.slug ? null : c.slug)}>{c.name}</Tick>)}</div>
            </section>
          )}
        </div>
        <div className="flex gap-2.5 border-t border-dip bg-paper px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3.5 sm:px-6">
          {chips.length > 0 && <button type="button" onClick={clearAll} className="btn btn-line">Clear</button>}
          <button type="button" onClick={() => setOpen(false)} className="btn btn-lac tnum flex-1">{total === 0 ? "Nothing matches" : `Show ${total.toLocaleString("en")} ${total === 1 ? "piece" : "pieces"}`}</button>
        </div>
      </Dialog>
    </>
  );
}

/** Loosen one filter at a time instead of dead-ending. */
export function NoMatches() {
  const { go, params } = useNav();
  const tries: [string, Patch][] = [
    ...(params.get("max") || params.get("min") ? [["Any price", { min: null, max: null }] as [string, Patch]] : []),
    ...(params.get("size") ? [["Any size", { size: null }] as [string, Patch]] : []),
    ...(params.get("color") ? [["Any colour", { color: null }] as [string, Patch]] : []),
    ...(params.get("for") ? [["For anyone", { for: null }] as [string, Patch]] : []),
    ...(params.get("sale") ? [["Full price too", { sale: null }] as [string, Patch]] : []),
  ];
  return (
    <div className="flex flex-wrap gap-2.5">
      {tries.map(([label, patch]) => <button key={label} type="button" onClick={() => go(patch)} className="btn btn-line btn-sm">{label}</button>)}
      <button type="button" onClick={() => go({ q: null, for: null, color: null, size: null, min: null, max: null, sale: null, stock: null }, null)} className="btn btn-lac btn-sm">Show everything</button>
    </div>
  );
}

/** A pause in a long list, with quicker ways through than more scrolling. */
export function RestStop({ facets, left }: { facets: Facets; left: number }) {
  const { go, params, category } = useNav();
  const { money } = useStore();
  const options: [string, () => void][] = [
    ...(!category ? facets.categories.slice(0, 4).map((c): [string, () => void] => [c.name, () => go({}, c.slug)]) : []),
    ...(!params.get("max") ? priceSteps(facets.price.min, facets.price.max).slice(0, 2).map((n): [string, () => void] => [`Under ${money(n * 100)}`, () => go({ max: String(n) })]) : []),
    ...(!params.get("color") ? facets.colors.slice().sort((a, b) => b.count - a.count).slice(0, 3).map((c): [string, () => void] => [c.name, () => go({ color: c.name })]) : []),
  ];
  if (options.length < 2) return null;
  const jump = (fn: () => void) => () => {
    fn();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  return (
    <div className="flex flex-col gap-4 rounded-md bg-dip px-5 py-6 sm:px-8 lg:flex-row lg:items-center lg:justify-between">
      <p className="wide text-xl sm:text-2xl">Still {left.toLocaleString("en")} to go. Want to narrow it down?</p>
      <div className="flex flex-wrap gap-2">{options.map(([label, fn]) => <button key={label} type="button" onClick={jump(fn)} className="min-h-11 rounded-md bg-mist px-4 font-medium transition-colors hover:bg-lac hover:text-khadi">{label}</button>)}</div>
    </div>
  );
}
