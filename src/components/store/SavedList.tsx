"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Gable } from "@/components/brand/Gable";
import type { ProductCard as Card } from "@/lib/catalog";
import { api } from "@/lib/client";
import { ProductCard } from "./ProductCard";
import { RecentlySeen } from "./Rails";
import { useStore } from "./StoreProvider";

export function SavedList() {
  const { saved, ready } = useStore();
  const [items, setItems] = useState<Card[] | null>(null);
  const ids = saved.slice(0, 60).join(",");

  useEffect(() => {
    if (!ready) return;
    if (!ids) {
      setItems([]);
      return;
    }
    let live = true;
    api<{ items: Card[] }>(`/api/search?ids=${ids}`).then((r) => live && setItems(r.items)).catch(() => live && setItems([]));
    return () => {
      live = false;
    };
  }, [ids, ready]);

  return (
    <>
      <div className="mx-auto max-w-[96rem] px-5 pb-20 pt-16 sm:px-8 lg:px-10 lg:pt-24">
        <h1><Gable lines={["Saved"]} wall={150} roof={110} align="xMinYMax meet" label="Saved pieces" className="h-28 w-auto text-lac sm:h-36" /></h1>
        {items && items.length > 0 && (
          <>
            <p className="mb-10 mt-6 text-lg">{items.length} {items.length === 1 ? "piece" : "pieces"} kept on this device. Prices and stock are live.</p>
            <ul className="grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 sm:gap-x-7 lg:grid-cols-4">{items.map((p) => <li key={p.id}><ProductCard p={p} /></li>)}</ul>
          </>
        )}
        {items && items.length === 0 && (
          <div className="mt-8 max-w-lg">
            <p className="wide text-2xl">Nothing saved yet</p>
            <p className="mt-2 text-lg">Tap the heart on any piece and it&apos;ll wait for you here.</p>
            <Link href="/shop" className="btn btn-lac mt-6">Find something to save</Link>
          </div>
        )}
        {!items && <div className="mt-10 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4" aria-hidden>{[0, 1, 2, 3].map((i) => <div key={i} className="gable-card aspect-[100/128] animate-pulse bg-dip/60" />)}</div>}
      </div>
      <RecentlySeen />
    </>
  );
}
