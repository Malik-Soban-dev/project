"use client";

import { useMemo, useState } from "react";
import { CheckIcon, StarIcon, Stars } from "@/components/brand/icons";
import { Dialog } from "@/components/store/Dialog";
import { Select } from "@/components/ui/Select";
import type { Review } from "@/lib/catalog";
import { api } from "@/lib/client";
import { FIT_LABEL } from "@/lib/store-config";
import { bySize } from "@/lib/sizes";

type R = Omit<Review, "createdAt"> & { createdAt: Date | string };

function WriteReview({ productId, title, open, onClose }: { productId: number; title: string; open: boolean; onClose: () => void }) {
  const [f, setF] = useState({ rating: 0, title: "", body: "", fit: "true", name: "", order: "", email: "" });
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState<{ message: string; field?: string } | null>(null);
  const set = (k: keyof typeof f, v: string | number) => setF((x) => ({ ...x, [k]: v }));
  return (
    <Dialog open={open} onClose={onClose} title={`Review ${title}`} side="bottom">
      <div className="overflow-y-auto px-5 pb-6 sm:px-6">
        {state === "done" ? (
          <p role="status" className="py-4 text-lg">Thank you. We read every review before it goes up, so yours will appear shortly.</p>
        ) : (
          <form
            noValidate
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              setState("busy");
              setError(null);
              try {
                await api("/api/reviews", { ...f, productId });
                setState("done");
              } catch (x) {
                setError({ message: (x as Error).message, field: (x as { field?: string }).field });
                setState("idle");
              }
            }}
          >
            <fieldset>
              <legend className="mb-1 font-medium">Your rating</legend>
              <div className="-ml-2 flex">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" aria-label={`${n} ${n === 1 ? "star" : "stars"}`} aria-pressed={f.rating === n} onClick={() => set("rating", n)} className="grid size-11 place-items-center text-lac"><StarIcon width={28} height={28} fill={n <= f.rating ? 1 : 0} /></button>
                ))}
              </div>
            </fieldset>
            <label className="block"><span className="mb-1 block font-medium">How does it fit and feel?</span><textarea rows={4} className="field" value={f.body} onChange={(e) => set("body", e.target.value)} aria-invalid={error?.field === "body"} /></label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block"><span className="mb-1 block font-medium">In a few words</span><input className="field" value={f.title} onChange={(e) => set("title", e.target.value)} /></label>
              <label className="block"><span className="mb-1 block font-medium">Sizing</span><Select label="Sizing" value={f.fit} onChange={(v) => set("fit", v)} options={Object.entries(FIT_LABEL).map(([k, v]) => ({ value: k, label: v }))} /></label>
              <label className="block"><span className="mb-1 block font-medium">Order number</span><input className="field" placeholder="A1001" value={f.order} onChange={(e) => set("order", e.target.value)} aria-invalid={error?.field === "order"} /></label>
              <label className="block"><span className="mb-1 block font-medium">Order email</span><input type="email" className="field" value={f.email} onChange={(e) => set("email", e.target.value)} aria-invalid={error?.field === "email"} /></label>
            </div>
            <p className="text-[0.92rem] text-lac-soft">Only people who bought the piece can review it. We show your first name and last initial.</p>
            {error && <p role="alert" className="text-sindoor-deep">{error.message}</p>}
            <button className="btn btn-lac w-full" disabled={state === "busy"}>Send review</button>
          </form>
        )}
      </div>
    </Dialog>
  );
}

export function Reviews({ productId, title, reviews, avg, count }: { productId: number; title: string; reviews: R[]; avg: number; count: number }) {
  const [writing, setWriting] = useState(false);
  const [stars, setStars] = useState(0);
  const [size, setSize] = useState("");
  const [shown, setShown] = useState(4);

  const sizes = useMemo(() => [...new Set(reviews.map((r) => r.size).filter(Boolean))].sort(bySize), [reviews]);
  const list = reviews.filter((r) => (!stars || r.rating === stars) && (!size || r.size === size));
  const fit = useMemo(() => {
    if (!reviews.length) return 50;
    const score = reviews.reduce((a, r) => a + (r.fit === "small" ? 0 : r.fit === "large" ? 100 : 50), 0);
    return score / reviews.length;
  }, [reviews]);
  const sample = reviews.some((r) => r.isSample);

  if (!reviews.length) {
    return (
      <div className="flex flex-col items-start gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="wide text-[clamp(1.8rem,3.6vw,3rem)]">No reviews yet</h2>
          <p className="mt-3 max-w-[52ch] text-lg">Reviews here only come from people who bought the piece. If that&apos;s you, tell the next person how it fits.</p>
        </div>
        <button type="button" className="btn btn-line" onClick={() => setWriting(true)}>Write the first one</button>
        <WriteReview productId={productId} title={title} open={writing} onClose={() => setWriting(false)} />
      </div>
    );
  }

  return (
    <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[20rem_1fr]">
      <div className="lg:sticky lg:top-28 lg:self-start">
        <h2 className="sr-only">Reviews</h2>
        <p className="tnum wide text-[4.6rem] leading-none">{avg.toFixed(1)}</p>
        <Stars value={avg} className="mt-2 text-lac [&_svg]:size-5" />
        <p className="mt-1">from {count} {count === 1 ? "review" : "reviews"}</p>
        {sample && <p className="mt-3 rounded-md bg-khadi px-3 py-2 text-[0.92rem]">These are sample reviews that came with the demo shop. They leave when the demo pieces do.</p>}

        <ul className="mt-5 space-y-0.5">
          {[5, 4, 3, 2, 1].map((n) => {
            const c = reviews.filter((r) => r.rating === n).length;
            return (
              <li key={n}>
                <button type="button" disabled={!c} aria-pressed={stars === n} onClick={() => { setStars(stars === n ? 0 : n); setShown(4); }} className={`tnum flex min-h-9 w-full items-center gap-3 rounded px-1 text-[0.95rem] disabled:opacity-50 ${stars === n ? "bg-dip/70" : "enabled:hover:bg-dip/40"}`}>
                  <span className="w-12 text-left">{n} {n === 1 ? "star" : "stars"}</span>
                  <span className="h-1.5 flex-1 bg-dip"><span className="block h-full bg-lac" style={{ width: `${(c / reviews.length) * 100}%` }} /></span>
                  <span className="w-5 text-right">{c}</span>
                </button>
              </li>
            );
          })}
        </ul>

        <div className="mt-6">
          <p className="mb-3 font-semibold">How buyers say it fits</p>
          <div className="relative h-4">
            <span className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-dip-deep/70" />
            <span className="gable-mini absolute top-1/2 h-5 w-4 -translate-x-1/2 -translate-y-1/2 bg-sindoor" style={{ left: `${8 + fit * 0.84}%` }} />
          </div>
          <div className="mt-1 flex justify-between text-[0.88rem] text-lac-soft"><span>Runs small</span><span>True</span><span>Runs large</span></div>
        </div>
        <button type="button" className="btn btn-line btn-sm mt-6" onClick={() => setWriting(true)}>Write a review</button>
      </div>

      <div>
        {sizes.length > 1 && (
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className="mr-1 text-lac-soft">Read reviews from people who bought</span>
            {sizes.map((z) => (
              <button key={z} type="button" aria-pressed={size === z} onClick={() => { setSize(size === z ? "" : z); setShown(4); }} className={`min-h-10 min-w-10 rounded-md border-[1.5px] px-3 font-semibold ${size === z ? "border-lac bg-lac text-khadi" : "border-dip-deep hover:border-lac"}`}>{z}</button>
            ))}
          </div>
        )}
        {list.length === 0 && <p className="py-8 text-lg">No reviews match that. <button type="button" className="link" onClick={() => { setStars(0); setSize(""); }}>Show them all</button></p>}
        <ul>
          {list.slice(0, shown).map((r) => (
            <li key={r.id} className="border-b border-dip py-6">
              <Stars value={r.rating} className="text-lac" />
              {r.title && <h3 className="semiwide mt-2 text-xl font-semibold">{r.title}</h3>}
              <p className="mt-1.5 max-w-[65ch] text-[1.05rem] leading-relaxed">{r.body}</p>
              <p className="mt-3 flex flex-wrap items-center gap-x-3 text-[0.94rem] text-lac-soft">
                <span className="font-medium text-lac-deep">{r.name}</span>
                {r.size && <span>Bought {r.size}</span>}
                <span>{FIT_LABEL[r.fit]}</span>
                {r.isSample ? <span className="rounded bg-khadi px-1.5 py-0.5 text-kohl">Sample</span> : r.verified && <span className="inline-flex items-center gap-1 text-moss"><CheckIcon width={16} /> Verified buyer</span>}
              </p>
            </li>
          ))}
        </ul>
        {list.length > shown && <button type="button" className="btn btn-line mt-6" onClick={() => setShown((n) => n + 8)}>Show {Math.min(8, list.length - shown)} more</button>}
      </div>
      <WriteReview productId={productId} title={title} open={writing} onClose={() => setWriting(false)} />
    </div>
  );
}
