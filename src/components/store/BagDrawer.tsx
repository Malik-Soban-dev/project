"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Gable } from "@/components/brand/Gable";
import { MinusIcon, PlusIcon, TagIcon, TrashIcon } from "@/components/brand/icons";
import { Img } from "@/components/Img";
import type { ProductCard } from "@/lib/catalog";
import { bySize, closestSize, estimateSize } from "@/lib/sizes";
import { Select } from "@/components/ui/Select";
import { Dialog } from "./Dialog";
import { inStock, toLine } from "./ProductCard";
import { useStore } from "./StoreProvider";

/** Progress drawn as a thread being pulled through to the house at the far end. */
export function ThreadProgress({ value, label }: { value: number; label: string }) {
  const pct = Math.max(3, Math.min(100, value * 100));
  return (
    <div role="progressbar" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={label} className="relative h-6">
      <span className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-dip-deep/60" />
      <span className="absolute left-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-sindoor transition-[width] duration-700 ease-hang" style={{ width: `calc(${pct}% - 0.6rem)` }} />
      <span className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-sindoor transition-[left] duration-700 ease-hang" style={{ left: `calc(${pct}% - 0.7rem)` }} />
      <span className={`gable-mini absolute right-0 top-0 h-6 w-5 transition-colors duration-500 ${value >= 1 ? "bg-sindoor" : "bg-dip-deep"}`} />
    </div>
  );
}

export function Suggestion({ p }: { p: ProductCard }) {
  const { money, add, profile } = useStore();
  const options = p.variants.filter(inStock);
  const first = options[0]?.color ?? "";
  const sizes = options.filter((v) => v.color === first).sort((a, b) => bySize(a.size, b.size));
  const mine = profile ? closestSize(estimateSize(profile, p.fit), sizes.map((v) => v.size)) : null;
  const [size, setSize] = useState(mine ?? (sizes.length === 1 ? sizes[0].size : ""));
  const pick = sizes.find((v) => v.size === size);
  if (!sizes.length) return null;
  return (
    <li className="flex items-center gap-3 border-t border-dip py-3">
      <Link href={`/p/${p.slug}`} className="gable-card relative h-[4.8rem] w-[3.8rem] shrink-0 overflow-hidden bg-dip/70" tabIndex={-1} aria-hidden>
        <Img src={p.images[0]?.url} alt="" label={p.wordmark || p.title} sizes="64px" className="sink size-full object-cover" />
      </Link>
      <div className="min-w-0 flex-1">
        <Link href={`/p/${p.slug}`} className="semiwide line-clamp-1 font-semibold hover:underline">{p.title}</Link>
        <p className="tnum text-[0.92rem] text-lac-soft">{money(p.priceCents)}</p>
      </div>
      {sizes.length > 1 && (
        <Select label={`Size of ${p.title}`} value={size} onChange={setSize} className="relative shrink-0" triggerClassName="h-11 rounded-md border-[1.5px] border-dip-deep bg-paper px-2 text-[0.95rem] focus:border-lac" options={[{ value: "", label: "Size", disabled: true }, ...sizes.map((v) => ({ value: v.size, label: v.size }))]} />
      )}
      <button type="button" disabled={!pick} onClick={() => pick && add(toLine(p, pick))} className="btn btn-lac btn-sm shrink-0">Add</button>
    </li>
  );
}

export function CodeField({ id, dark }: { id: string; dark?: boolean }) {
  const { code, discount, applyCode, removeCode, priced, money } = useStore();
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (discount) {
    return (
      <div className={`flex items-center justify-between gap-3 rounded-md px-3 py-1.5 ${dark ? "bg-khadi text-kohl" : "bg-dip/50"}`}>
        <p className="flex items-center gap-2 text-[0.95rem]">
          <TagIcon width={18} /> <strong>{code}</strong>
          {priced.discountNote === "below-minimum" && <span className="opacity-75">works from {money(discount.minSubtotalCents)}</span>}
        </p>
        <button type="button" onClick={removeCode} className="link min-h-11 text-[0.92rem]">Remove</button>
      </div>
    );
  }
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        try {
          await applyCode(value);
          setValue("");
        } catch (x) {
          setError((x as Error).message);
        }
        setBusy(false);
      }}
    >
      <label htmlFor={id} className="sr-only">Discount code</label>
      <div className="flex gap-2">
        <input id={id} value={value} onChange={(e) => setValue(e.target.value)} placeholder="Discount code" autoCapitalize="characters" autoComplete="off" aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-e` : undefined} className="field !min-h-11 uppercase placeholder:normal-case" />
        <button className={`btn btn-sm ${dark ? "btn-khadi" : "btn-line"}`} disabled={busy || !value.trim()}>Apply</button>
      </div>
      {error && <p id={`${id}-e`} role="alert" className={`mt-1.5 text-[0.92rem] ${dark ? "text-khadi" : "text-sindoor-deep"}`}>{error}</p>}
    </form>
  );
}

export function Totals({ shippingLabel, shipping, fee }: { shippingLabel?: string; shipping?: number; fee?: number }) {
  const { priced, money, discount } = useStore();
  const ship = shipping ?? priced.shipping;
  const row = "flex justify-between gap-4";
  return (
    <dl className="tnum space-y-1.5">
      <div className={row}><dt>{priced.pieces} {priced.pieces === 1 ? "piece" : "pieces"}</dt><dd>{money(priced.subtotal)}</dd></div>
      {priced.bundle > 0 && <div className={`${row} text-moss`}><dt>{priced.tier!.percent}% off for taking {priced.pieces}</dt><dd>−{money(priced.bundle)}</dd></div>}
      {priced.discount > 0 && <div className={`${row} text-moss`}><dt>Code {discount?.code}</dt><dd>−{money(priced.discount)}</dd></div>}
      <div className={row}><dt>{shippingLabel ?? "Delivery"}</dt><dd>{ship ? money(ship) : "Free"}</dd></div>
      {Boolean(fee) && <div className={row}><dt>Pay on delivery fee</dt><dd>{money(fee!)}</dd></div>}
    </dl>
  );
}

export function BagDrawer() {
  const { bagOpen, setBagOpen, lines, priced, setQty, remove, suggestions, money, s } = useStore();
  const pathname = usePathname();
  useEffect(() => setBagOpen(false), [pathname, setBagOpen]);

  const freeGoal = s.freeShippingCents;
  const share = freeGoal ? priced.merchandise / freeGoal : 1;

  return (
    <Dialog open={bagOpen} onClose={() => setBagOpen(false)} title={priced.pieces ? `Your bag, ${priced.pieces} ${priced.pieces === 1 ? "piece" : "pieces"}` : "Your bag"}>
      {!lines.length ? (
        <div className="flex flex-1 flex-col overflow-y-auto px-6 pb-6">
          <div className="mt-4">
            <Gable lines={["Nothing", "here yet"]} width={520} wall={120} roof={120} className="w-full max-w-[19rem] text-dip-deep" />
          </div>
          <p className="mt-6 max-w-[30ch] text-lg">Your bag is empty. Whatever you add stays here, even if you close the page.</p>
          <Link href={s.mode === "house" || s.mode === "edit" ? "/shop" : "/#pieces"} onClick={() => setBagOpen(false)} className="btn btn-lac mt-6 self-start">
            {s.mode === "solo" ? "See the piece" : "Start looking"}
          </Link>
        </div>
      ) : (
        <>
          <div className="flex-1 overflow-y-auto px-5 sm:px-6">
            {freeGoal > 0 && (
              <div className="pb-4">
                <p className="mb-1.5 text-[0.98rem]" aria-live="polite">
                  {priced.toFreeShipping > 0 ? <>You&apos;re <strong className="tnum">{money(priced.toFreeShipping)}</strong> away from free delivery</> : <strong>Delivery is free on this bag</strong>}
                </p>
                <ThreadProgress value={share} label="Progress to free delivery" />
              </div>
            )}

            <ul>
              {lines.map((l) => (
                <li key={l.variantId} className="flex gap-4 border-t border-dip py-4">
                  <Link href={`/p/${l.slug}`} className="gable-card relative h-[7.4rem] w-[5.8rem] shrink-0 overflow-hidden bg-dip/70">
                    <Img src={l.image} alt={l.title} label={l.title} sizes="96px" className="sink size-full object-cover" />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex justify-between gap-3">
                      <Link href={`/p/${l.slug}`} className="semiwide font-semibold leading-snug hover:underline">{l.title}</Link>
                      <span className="tnum shrink-0 font-medium">{money(l.unitCents * l.qty)}</span>
                    </div>
                    <p className="text-[0.95rem] text-lac-soft">{[l.color, l.size].filter(Boolean).join(", ")}</p>
                    {l.stock !== null && l.stock <= s.lowStockAt && <p className="text-[0.9rem] text-sindoor-deep">{l.stock <= l.qty ? `That's all ${l.stock} we have` : `Only ${l.stock} left`}</p>}
                    <div className="mt-auto flex items-center justify-between pt-2">
                      <div className="flex items-center rounded-md border-[1.5px] border-dip-deep">
                        <button type="button" onClick={() => setQty(l.variantId, l.qty - 1)} disabled={l.qty <= 1} aria-label={`One fewer ${l.title}`} className="grid size-10 place-items-center disabled:opacity-35"><MinusIcon width={16} /></button>
                        <span className="tnum min-w-6 text-center font-medium" aria-live="polite">{l.qty}</span>
                        <button type="button" onClick={() => setQty(l.variantId, l.qty + 1)} disabled={l.stock !== null && l.qty >= l.stock} aria-label={`One more ${l.title}`} className="grid size-10 place-items-center disabled:opacity-35"><PlusIcon width={16} /></button>
                      </div>
                      <button type="button" onClick={() => remove(l.variantId)} aria-label={`Remove ${l.title}`} className="grid size-11 place-items-center rounded-md hover:bg-dip/60"><TrashIcon width={19} /></button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            {priced.nextTier && priced.nextTier.missing <= 2 && (
              <p className="flex items-center gap-3 rounded-md bg-khadi px-4 py-3 text-[0.98rem]">
                <TagIcon className="shrink-0 text-sindoor" />
                <span>Add {priced.nextTier.missing === 1 ? "one more piece" : `${priced.nextTier.missing} more pieces`} and the whole bag drops {priced.nextTier.percent}%.</span>
              </p>
            )}

            {suggestions.length > 0 && (
              <div className="pb-4 pt-6">
                <h3 className="mb-2 font-semibold">Goes with what you picked</h3>
                <ul>{suggestions.slice(0, 3).map((p) => <Suggestion key={p.id} p={p} />)}</ul>
              </div>
            )}
          </div>

          <div className="border-t border-dip bg-paper px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 sm:px-6">
            <details className="group mb-3">
              <summary className="link flex min-h-9 list-none items-center text-[0.95rem] [&::-webkit-details-marker]:hidden">Add a discount code</summary>
              <div className="pt-2"><CodeField id="bag-code" /></div>
            </details>
            <Totals />
            <div className="mt-3 flex items-baseline justify-between border-t border-dip pt-3">
              <span className="semiwide text-lg font-semibold">Total</span>
              <span className="tnum semiwide text-2xl font-bold">{money(priced.total)}</span>
            </div>
            {priced.saved > 0 && <p className="tnum text-right text-[0.95rem] text-moss">You&apos;re saving {money(priced.saved)}</p>}
            <Link href="/checkout" className="btn btn-lac mt-3 w-full text-lg">Check out</Link>
            <p className="mt-2.5 text-center text-[0.9rem] text-lac-soft">
              {s.returnsDays} days to return. {s.codEnabled ? (s.cards ? "Pay by card or on delivery." : "Pay when it arrives.") : "Secure card payment."}
            </p>
          </div>
        </>
      )}
    </Dialog>
  );
}
