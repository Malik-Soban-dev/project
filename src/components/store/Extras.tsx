"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Gable } from "@/components/brand/Gable";
import { CloseIcon } from "@/components/brand/icons";
import { api, load, save, track } from "@/lib/client";
import type { DiscountRule } from "@/lib/pricing";
import { Dialog } from "./Dialog";
import { useStore } from "./StoreProvider";

export function PageTracker() {
  const pathname = usePathname();
  useEffect(() => track("view"), [pathname]);
  return null;
}

/** Email in, working code out. The code is applied to the bag straight away. */
export function JoinForm({ source, dark, cta = "Send me the code" }: { source: string; dark?: boolean; cta?: string }) {
  const { applyCode, s } = useStore();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState("");
  const [discount, setDiscount] = useState<DiscountRule | null>(null);

  if (state === "done") {
    return (
      <div role="status">
        {discount ? (
          <>
            <p className="text-lg">You&apos;re in. Here&apos;s your code, and it&apos;s already on your bag:</p>
            <p className={`mt-3 inline-block rounded-md border-2 border-dashed px-5 py-3 text-2xl font-bold tracking-wide ${dark ? "border-khadi/60" : "border-lac/50"}`}>{discount.code}</p>
          </>
        ) : (
          <p className="text-lg">You&apos;re on the list. We&apos;ll write when there&apos;s something worth opening.</p>
        )}
      </div>
    );
  }
  return (
    <form
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        setState("busy");
        setError("");
        try {
          const r = await api<{ discount: DiscountRule | null }>("/api/subscribe", { email, source });
          if (r.discount) await applyCode(r.discount.code).catch(() => undefined);
          save("joined", true);
          setDiscount(r.discount);
          setState("done");
        } catch (x) {
          setError((x as Error).message);
          setState("idle");
        }
      }}
    >
      <div className="flex flex-col gap-2.5 sm:flex-row">
        <label className="sr-only" htmlFor={`join-${source}`}>Email address</label>
        <input id={`join-${source}`} type="email" autoComplete="email" inputMode="email" placeholder="Your email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={Boolean(error)} className="field sm:flex-1" />
        <button className={`btn ${dark ? "btn-khadi" : "btn-lac"}`} disabled={state === "busy"}>{state === "busy" ? "One moment" : cta}</button>
      </div>
      {error && <p role="alert" className={`mt-2 ${dark ? "text-khadi" : "text-sindoor-deep"}`}>{error}</p>}
      <p className={`mt-2.5 text-[0.9rem] ${dark ? "text-dip" : "text-lac-soft"}`}>One or two emails a month from {s.storeName}. Leave whenever you like.</p>
    </form>
  );
}

/** Shown once a fortnight at most, to people who are leaving without having bought or joined. */
export function ExitOffer({ percent }: { percent: number | null }) {
  const { s, lines, priced, money, setBagOpen } = useStore();
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const blocked = /^\/(checkout|order|track|admin)/.test(pathname);
  const armed = useRef(false);

  useEffect(() => {
    if (!s.exitOffer || !percent || blocked) return;
    if (load("joined", false) || load("ordered", false) || Date.now() - load("offer", 0) < 14 * 86_400_000) return;
    const arm = setTimeout(() => (armed.current = true), 12_000);
    const show = () => {
      if (!armed.current || document.querySelector("dialog[open]")) return;
      armed.current = false;
      save("offer", Date.now());
      setOpen(true);
    };
    const leave = (e: MouseEvent) => {
      if (e.clientY <= 0 && !e.relatedTarget) show();
    };
    // Phones have no cursor to leave with, so coming back to the tab after a real break counts.
    let hiddenAt = 0;
    const back = () => {
      if (document.hidden) hiddenAt = Date.now();
      else if (hiddenAt && Date.now() - hiddenAt > 25_000 && window.matchMedia("(hover: none)").matches) show();
    };
    document.addEventListener("mouseout", leave);
    document.addEventListener("visibilitychange", back);
    return () => {
      clearTimeout(arm);
      document.removeEventListener("mouseout", leave);
      document.removeEventListener("visibilitychange", back);
    };
  }, [blocked, percent, s.exitOffer]);

  if (!percent) return null;
  return (
    <Dialog open={open} onClose={() => setOpen(false)} title={`${percent}% off your first order`} side="bottom" hideHeader>
      <div className="on-lac relative overflow-y-auto bg-lac px-6 pb-8 pt-10 text-khadi sm:px-10">
        <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="absolute right-3 top-3 grid size-11 place-items-center rounded-md hover:bg-khadi/10"><CloseIcon /></button>
        <Gable lines={[`${percent}% off`]} width={520} wall={130} roof={110} label={`${percent}% off`} className="w-full max-w-[21rem] text-dip" />
        <p className="mt-6 max-w-[36ch] text-lg">
          {lines.length ? <>Your bag is saved at {money(priced.total)}. Take {percent}% off your first order before you go.</> : <>Before you go, take {percent}% off your first order. It works on everything in the shop.</>}
        </p>
        <div className="mt-5"><JoinForm source="exit" dark /></div>
        <div className="mt-4 flex gap-5">
          {lines.length > 0 && <button type="button" className="link min-h-11 font-medium" onClick={() => { setOpen(false); setBagOpen(true); }}>Back to my bag</button>}
          <button type="button" className="link min-h-11" onClick={() => setOpen(false)}>No thanks</button>
        </div>
      </div>
    </Dialog>
  );
}

const STEPS = [1, 5, 20, 0];

/** See the shop with one piece, a handful, or everything. Goes away with the demo catalogue. */
export function ScaleBar({ current, demo, admin, all }: { current: number; demo: boolean; admin: boolean; all: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, start] = useTransition();
  if (pathname.startsWith("/checkout")) return null;

  const set = async (n: number) => {
    await api("/api/scale", { n });
    start(() => {
      if (!/^\/(shop)?$/.test(pathname)) router.push("/");
      router.refresh();
      window.scrollTo({ top: 0 });
    });
  };

  return (
    <div className="flex h-10 items-center justify-center gap-1 whitespace-nowrap bg-khadi px-2 text-[0.88rem] text-kohl">
      <span className="hidden md:inline">{demo ? "This is a demo shop. See it with" : "Only you can see this. Preview with"}</span>
      <span className="md:hidden">See it with</span>
      <span role="group" aria-label="Preview the shop with a different number of pieces" className={`mx-1 flex gap-0.5 ${pending ? "opacity-50" : ""}`}>
        {STEPS.map((n) => (
          <button key={n} type="button" onClick={() => set(n)} aria-pressed={current === n} className={`tnum min-h-8 min-w-8 rounded px-2 font-semibold ${current === n ? "bg-lac text-khadi" : "hover:bg-kohl/10"}`}>
            {n || (all > 20 ? `all ${all.toLocaleString("en")}` : "all")}
          </button>
        ))}
      </span>
      <span>pieces</span>
      <Link href="/admin" className="link ml-2 px-1 py-2 font-semibold">{admin ? "Admin" : "Set up"}</Link>
    </div>
  );
}

/** Checkout keeps its focus: no footer, no detours. */
export function ExceptCheckout({ children }: { children: React.ReactNode }) {
  return usePathname().startsWith("/checkout") ? null : <>{children}</>;
}
