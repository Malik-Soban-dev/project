"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { ProductCard } from "@/lib/catalog";
import { api, load, save, track } from "@/lib/client";
import { money as fmt } from "@/lib/money";
import type { BagLine } from "@/lib/orders";
import { priceBag, type DiscountRule, type PricedBag } from "@/lib/pricing";
import type { FitAnswers } from "@/lib/sizes";
import type { StoreMode, StoreSettings } from "@/lib/store-config";

export type StoreInfo = StoreSettings & { mode: StoreMode; total: number; cards: boolean };

type Toast = { id: number; text: string; undo?: () => void };

type Store = {
  s: StoreInfo;
  money: (cents: number) => string;
  ready: boolean;
  lines: BagLine[];
  priced: PricedBag;
  discount: DiscountRule | null;
  code: string;
  suggestions: ProductCard[];
  add: (line: BagLine, open?: boolean) => void;
  addMany: (lines: BagLine[]) => void;
  setQty: (variantId: number, qty: number) => void;
  remove: (variantId: number) => void;
  clear: () => void;
  replaceAll: (lines: { variantId: number; qty: number }[]) => Promise<void>;
  refresh: () => Promise<void>;
  applyCode: (code: string) => Promise<void>;
  removeCode: () => void;
  bagOpen: boolean;
  setBagOpen: (v: boolean) => void;
  searchOpen: boolean;
  setSearchOpen: (v: boolean) => void;
  saved: number[];
  toggleSaved: (id: number, title: string) => void;
  seen: number[];
  markSeen: (id: number) => void;
  profile: FitAnswers | null;
  setProfile: (p: FitAnswers | null) => void;
  toast: (text: string, undo?: () => void) => void;
};

const Ctx = createContext<Store | null>(null);
export const useStore = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error("useStore needs StoreProvider");
  return c;
};

type BagReply = { lines: BagLine[]; discount: DiscountRule | null; codeError?: string; suggestions: ProductCard[] };
type Saved = { lines: BagLine[]; code: string };

export function StoreProvider({ info, children }: { info: StoreInfo; children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [lines, setLines] = useState<BagLine[]>([]);
  const [discount, setDiscount] = useState<DiscountRule | null>(null);
  const [code, setCode] = useState("");
  const [suggestions, setSuggestions] = useState<ProductCard[]>([]);
  const [bagOpen, setBagOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [saved, setSaved] = useState<number[]>([]);
  const [seen, setSeen] = useState<number[]>([]);
  const [profile, setProfileState] = useState<FitAnswers | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const linesRef = useRef<BagLine[]>([]);
  const codeRef = useRef("");
  const request = useRef(0);

  const toast = useCallback((text: string, undo?: () => void) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-1), { id, text, undo }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), undo ? 6500 : 3800);
  }, []);

  const commit = useCallback((next: BagLine[], nextCode = codeRef.current) => {
    linesRef.current = next;
    codeRef.current = nextCode;
    setLines(next);
    setCode(nextCode);
    save("bag", { lines: next, code: nextCode } satisfies Saved);
  }, []);

  /** Re-check price and stock with the server. The latest request wins. */
  const sync = useCallback(async () => {
    const mine = ++request.current;
    try {
      const sent = linesRef.current;
      const r = await api<BagReply>("/api/bag", {
        lines: sent.map((l) => ({ variantId: l.variantId, qty: l.qty })),
        code: codeRef.current,
      });
      if (mine !== request.current) return;
      if (r.lines.length < sent.length) toast("A piece in your bag is no longer available, so we took it out.");
      setDiscount(r.discount);
      setSuggestions(r.suggestions);
      commit(r.lines, r.discount ? r.discount.code : "");
    } catch {
      /* offline: keep showing the last known bag. Checkout re-checks everything. */
    }
  }, [commit, toast]);

  useEffect(() => {
    const bag = load<Saved>("bag", { lines: [], code: "" });
    linesRef.current = Array.isArray(bag.lines) ? bag.lines : [];
    codeRef.current = bag.code || "";
    setLines(linesRef.current);
    setCode(codeRef.current);
    setSaved(load<number[]>("saved", []));
    setSeen(load<number[]>("seen", []));
    setProfileState(load<FitAnswers | null>("fit", null));
    setReady(true);
    void sync();
    const onStorage = (e: StorageEvent) => {
      if (e.key === "aasra.bag") {
        const other = load<Saved>("bag", { lines: [], code: "" });
        linesRef.current = other.lines;
        codeRef.current = other.code;
        setLines(other.lines);
        setCode(other.code);
      }
      if (e.key === "aasra.saved") setSaved(load<number[]>("saved", []));
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [sync]);

  // A quiet reminder in the browser tab when someone leaves with a full bag.
  const pieces = lines.reduce((a, l) => a + l.qty, 0);
  useEffect(() => {
    if (!pieces) return;
    let original = document.title;
    const onHide = () => {
      if (document.hidden) {
        original = document.title;
        document.title = `Your bag is here (${pieces})`;
      } else document.title = original;
    };
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      if (document.hidden) document.title = original;
    };
  }, [pieces]);

  const merge = useCallback((incoming: BagLine[]) => {
    const next = [...linesRef.current];
    for (const l of incoming) {
      const i = next.findIndex((x) => x.variantId === l.variantId);
      const cap = Math.min(20, l.stock ?? 20);
      if (i >= 0) next[i] = { ...next[i], qty: Math.min(cap, next[i].qty + l.qty) };
      else next.unshift({ ...l, qty: Math.min(cap, l.qty) });
    }
    return next;
  }, []);

  const add = useCallback(
    (line: BagLine, open = true) => {
      commit(merge([line]));
      track("bag_add", line.productId);
      if (open) setBagOpen(true);
      void sync();
    },
    [commit, merge, sync],
  );

  const addMany = useCallback(
    (incoming: BagLine[]) => {
      commit(merge(incoming));
      incoming.forEach((l) => track("bag_add", l.productId));
      setBagOpen(true);
      void sync();
    },
    [commit, merge, sync],
  );

  const setQty = useCallback(
    (variantId: number, qty: number) => {
      commit(linesRef.current.map((l) => (l.variantId === variantId ? { ...l, qty: Math.max(1, Math.min(20, l.stock ?? 20, qty)) } : l)));
      void sync();
    },
    [commit, sync],
  );

  const remove = useCallback(
    (variantId: number) => {
      const before = linesRef.current;
      const gone = before.find((l) => l.variantId === variantId);
      commit(before.filter((l) => l.variantId !== variantId));
      void sync();
      if (gone) {
        toast(`${gone.title} removed`, () => {
          commit(merge([gone]));
          void sync();
        });
      }
    },
    [commit, merge, sync, toast],
  );

  const clear = useCallback(() => {
    commit([], "");
    setDiscount(null);
  }, [commit]);

  const replaceAll = useCallback(
    async (wanted: { variantId: number; qty: number }[]) => {
      const r = await api<BagReply>("/api/bag", { lines: wanted, code: codeRef.current });
      setSuggestions(r.suggestions);
      commit(r.lines);
    },
    [commit],
  );

  const applyCode = useCallback(
    async (raw: string) => {
      const wanted = raw.trim().toUpperCase();
      if (!wanted) return;
      const r = await api<BagReply>("/api/bag", {
        lines: linesRef.current.map((l) => ({ variantId: l.variantId, qty: l.qty })),
        code: wanted,
      });
      if (r.codeError || !r.discount) throw new Error(r.codeError ?? "We don't recognise that code. Check the spelling.");
      setDiscount(r.discount);
      commit(r.lines, r.discount.code);
    },
    [commit],
  );

  const removeCode = useCallback(() => {
    setDiscount(null);
    commit(linesRef.current, "");
  }, [commit]);

  const toggleSaved = useCallback(
    (id: number, title: string) => {
      setSaved((prev) => {
        const on = prev.includes(id);
        const next = on ? prev.filter((x) => x !== id) : [id, ...prev].slice(0, 200);
        save("saved", next);
        return next;
      });
      toast(saved.includes(id) ? `${title} removed from saved` : `${title} saved for later`);
    },
    [saved, toast],
  );

  const markSeen = useCallback((id: number) => {
    setSeen((prev) => {
      const next = [id, ...prev.filter((x) => x !== id)].slice(0, 16);
      save("seen", next);
      return next;
    });
  }, []);

  const setProfile = useCallback((p: FitAnswers | null) => {
    setProfileState(p);
    save("fit", p);
  }, []);

  const priced = useMemo(() => priceBag(lines, info, { discount }), [lines, info, discount]);
  const money = useCallback((c: number) => fmt(c, info.currency), [info.currency]);

  const value: Store = {
    s: info,
    money,
    ready,
    lines,
    priced,
    discount,
    code,
    suggestions,
    add,
    addMany,
    setQty,
    remove,
    clear,
    replaceAll,
    refresh: sync,
    applyCode,
    removeCode,
    bagOpen,
    setBagOpen,
    searchOpen,
    setSearchOpen,
    saved,
    toggleSaved,
    seen,
    markSeen,
    profile,
    setProfile,
    toast,
  };

  return (
    <Ctx.Provider value={value}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-[90] flex flex-col items-center gap-2 px-4 lg:bottom-8">
        {toasts.map((t) => (
          <div key={t.id} className="rise-in pointer-events-auto flex items-center gap-4 rounded-md bg-lac-deep px-5 py-3 text-[0.95rem] text-khadi shadow-[0_12px_32px_-12px_rgba(51,6,15,0.7)]">
            <span>{t.text}</span>
            {t.undo && (
              <button
                type="button"
                className="link font-semibold"
                onClick={() => {
                  t.undo?.();
                  setToasts((x) => x.filter((y) => y.id !== t.id));
                }}
              >
                Undo
              </button>
            )}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
