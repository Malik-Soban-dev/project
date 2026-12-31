"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Gable } from "@/components/brand/Gable";
import { CashIcon, ChevronIcon, LockIcon, ReturnIcon } from "@/components/brand/icons";
import { Img } from "@/components/Img";
import { CodeField } from "@/components/store/BagDrawer";
import { useStore } from "@/components/store/StoreProvider";
import { api, load, save, track, type ApiError } from "@/lib/client";
import { dateRange, type DeliveryWindow } from "@/lib/delivery";
import { priceBag } from "@/lib/pricing";

type Contact = { email: string; name: string; phone: string; address1: string; address2: string; city: string; region: string; postcode: string; country: string };
const EMPTY: Contact = { email: "", name: "", phone: "", address1: "", address2: "", city: "", region: "", postcode: "", country: "" };

export function CheckoutForm({ countries, restored, cancelled, standard, express }: {
  countries: { code: string; name: string }[];
  restored: { email: string; name: string; token: string; lines: { variantId: number; qty: number }[] } | null;
  cancelled: string | null;
  standard: DeliveryWindow;
  express: DeliveryWindow;
}) {
  const { s, lines, discount, code, money, ready, clear, refresh, replaceAll } = useStore();
  const router = useRouter();
  const [f, setF] = useState<Contact>(EMPTY);
  const [method, setMethod] = useState<"standard" | "express">("standard");
  const [payment, setPayment] = useState<"card" | "cod">(s.cards ? "card" : "cod");
  const [gift, setGift] = useState(false);
  const [giftNote, setGiftNote] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<{ message: string; field?: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [folded, setFolded] = useState(false);
  const token = useRef("");
  const form = useRef<HTMLFormElement>(null);
  const started = useRef(false);

  useEffect(() => {
    const known = load<Contact>("contact", EMPTY);
    let country = known.country;
    if (!country) {
      const region = navigator.language.split("-")[1]?.toUpperCase();
      country = countries.find((c) => c.code === region)?.name ?? "";
    }
    setF({ ...EMPTY, ...known, country, ...(restored ? { email: restored.email, name: restored.name || known.name } : {}) });
    if (restored) token.current = restored.token;
    if (window.innerWidth < 1024) setFolded(true);
    // Runs once: later typing must not be overwritten.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!ready || started.current) return;
    started.current = true;
    track("checkout_start");
    if (restored?.lines.length) {
      replaceAll(restored.lines).then(() => setNotice("Welcome back. Here's the bag you left.")).catch(() => undefined);
    }
    if (cancelled) {
      setNotice("You weren't charged. Your bag is still here, so you can try again or pay another way.");
      void api("/api/checkout/cancel", { token: cancelled }).then(refresh).catch(() => undefined);
    }
  }, [ready, restored, cancelled, replaceAll, refresh]);

  const priced = priceBag(lines, s, { discount, method, cod: payment === "cod" });
  const set = (k: keyof Contact) => (e: { target: { value: string } }) => {
    setF((x) => ({ ...x, [k]: e.target.value }));
    if (error?.field === k) setError(null);
  };

  const keepBag = () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim()) || !lines.length) return;
    api<{ token?: string }>("/api/checkout/save", {
      email: f.email,
      name: f.name,
      phone: f.phone,
      token: token.current,
      lines: lines.map((l) => ({ variantId: l.variantId, qty: l.qty })),
    })
      .then((r) => {
        if (r.token) token.current = r.token;
      })
      .catch(() => undefined);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      save("contact", f);
      const r = await api<{ token?: string; redirect?: string }>("/api/checkout", {
        ...f,
        method,
        payment,
        code: priced.discountNote ? "" : code,
        note,
        giftNote: gift ? giftNote.trim() || "No message" : "",
        checkoutToken: token.current,
        expectedTotal: priced.total,
        lines: lines.map((l) => ({ variantId: l.variantId, qty: l.qty })),
      });
      if (r.redirect) {
        window.location.assign(r.redirect);
        return;
      }
      track("purchase");
      save("ordered", true);
      router.push(`/order/${r.token}?new=1`);
      setTimeout(clear, 1200);
    } catch (x) {
      const err = x as ApiError;
      setError({ message: err.message, field: err.field });
      setBusy(false);
      if (err.field === "bag" || err.field === "total") void refresh();
      else if (err.field) form.current?.querySelector<HTMLElement>(`[name="${err.field}"]`)?.focus();
    }
  };

  if (ready && !lines.length && !busy && !restored) {
    return (
      <div className="mx-auto max-w-[80rem] px-5 pb-32 pt-16 sm:px-8">
        <Gable lines={["Nothing", "to pack"]} width={560} wall={140} roof={130} className="w-full max-w-[24rem] text-dip-deep" />
        <h1 className="wide mt-8 text-3xl">Your bag is empty</h1>
        <p className="mt-2 text-lg">Pick something first and it&apos;ll be waiting for you here.</p>
        <Link href="/shop" className="btn btn-lac mt-6">Go to the shop</Link>
      </div>
    );
  }

  const field = (k: keyof Contact, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}, wide = true) => (
    <div className={wide ? "sm:col-span-2" : ""}>
      <label htmlFor={k} className="mb-1 block font-medium">{label}</label>
      <input id={k} name={k} value={f[k]} onChange={set(k)} aria-invalid={error?.field === k} aria-describedby={error?.field === k ? `${k}-e` : undefined} className="field" {...props} />
      {error?.field === k && <p id={`${k}-e`} role="alert" className="mt-1.5 text-[0.95rem] text-sindoor-deep">{error.message}</p>}
    </div>
  );

  const option = (on: boolean) => `flex min-h-[4.25rem] cursor-pointer items-center gap-3.5 rounded-md border-[1.5px] bg-paper px-4 py-3 transition-colors ${on ? "border-lac shadow-[inset_0_0_0_1px_var(--color-lac)]" : "border-dip-deep hover:border-lac-soft"}`;

  return (
    <div className="mx-auto grid max-w-[80rem] gap-x-16 px-5 pb-20 pt-8 sm:px-8 lg:grid-cols-[1.25fr_1fr] lg:pt-12">
      <form ref={form} onSubmit={submit} noValidate className="order-2 space-y-11 pt-10 lg:order-1 lg:pt-0">
        <h1 className="wide text-[clamp(1.9rem,3.6vw,2.9rem)]">Where should it go?</h1>
        {notice && <p role="status" className="!mt-5 rounded-md bg-khadi px-4 py-3">{notice}</p>}

        <section aria-label="Contact" className="!mt-7">
          <div className="grid gap-4 sm:grid-cols-2">
            {field("email", "Email", { type: "email", autoComplete: "email", inputMode: "email", onBlur: keepBag })}
            <p className="-mt-2 text-[0.92rem] text-lac-soft sm:col-span-2">We save your bag with this email, so we can send it back to you if you get interrupted.</p>
            {field("name", "Full name", { autoComplete: "name", onBlur: keepBag }, false)}
            {field("phone", "Phone, for the courier", { type: "tel", autoComplete: "tel", inputMode: "tel", onBlur: keepBag }, false)}
          </div>
        </section>

        <section aria-label="Address">
          <h2 className="wide mb-4 text-2xl">Address</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="country" className="mb-1 block font-medium">Country</label>
              <select id="country" name="country" autoComplete="country-name" value={f.country} onChange={set("country")} aria-invalid={error?.field === "country"} className="field">
                <option value="">Choose a country</option>
                {countries.map((c) => <option key={c.code} value={c.name}>{c.name}</option>)}
              </select>
              {error?.field === "country" && <p role="alert" className="mt-1.5 text-[0.95rem] text-sindoor-deep">{error.message}</p>}
            </div>
            {field("address1", "Street address", { autoComplete: "address-line1" })}
            {field("address2", "Flat, floor or landmark (optional)", { autoComplete: "address-line2" })}
            {field("city", "Town or city", { autoComplete: "address-level2" }, false)}
            {field("region", "State or province (optional)", { autoComplete: "address-level1" }, false)}
            {field("postcode", "Postcode (if you have one)", { autoComplete: "postal-code" }, false)}
          </div>
        </section>

        <fieldset>
          <legend className="wide mb-4 text-2xl">Delivery</legend>
          <div className="space-y-2.5">
            {(["standard", ...(s.expressEnabled ? ["express"] : [])] as ("standard" | "express")[]).map((m) => {
              const w = m === "express" ? express : standard;
              const cost = priceBag(lines, s, { discount, method: m }).shipping;
              return (
                <label key={m} className={option(method === m)}>
                  <input type="radio" name="method" value={m} checked={method === m} onChange={() => setMethod(m)} className="size-5 shrink-0 accent-lac" />
                  <span className="flex-1"><span className="block font-semibold">{m === "express" ? "Express" : "Standard"}</span><span className="tnum text-[0.96rem] text-lac-soft">Arrives {dateRange(w.from, w.to)}</span></span>
                  <span className="tnum font-semibold">{cost ? money(cost) : "Free"}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <fieldset>
          <legend className="wide mb-4 text-2xl">Payment</legend>
          <div className="space-y-2.5">
            {s.cards && (
              <label className={option(payment === "card")}>
                <input type="radio" name="payment" checked={payment === "card"} onChange={() => setPayment("card")} className="size-5 shrink-0 accent-lac" />
                <span className="flex-1"><span className="block font-semibold">Card</span><span className="text-[0.96rem] text-lac-soft">You&apos;ll finish on Stripe&apos;s secure page</span></span>
                <LockIcon />
              </label>
            )}
            {s.codEnabled && (
              <label className={option(payment === "cod")}>
                <input type="radio" name="payment" checked={payment === "cod"} onChange={() => setPayment("cod")} className="size-5 shrink-0 accent-lac" />
                <span className="flex-1"><span className="block font-semibold">Pay on delivery</span><span className="text-[0.96rem] text-lac-soft">{s.codFeeCents ? `Cash to the courier, plus ${money(s.codFeeCents)}` : "Cash to the courier when it arrives"}</span></span>
                <CashIcon />
              </label>
            )}
            {!s.cards && !s.codEnabled && <p className="rounded-md bg-khadi px-4 py-3">Payments are switched off right now. Please check back soon.</p>}
          </div>
          {error?.field === "payment" && <p role="alert" className="mt-2 text-sindoor-deep">{error.message}</p>}
        </fieldset>

        <section aria-label="Extras" className="space-y-4">
          <label className="flex min-h-11 cursor-pointer items-center gap-3">
            <input type="checkbox" checked={gift} onChange={(e) => setGift(e.target.checked)} className="size-5 accent-lac" />
            <span className="font-medium">It&apos;s a gift. Add a note and leave the prices out.</span>
          </label>
          {gift && <textarea rows={3} maxLength={300} aria-label="Gift note" placeholder="Write it the way you'd say it" className="field rise-in" value={giftNote} onChange={(e) => setGiftNote(e.target.value)} />}
          <details>
            <summary className="link flex min-h-11 list-none items-center [&::-webkit-details-marker]:hidden">Add a note for us or the courier</summary>
            <textarea rows={2} maxLength={500} aria-label="Order note" placeholder="The gate code is 4417" className="field" value={note} onChange={(e) => setNote(e.target.value)} />
          </details>
        </section>

        <div>
          {error && !["email", "name", "phone", "address1", "city", "country", "payment"].includes(error.field ?? "") && <p role="alert" className="mb-4 rounded-md border-[1.5px] border-sindoor-deep px-4 py-3 text-sindoor-deep">{error.message}</p>}
          <button className="btn btn-lac tnum min-h-[4rem] w-full text-[1.2rem]" disabled={busy || !lines.length || (!s.cards && !s.codEnabled)}>
            {busy ? "Placing your order" : payment === "card" ? `Pay ${money(priced.total)}` : `Place order, ${money(priced.total)}`}
          </button>
          <p className="mt-3 text-center text-[0.94rem] text-lac-soft">By ordering you agree to our <Link href="/terms" className="link">terms</Link> and <Link href="/privacy" className="link">privacy notes</Link>.</p>
        </div>
      </form>

      <aside aria-label="Your order" className="order-1 lg:order-2">
        <div className="on-lac bg-lac text-khadi lg:sticky lg:top-8 lg:pb-3 lg:pt-24 max-lg:rounded-md lg:[clip-path:polygon(50%_0,100%_4.6rem,100%_100%,0_100%,0_4.6rem)]">
          <span aria-hidden className="absolute left-1/2 top-9 hidden size-3.5 -translate-x-1/2 rounded-full bg-mist lg:block" />
          <details open={!folded} className="group px-5 py-3 lg:px-7 lg:py-4">
            <summary className="flex min-h-11 list-none items-center justify-between gap-4 [&::-webkit-details-marker]:hidden">
              <span className="semiwide flex items-center gap-2 text-lg font-semibold">{priced.pieces} {priced.pieces === 1 ? "piece" : "pieces"} <ChevronIcon width={19} className="transition-transform group-open:rotate-180 lg:hidden" /></span>
              <span className="tnum semiwide text-2xl font-bold">{money(priced.total)}</span>
            </summary>
            <ul className="mt-3">
              {lines.map((l) => (
                <li key={l.variantId} className="flex items-center gap-4 border-t border-dip/25 py-3.5">
                  <span className="gable-card relative h-[5.4rem] w-[4.2rem] shrink-0 overflow-hidden bg-dip"><Img src={l.image} alt="" label={l.title} sizes="72px" className="size-full object-cover" /></span>
                  <span className="min-w-0 flex-1"><span className="semiwide block font-semibold leading-snug">{l.title}</span><span className="text-[0.95rem] text-dip">{[l.color, l.size, l.qty > 1 ? `${l.qty} of them` : ""].filter(Boolean).join(", ")}</span></span>
                  <span className="tnum">{money(l.unitCents * l.qty)}</span>
                </li>
              ))}
            </ul>
            <div className="border-t border-dip/25 py-4"><CodeField id="co-code" dark /></div>
            <dl className="tnum space-y-1.5 border-t border-dip/25 pt-4">
              <div className="flex justify-between"><dt>Pieces</dt><dd>{money(priced.subtotal)}</dd></div>
              {priced.bundle > 0 && <div className="flex justify-between text-dip"><dt>{priced.tier!.percent}% off for taking {priced.pieces}</dt><dd>−{money(priced.bundle)}</dd></div>}
              {priced.discount > 0 && <div className="flex justify-between text-dip"><dt>Code {code}</dt><dd>−{money(priced.discount)}</dd></div>}
              <div className="flex justify-between"><dt>{method === "express" ? "Express delivery" : "Delivery"}</dt><dd>{priced.shipping ? money(priced.shipping) : "Free"}</dd></div>
              {priced.fee > 0 && <div className="flex justify-between"><dt>Pay on delivery fee</dt><dd>{money(priced.fee)}</dd></div>}
              <div className="flex items-baseline justify-between border-t border-dip/25 pt-3 text-lg font-semibold"><dt>Total</dt><dd className="semiwide text-2xl font-bold">{money(priced.total)}</dd></div>
              {priced.saved > 0 && <div className="flex justify-between text-dip"><dt>You&apos;re saving</dt><dd>{money(priced.saved)}</dd></div>}
            </dl>
          </details>
          <p className="hidden items-center gap-3 px-7 pb-5 pt-1 text-dip lg:flex"><ReturnIcon className="shrink-0" /> {s.returnsDays} days to send anything back.</p>
        </div>
      </aside>
    </div>
  );
}
