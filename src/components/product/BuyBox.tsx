"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CashIcon, ChatIcon, CheckIcon, ChevronIcon, HeartIcon, LockIcon, PlusIcon, ReturnIcon, RulerIcon, ShareIcon, Stars, TruckIcon } from "@/components/brand/icons";
import { RibbonKnot } from "@/components/brand/Ribbon";
import { Select } from "@/components/ui/Select";
import { Img } from "@/components/Img";
import { Dialog } from "@/components/store/Dialog";
import { FitFinder } from "@/components/store/FitFinder";
import { PriceTag } from "@/components/store/PriceTag";
import { inStock, toLine } from "@/components/store/ProductCard";
import { useStore } from "@/components/store/StoreProvider";
import type { ProductCard } from "@/lib/catalog";
import { api } from "@/lib/client";
import { countdown, dateRange, deliveryWindow, shortDate, type DeliveryWindow } from "@/lib/delivery";
import { percentOff } from "@/lib/money";
import { bySize, closestSize, estimateSize } from "@/lib/sizes";
import { FIT_LABEL } from "@/lib/store-config";
import { useProduct } from "./ProductProvider";

/* ----------------------------------------------------------- delivery */

function useDelivery(): DeliveryWindow {
  const { p } = useProduct();
  const [w, setW] = useState<DeliveryWindow>(p.arrives);
  useEffect(() => {
    const run = () => setW(deliveryWindow(p.delivery));
    run();
    const t = setInterval(run, 30_000);
    return () => clearInterval(t);
  }, [p.delivery]);
  return w;
}

/** Three knots on one thread: ordered, sent, at the door. */
function DeliveryThread() {
  const w = useDelivery();
  const knots = [
    { at: "Today", what: "You order" },
    { at: shortDate(w.dispatch), what: "We send it" },
    { at: dateRange(w.from, w.to), what: "At your door" },
  ];
  return (
    <div className="rounded-md bg-paper px-4 pb-4 pt-3.5">
      <p className="mb-3.5 text-[0.98rem]">
        {w.cutoffInMinutes != null ? <>Order in the next <strong className="tnum">{countdown(w.cutoffInMinutes)}</strong> and it leaves us by {shortDate(w.dispatch, true)}.</> : <>Order now and it leaves us by {shortDate(w.dispatch, true)}.</>}
      </p>
      <ol className="relative grid grid-cols-3">
        <span aria-hidden className="rope-x absolute left-1.5 right-[calc(33.33%-0.4rem)] top-[6px] !h-[5px] !w-auto" />
        {knots.map((k, i) => (
          <li key={k.what} className="relative">
            <span aria-hidden className="flex h-4 items-center"><span className={i === 2 ? "gable-mini h-4 w-3.5 bg-sindoor" : "size-3 rounded-full bg-sindoor"} /></span>
            <span className="tnum mt-2 block text-[0.98rem] font-semibold leading-tight">{k.at}</span>
            <span className="text-[0.9rem] text-lac-soft">{k.what}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/* ------------------------------------------------------ back in stock */

function BackInStock({ variantId, label }: { variantId: number; label: string }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState("");
  if (state === "done") return <p role="status" className="rounded-md bg-khadi px-4 py-3">Done. We&apos;ll email you once when {label} is back.</p>;
  return (
    <form
      noValidate
      className="rounded-md bg-khadi p-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setState("busy");
        setError("");
        try {
          await api("/api/alerts", { variantId, email });
          setState("done");
        } catch (x) {
          setError((x as Error).message);
          setState("idle");
        }
      }}
    >
      <label htmlFor="bis" className="font-semibold">{label} is sold out. Want to know when it&apos;s back?</label>
      <div className="mt-2 flex gap-2">
        <input id="bis" type="email" autoComplete="email" placeholder="Your email" className="field !min-h-11" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={Boolean(error)} />
        <button className="btn btn-lac btn-sm shrink-0" disabled={state === "busy"}>Tell me</button>
      </div>
      {error && <p role="alert" className="mt-2 text-[0.92rem] text-sindoor-deep">{error}</p>}
    </form>
  );
}

/* ------------------------------------------------------------- bundle */

/** Two pieces, one tap, with the store's real multi-piece discount applied. */
function TakeBoth({ pairings }: { pairings: ProductCard[] }) {
  const { s, money, addMany, profile } = useStore();
  const { p, variant, price, line } = useProduct();
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<Record<number, string>>({});
  const [note, setNote] = useState("");
  const tier = useMemo(() => [...s.bundleTiers].sort((a, b) => a.qty - b.qty).find((t) => t.qty === 2) ?? null, [s.bundleTiers]);

  const self = pairings.length === 0;
  const other = pairings[i % Math.max(1, pairings.length)];
  const options = (self ? p.variants : (other?.variants ?? [])).filter(inStock);
  const colorA = options[0]?.color;
  const choices = (self ? options : options.filter((v) => v.color === colorA)).slice().sort((a, b) => a.color.localeCompare(b.color) || bySize(a.size, b.size));
  if (!tier || !choices.length) return null;

  const key = self ? p.id : other.id;
  const mine = !self && profile ? closestSize(estimateSize(profile, other.fit), choices.map((v) => v.size)) : null;
  const chosen = choices.find((v) => String(v.id) === pick[key]) ?? choices.find((v) => v.size === mine) ?? (choices.length === 1 ? choices[0] : null);
  const second = chosen?.priceCents ?? (self ? p.priceCents : other.priceCents);
  const sum = price + second;
  const both = sum - Math.round((sum * tier.percent) / 100);

  const go = () => {
    if (!variant || !inStock(variant)) return setNote(`Choose your size of ${p.title} above first.`);
    if (!chosen) return setNote("Choose a size for the second piece.");
    setNote("");
    addMany([line(variant), self ? line(chosen) : toLine(other, chosen)]);
  };

  return (
    <section aria-label="Take both and save" className="rounded-md border-[1.5px] border-dashed border-lac/40 p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="semiwide font-semibold">{self ? "Take two" : "Take both"}, save {tier.percent}%</h2>
        {pairings.length > 1 && <button type="button" className="link min-h-9 text-[0.92rem]" onClick={() => { setI((n) => n + 1); setNote(""); }}>Show another</button>}
      </div>
      <div className="mt-3 flex items-center gap-2.5">
        <span className="gable-card relative h-[5.6rem] w-[4.4rem] shrink-0 overflow-hidden bg-dip/70"><Img src={p.images[0]?.url} alt="" label={p.title} sizes="80px" className="sink size-full object-cover" /></span>
        <PlusIcon width={15} className="shrink-0" />
        {self ? (
          <span className="gable-card relative h-[5.6rem] w-[4.4rem] shrink-0 overflow-hidden bg-dip/70"><Img src={p.images[1]?.url ?? p.images[0]?.url} alt="" label={p.title} sizes="80px" className="sink size-full object-cover" /></span>
        ) : (
          <Link href={`/p/${other.slug}`} className="gable-card relative h-[5.6rem] w-[4.4rem] shrink-0 overflow-hidden bg-dip/70" aria-label={other.title}><Img src={other.images[0]?.url} alt="" label={other.title} sizes="80px" className="sink size-full object-cover" /></Link>
        )}
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-[0.96rem] font-medium leading-snug">{self ? "A second one, any size or colour" : other.title}</p>
          <p className="tnum text-[0.92rem] text-lac-soft">{money(second)}</p>
          {choices.length > 1 && (
            <Select label="Size of the second piece" value={chosen ? String(chosen.id) : ""} onChange={(v) => { setPick((x) => ({ ...x, [key]: v })); setNote(""); }} className="relative mt-1 block max-w-full" triggerClassName="h-10 rounded-md border-[1.5px] border-dip-deep bg-paper px-2 text-[0.95rem] focus:border-lac" options={[{ value: "", label: "Size", disabled: true }, ...choices.map((v) => ({ value: String(v.id), label: self && v.color ? `${v.color}, ${v.size}` : v.size }))]} />
          )}
        </div>
      </div>
      <button type="button" onClick={go} className="btn btn-line btn-sm tnum mt-3.5 w-full">
        Add both for {money(both)} <s className="font-normal opacity-65">{money(sum)}</s>
      </button>
      {note && <p role="alert" className="mt-2 text-[0.92rem] text-sindoor-deep">{note}</p>}
    </section>
  );
}

/* ----------------------------------------------------------- questions */

function AskDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { p } = useProduct();
  const [f, setF] = useState({ name: "", email: "", body: "" });
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState<{ message: string; field?: string } | null>(null);
  return (
    <Dialog open={open} onClose={onClose} title={`Ask about ${p.title}`} side="bottom">
      <div className="overflow-y-auto px-5 pb-6 sm:px-6">
        {state === "done" ? (
          <p role="status" className="py-4 text-lg">Got it. We&apos;ll reply to {f.email}.</p>
        ) : (
          <form
            noValidate
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              setState("busy");
              setError(null);
              try {
                await api("/api/messages", { ...f, productId: p.id, productTitle: p.title });
                setState("done");
              } catch (x) {
                setError({ message: (x as Error).message, field: (x as { field?: string }).field });
                setState("idle");
              }
            }}
          >
            <label className="block"><span className="mb-1 block font-medium">Your question</span><textarea rows={4} className="field" value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} aria-invalid={error?.field === "body"} placeholder="How long is the sleeve on a medium?" /></label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block"><span className="mb-1 block font-medium">Name</span><input className="field" autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} aria-invalid={error?.field === "name"} /></label>
              <label className="block"><span className="mb-1 block font-medium">Email</span><input type="email" className="field" autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} aria-invalid={error?.field === "email"} /></label>
            </div>
            {error && <p role="alert" className="text-sindoor-deep">{error.message}</p>}
            <button className="btn btn-lac w-full" disabled={state === "busy"}>Send question</button>
          </form>
        )}
      </div>
    </Dialog>
  );
}

const Fold = ({ title, open, children }: { title: string; open?: boolean; children: React.ReactNode }) => (
  <details className="group border-b border-dip" open={open}>
    <summary className="semiwide flex min-h-14 list-none items-center justify-between gap-4 font-semibold [&::-webkit-details-marker]:hidden">
      {title}
      <ChevronIcon className="shrink-0 transition-transform group-open:rotate-180" />
    </summary>
    <div className="max-w-[62ch] space-y-2.5 pb-5 leading-relaxed">{children}</div>
  </details>
);

/* ------------------------------------------------------------- buy box */

export function BuyBox({ pairings, heading: H = "h1" }: { pairings: ProductCard[]; heading?: "h1" | "h2" }) {
  const { s, money, saved, toggleSaved, toast, profile } = useStore();
  const { p, colors, color, setColor, sizes, size, setSize, variant, price, mine, soldOut, nudge, justAdded, add, buyNow, sizeRef, ctaRef } = useProduct();
  const [finder, setFinder] = useState(false);
  const [ask, setAsk] = useState(false);
  const w = useDelivery();

  const was = p.compareAtCents && p.compareAtCents > price ? p.compareAtCents : null;
  const off = percentOff(price, was);
  const isSaved = saved.includes(p.id);
  const oneSize = sizes.length === 1;
  const picked = variant && !inStock(variant) ? variant : null;
  const low = variant && variant.stock !== null && variant.stock > 0 && variant.stock <= s.lowStockAt ? variant.stock : null;

  const share = async () => {
    const url = window.location.origin + `/p/${p.slug}`;
    try {
      if (navigator.share) await navigator.share({ title: p.title, text: `${p.title} from AASRA`, url });
      else {
        await navigator.clipboard.writeText(url);
        toast("Link copied");
      }
    } catch {
      /* closed the share sheet */
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 pt-1">
          {p.categorySlug && <Link href={`/shop/${p.categorySlug}`} className="link inline-flex min-h-8 items-center text-[0.95rem] text-lac-soft">{p.category}</Link>}
          <H className="wide text-[clamp(1.7rem,2.9vw,2.6rem)]">{p.title}</H>
          {p.ratingCount > 0 && (
            <a href="#reviews" className="tnum mt-2.5 flex min-h-8 flex-wrap items-center gap-x-2 text-[0.95rem]">
              <Stars value={p.ratingAvg} className="text-lac" />
              <span className="link whitespace-nowrap">{p.ratingAvg.toFixed(1)}, {p.ratingCount} {p.ratingCount === 1 ? "review" : "reviews"}</span>
            </a>
          )}
          {p.sold >= 10 && <p className="mt-1 text-[0.95rem] text-lac-soft">Bought {p.sold.toLocaleString("en")} times</p>}
        </div>
        {/* The tag swings each time the price on it changes. */}
        <div key={`${price}-${was}`} className="drop-in relative -mt-6 shrink-0 pt-6 lg:-mt-10 lg:pt-10">
          <span aria-hidden className="rope absolute left-1/2 top-0 h-[2.4rem] w-[8px] -translate-x-1/2 lg:h-[3.5rem] lg:w-[10px]" />
          <span className="relative block drop-shadow-[0_7px_10px_rgba(51,6,15,0.2)]">
            <PriceTag price={money(price)} was={was ? money(was) : null} note={off ? `Save ${money(was! - price)}` : null} className="relative" />
            <RibbonKnot variant="knot" className="pointer-events-none absolute left-1/2 top-[16%] z-10 h-auto w-[72px] -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_4px_6px_rgba(51,6,15,0.45)] lg:w-[84px]" />
          </span>
        </div>
      </div>

      {p.hook && <p className="max-w-[42ch] text-[1.12rem] leading-snug">{p.hook}</p>}

      {colors.length > 0 && colors[0].name && (
        <div>
          <p className="mb-2"><span className="font-semibold">Colour</span> <span className="text-lac-soft">{color}</span></p>
          <div className="flex flex-wrap gap-2">
            {colors.map((c) => (
              <button key={c.name} type="button" onClick={() => setColor(c.name)} aria-pressed={color === c.name} aria-label={`${c.name}${c.available ? "" : ", sold out"}`} title={c.name}
                className={`relative grid h-[3.6rem] w-12 place-items-center rounded-md transition-shadow ${color === c.name ? "shadow-[inset_0_0_0_2px_var(--color-lac)]" : "hover:shadow-[inset_0_0_0_1.5px_var(--color-dip-deep)]"}`}>
                <span className={`gable-mini block h-10 w-8 ${c.available ? "" : "opacity-40"}`} style={{ background: c.hex, boxShadow: "inset 0 0 0 1.5px rgba(51,6,15,.2)" }} />
                {!c.available && <span aria-hidden className="absolute h-[1.5px] w-10 -rotate-45 bg-lac" />}
              </button>
            ))}
          </div>
        </div>
      )}

      <div ref={sizeRef}>
        <div key={nudge} className={nudge ? "nudging" : ""}>
          <div className="mb-2 flex items-center justify-between gap-3">
            <p><span className="font-semibold">Size</span> <span className="text-lac-soft">{oneSize ? sizes[0].size : size || "Choose one"}</span></p>
            {!oneSize && (
              <button type="button" onClick={() => setFinder(true)} className="link inline-flex min-h-9 items-center gap-1.5 font-medium"><RulerIcon width={19} /> {profile ? "Change my size" : "Find my size"}</button>
            )}
          </div>
          {!oneSize && (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(4.1rem,1fr))] gap-2" role="group" aria-label="Size">
              {sizes.map((v) => {
                const ok = inStock(v);
                const on = size === v.size;
                return (
                  <button key={v.id} type="button" onClick={() => setSize(v.size)} aria-pressed={on} aria-label={`${v.size}${ok ? "" : ", sold out"}${mine === v.size ? ", your size" : ""}`}
                    className={`tnum relative min-h-[3.25rem] rounded-md border-[1.5px] px-2 text-[1.05rem] font-semibold transition-colors ${
                      on ? "border-lac bg-lac text-khadi" : ok ? "border-dip-deep bg-paper hover:border-lac" : "border-dip bg-transparent text-lac-soft/70"
                    }`}>
                    {v.size}
                    {!ok && <span aria-hidden className="absolute inset-x-3 top-1/2 h-[1.5px] -rotate-[24deg] bg-current opacity-60" />}
                    {mine === v.size && <span aria-hidden className={`absolute inset-x-0 bottom-1 text-[0.66rem] font-medium leading-none ${on ? "text-dip" : "text-lac-soft"}`}>yours</span>}
                  </button>
                );
              })}
            </div>
          )}
          {nudge > 0 && !size && <p role="alert" className="mt-2 font-medium text-sindoor-deep">Choose a size and it&apos;s yours.</p>}
          {!oneSize && p.fit !== "true" && <p className="mt-2 text-[0.95rem] text-lac-soft">{FIT_LABEL[p.fit]}. {p.fitNote || (p.fit === "small" ? "Between sizes? Go up." : "Between sizes? Go down.")}</p>}
          {low && <p className="mt-2 font-medium text-sindoor-deep">{low === 1 ? `This is the last ${oneSize ? "one" : variant!.size}.` : `Only ${low} left${oneSize ? "" : ` in ${variant!.size}`}.`}</p>}
        </div>
      </div>

      {picked ? (
        <BackInStock key={picked.id} variantId={picked.id} label={oneSize ? p.title : [picked.color, picked.size].filter(Boolean).join(", ")} />
      ) : (
        <div ref={ctaRef} className="space-y-2.5">
          <div className="flex gap-2.5">
            <button type="button" onClick={add} disabled={soldOut} className="btn btn-lac tnum min-h-[3.75rem] flex-1 text-[1.12rem]">
              {soldOut ? "Sold out" : justAdded ? <><CheckIcon /> In your bag</> : `Add to bag, ${money(price)}`}
            </button>
            <button type="button" onClick={() => toggleSaved(p.id, p.title)} aria-pressed={isSaved} aria-label={isSaved ? "Remove from saved" : "Save for later"} className={`grid w-[3.75rem] shrink-0 place-items-center rounded-[0.4rem] border-[1.5px] border-lac/50 transition-colors hover:border-lac ${isSaved ? "text-sindoor" : ""}`}>
              <HeartIcon filled={isSaved} />
            </button>
          </div>
          {!soldOut && <button type="button" onClick={buyNow} className="btn btn-line w-full">Buy it now</button>}
        </div>
      )}

      <DeliveryThread />

      <ul className="grid gap-2.5 text-[1rem]">
        <li className="flex items-center gap-3"><ReturnIcon className="shrink-0" /> {s.returnsDays} days to try it on at home and send it back</li>
        {s.codEnabled && <li className="flex items-center gap-3"><CashIcon className="shrink-0" /> Pay in cash when it reaches you</li>}
        {s.freeShippingCents > 0 && <li className="flex items-center gap-3"><TruckIcon className="shrink-0" /> {price >= s.freeShippingCents ? "Delivery is free on this piece" : `Free delivery over ${money(s.freeShippingCents)}`}</li>}
        {s.cards && <li className="flex items-center gap-3"><LockIcon className="shrink-0" /> Card details go straight to Stripe, never to us</li>}
      </ul>

      <TakeBoth pairings={pairings} />

      <div className="border-t border-dip">
        {p.description && <Fold title="About this piece" open>{p.description.split("\n").filter(Boolean).map((t, i) => <p key={i}>{t}</p>)}</Fold>}
        {(p.material || p.care) && <Fold title="Fabric and care">{p.material && <p>{p.material}</p>}{p.care && <p>{p.care}</p>}</Fold>}
        <Fold title="Delivery and returns">
          <p>Arrives {dateRange(w.from, w.to)}. Standard delivery is {money(s.standardShippingCents)}{s.freeShippingCents > 0 ? `, free over ${money(s.freeShippingCents)}` : ""}.{s.expressEnabled ? ` Express takes ${s.expressMinDays} to ${s.expressMaxDays} working days and costs ${money(s.expressShippingCents)}.` : ""}</p>
          <p>Send it back within {s.returnsDays} days, unworn with the tag on, for a refund or a different size. <Link href="/help#returns" className="link">How returns work</Link></p>
        </Fold>
      </div>

      <div className="flex flex-wrap gap-x-6 gap-y-1">
        <button type="button" onClick={() => setAsk(true)} className="link inline-flex min-h-11 items-center gap-2 font-medium"><ChatIcon width={20} /> Ask about this piece</button>
        {s.whatsapp && <a href={`https://wa.me/${s.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(`Hi, a question about ${p.title}:`)}`} target="_blank" rel="noreferrer" className="link inline-flex min-h-11 items-center font-medium">Ask on WhatsApp</a>}
        <button type="button" onClick={share} className="link inline-flex min-h-11 items-center gap-2 font-medium"><ShareIcon width={20} /> Send to someone</button>
      </div>

      <FitFinder open={finder} onClose={() => setFinder(false)} runs={p.fit} department={p.department} available={sizes.map((v) => v.size)} onUse={(z) => { setSize(z); setFinder(false); toast(`${z} picked for you`); }} />
      <AskDialog open={ask} onClose={() => setAsk(false)} />
    </div>
  );
}

/* ---------------------------------------------------------- sticky bar */

/** Once the main button has scrolled away, the piece and its button follow along. */
export function StickyBuy({ early }: { early?: boolean }) {
  const { money } = useStore();
  const { p, price, size, sizes, setSize, add, soldOut, ctaRef, justAdded, color } = useProduct();
  const [show, setShow] = useState(false);

  useEffect(() => {
    let frame = 0;
    const check = () => {
      frame = 0;
      const box = ctaRef.current?.getBoundingClientRect();
      setShow(Boolean(box) && (box!.bottom < 70 || (Boolean(early) && box!.top > window.innerHeight - 30)));
    };
    const on = () => {
      frame ||= requestAnimationFrame(check);
    };
    check();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, [ctaRef, early]);

  if (soldOut) return null;
  const image = p.images.find((i) => i.color === color) ?? p.images[0];
  return (
    <div inert={!show} className={`fixed inset-x-0 bottom-0 z-30 border-t border-dip bg-paper transition-transform duration-300 ease-hang ${show ? "" : "translate-y-full"}`}>
      <div className="mx-auto flex max-w-[96rem] items-center gap-3 px-3 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] sm:px-6 lg:px-10">
        <span className="gable-card relative hidden h-14 w-11 shrink-0 overflow-hidden bg-dip/70 sm:block"><Img src={image?.url} alt="" label={p.title} sizes="48px" className="sink size-full object-cover" /></span>
        <div className="min-w-0 flex-1">
          <p className="semiwide truncate font-semibold leading-tight">{p.title}</p>
          <p className="tnum text-[0.95rem] text-lac-soft">{money(price)}</p>
        </div>
        {sizes.length > 1 && (
          <Select label="Size" value={size} onChange={setSize} className="relative w-[5.2rem] shrink-0 sm:w-auto" triggerClassName="h-12 rounded-md border-[1.5px] border-dip-deep bg-mist px-2 font-medium focus:border-lac" options={[{ value: "", label: "Size", disabled: true }, ...sizes.map((v) => ({ value: v.size, label: `${v.size}${inStock(v) ? "" : " (sold out)"}`, disabled: !inStock(v) }))]} />
        )}
        <button type="button" onClick={add} className="btn btn-lac min-h-12 shrink-0 px-5">{justAdded ? "Added" : "Add to bag"}</button>
      </div>
    </div>
  );
}

/** The last thing on the page is another chance to say yes. */
export function LastCall() {
  const { money, s } = useStore();
  const { p, price, sizes, size, setSize, add, soldOut, justAdded, color } = useProduct();
  if (soldOut) return null;
  return (
    <div>
      {sizes.length > 1 && (
        <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Size">
          {sizes.map((v) => (
            <button key={v.id} type="button" disabled={!inStock(v)} aria-pressed={size === v.size} onClick={() => setSize(v.size)} className={`tnum min-h-12 min-w-14 rounded-md border-[1.5px] px-3 font-semibold transition-colors ${size === v.size ? "border-khadi bg-khadi text-lac-deep" : "border-dip/50 text-khadi hover:border-khadi"} disabled:line-through disabled:opacity-40`}>{v.size}</button>
          ))}
        </div>
      )}
      <button type="button" onClick={() => add()} className="btn btn-khadi tnum min-h-[3.75rem] w-full text-[1.1rem] sm:w-auto sm:px-10">{justAdded ? "In your bag" : `Add to bag, ${money(price)}`}</button>
      <p className="mt-3 text-dip">{color ? `${p.title} in ${color}. ` : ""}{s.returnsDays} days to change your mind.</p>
    </div>
  );
}
