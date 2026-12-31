"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowIcon, CloseIcon, SearchIcon } from "@/components/brand/icons";
import { Img } from "@/components/Img";
import type { CategoryWithCount, ProductCard } from "@/lib/catalog";
import { api, load, save } from "@/lib/client";
import { Dialog } from "./Dialog";
import { useStore } from "./StoreProvider";

type Reply = { items: ProductCard[]; total: number; rooms: CategoryWithCount[] };

export function SearchOverlay({ categories }: { categories: CategoryWithCount[] }) {
  const { searchOpen, setSearchOpen, money, s } = useStore();
  const [q, setQ] = useState("");
  const [data, setData] = useState<Reply | null>(null);
  const [busy, setBusy] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => setSearchOpen(false), [pathname, setSearchOpen]);

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const typing = /input|textarea|select/i.test((e.target as HTMLElement)?.tagName ?? "");
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        if (s.mode === "solo" || s.mode === "empty") return;
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [setSearchOpen, s.mode]);

  useEffect(() => {
    if (searchOpen) {
      setRecent(load<string[]>("searches", []));
      setTimeout(() => input.current?.focus(), 30);
    }
  }, [searchOpen]);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) {
      setData(null);
      setBusy(false);
      return;
    }
    setBusy(true);
    let live = true;
    const t = setTimeout(() => {
      api<Reply>(`/api/search?q=${encodeURIComponent(term)}`)
        .then((r) => live && setData(r))
        .catch(() => live && setData({ items: [], total: 0, rooms: [] }))
        .finally(() => live && setBusy(false));
    }, 180);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [q]);

  const remember = (term: string) => {
    const clean = term.trim();
    if (clean.length > 1) save("searches", [clean, ...recent.filter((r) => r !== clean)].slice(0, 5));
  };
  const go = (term: string) => {
    remember(term);
    setSearchOpen(false);
    router.push(`/shop?q=${encodeURIComponent(term.trim())}`);
  };

  return (
    <Dialog open={searchOpen} onClose={() => setSearchOpen(false)} title="Search" side="top" hideHeader>
      <div className="mx-auto w-full max-w-[72rem] overflow-y-auto px-5 pb-10 pt-6 lg:px-10 lg:pt-10">
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            if (q.trim()) go(q);
          }}
          className="flex items-center gap-3 border-b-2 border-lac pb-2"
        >
          <SearchIcon className="shrink-0" />
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Try “red coat” or “linen”"
            aria-label="Search the shop"
            enterKeyHint="search"
            autoComplete="off"
            className="semiwide min-h-12 w-full bg-transparent text-xl font-medium outline-none sm:text-3xl"
          />
          <button type="button" onClick={() => setSearchOpen(false)} aria-label="Close search" className="grid size-11 shrink-0 place-items-center rounded-md hover:bg-dip/60">
            <CloseIcon />
          </button>
        </form>

        {!data && (
          <div className="mt-7 grid gap-8 sm:grid-cols-2">
            {recent.length > 0 && (
              <div>
                <h2 className="mb-1 font-semibold">You looked for</h2>
                <ul>
                  {recent.map((r) => (
                    <li key={r}><button type="button" className="link min-h-11 text-left text-lg" onClick={() => go(r)}>{r}</button></li>
                  ))}
                </ul>
              </div>
            )}
            <div>
              <h2 className="mb-2 font-semibold">Browse a room</h2>
              <ul className="flex flex-wrap gap-2">
                {categories.slice(0, 10).map((c) => (
                  <li key={c.slug}><Link href={`/shop/${c.slug}`} className="flex min-h-11 items-center rounded-md bg-dip/60 px-4 font-medium transition-colors hover:bg-lac hover:text-khadi">{c.name}</Link></li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {data && (
          <div className={`mt-6 transition-opacity ${busy ? "opacity-60" : ""}`} aria-live="polite">
            {data.rooms.length > 0 && (
              <ul className="mb-5 flex flex-wrap gap-2">
                {data.rooms.map((c) => (
                  <li key={c.slug}><Link href={`/shop/${c.slug}`} className="flex min-h-11 items-center gap-2 rounded-md bg-lac px-4 font-medium text-khadi">All {c.name.toLowerCase()} <span className="opacity-75">{c.count}</span></Link></li>
                ))}
              </ul>
            )}
            {data.items.length > 0 ? (
              <>
                <ul className="grid gap-x-8 sm:grid-cols-2">
                  {data.items.map((p) => (
                    <li key={p.id}>
                      <Link href={`/p/${p.slug}`} onClick={() => remember(q)} className="group flex items-center gap-4 border-b border-dip py-3">
                        <span className="gable-card relative block h-[5.6rem] w-[4.4rem] shrink-0 overflow-hidden bg-dip/70">
                          <Img src={p.images[0]?.url} alt="" label={p.wordmark || p.title} sizes="80px" className="sink size-full object-cover" />
                        </span>
                        <span className="min-w-0">
                          <span className="semiwide block font-semibold group-hover:underline">{p.title}</span>
                          <span className="tnum text-lac-soft">{money(p.priceCents)}{p.category ? ` · ${p.category}` : ""}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <button type="button" onClick={() => go(q)} className="btn btn-lac mt-6">
                  See {data.total === 1 ? "the piece" : `all ${data.total} pieces`} <ArrowIcon width={18} />
                </button>
              </>
            ) : (
              !busy && (
                <div className="py-6">
                  <p className="wide text-2xl">Nothing for “{q.trim()}”</p>
                  <p className="mt-2 max-w-prose text-lac-soft">Try a colour, a fabric or a type of clothing. You can also start from a room below.</p>
                  <ul className="mt-4 flex flex-wrap gap-2">
                    {categories.slice(0, 8).map((c) => (
                      <li key={c.slug}><Link href={`/shop/${c.slug}`} className="flex min-h-11 items-center rounded-md bg-dip/60 px-4 font-medium hover:bg-lac hover:text-khadi">{c.name}</Link></li>
                    ))}
                  </ul>
                </div>
              )
            )}
          </div>
        )}
      </div>
    </Dialog>
  );
}
