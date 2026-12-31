"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useState, useTransition, type ReactNode } from "react";
import { LogoTag } from "@/components/brand/Logo";
import { RibbonKnot } from "@/components/brand/Ribbon";
import { api, type ApiError } from "@/lib/client";

type Admin = {
  currency: string;
  busy: boolean;
  /** Runs an admin action, reports back and refreshes the page data. Resolves to null when it fails. */
  run: <T = unknown>(action: string, body?: unknown, done?: string) => Promise<T | null>;
  say: (text: string, bad?: boolean) => void;
};
const Ctx = createContext<Admin | null>(null);
export const useAdmin = () => useContext(Ctx)!;

const NAV = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/orders", label: "Orders", badge: "orders" },
  { href: "/admin/products", label: "Pieces" },
  { href: "/admin/categories", label: "Rooms" },
  { href: "/admin/discounts", label: "Discounts" },
  { href: "/admin/inbox", label: "Inbox", badge: "inbox" },
  { href: "/admin/settings", label: "Settings" },
] as const;

export function AdminShell({ children, currency, badges }: { children: ReactNode; currency: string; badges: { orders: number; inbox: number } }) {
  const pathname = usePathname();
  const router = useRouter();
  const [note, setNote] = useState<{ text: string; bad?: boolean; id: number } | null>(null);
  const [calls, setCalls] = useState(0);
  const [pending, start] = useTransition();

  const say = useCallback((text: string, bad?: boolean) => {
    const id = Date.now();
    setNote({ text, bad, id });
    setTimeout(() => setNote((n) => (n?.id === id ? null : n)), bad ? 7000 : 3200);
  }, []);

  const run = useCallback(
    async <T,>(action: string, body: unknown = {}, done?: string): Promise<T | null> => {
      setCalls((n) => n + 1);
      try {
        const r = await api<{ result: T }>(`/api/admin/${action}`, body);
        if (done) say(done);
        start(() => router.refresh());
        return (r.result ?? true) as T;
      } catch (e) {
        say((e as ApiError).message, true);
        return null;
      } finally {
        setCalls((n) => n - 1);
      }
    },
    [router, say],
  );

  const on = (href: string) => (href === "/admin" ? pathname === href : pathname.startsWith(href));

  return (
    <Ctx.Provider value={{ currency, run, say, busy: calls > 0 || pending }}>
      <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_1fr]">
        <aside className="bg-lac-deep text-dip lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col">
          <div className="hidden px-6 pb-6 pt-0 lg:block">
            <span aria-hidden className="ribbon ml-[2.05rem] block h-7 w-[6px]" />
            <Link href="/admin" aria-label="Admin overview" className="-mt-3 block w-[4.2rem]">
              <span className="relative block">
                <LogoTag className="w-full" />
                <RibbonKnot className="pointer-events-none absolute left-1/2 top-[10%] z-10 h-auto w-[54%] -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_3px_5px_rgba(0,0,0,0.5)]" />
              </span>
            </Link>
          </div>
          <nav aria-label="Admin" className="rail-scroll gap-1 px-3 py-2 lg:flex-col lg:overflow-visible lg:py-0">
            {NAV.map((n) => {
              const count = "badge" in n ? badges[n.badge] : 0;
              return (
                <Link key={n.href} href={n.href} aria-current={on(n.href) ? "page" : undefined} className={`flex min-h-11 shrink-0 items-center justify-between gap-2 rounded-md px-3.5 font-medium transition-colors ${on(n.href) ? "bg-khadi text-kohl" : "hover:bg-lac"}`}>
                  {n.label}
                  {count > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-sindoor-deep px-1.5 text-[0.75rem] font-bold text-white">{count}</span>}
                </Link>
              );
            })}
            <Link href="/" className="flex min-h-11 shrink-0 items-center rounded-md px-3.5 font-medium hover:bg-lac lg:mt-6">View shop</Link>
            <button type="button" className="flex min-h-11 shrink-0 items-center rounded-md px-3.5 text-left font-medium hover:bg-lac" onClick={async () => { await run("logout"); router.refresh(); }}>Sign out</button>
          </nav>
        </aside>
        <main className="min-w-0 px-4 pb-24 pt-7 sm:px-8 lg:px-10 lg:pt-10">{children}</main>
      </div>
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
        {note && <p key={note.id} className={`rise-in pointer-events-auto rounded-md px-5 py-3 font-medium shadow-[0_12px_32px_-12px_rgba(51,6,15,0.7)] ${note.bad ? "bg-sindoor-deep text-white" : "bg-lac-deep text-khadi"}`}>{note.text}</p>}
      </div>
    </Ctx.Provider>
  );
}

export function Gate({ first }: { first: boolean }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <main className="grid min-h-dvh place-items-start justify-center bg-dip px-5 pb-20">
      <div className="w-full max-w-md">
        <div className="drop-in mx-auto w-28 pt-10">
          <span aria-hidden className="ribbon mx-auto -mt-10 block h-16 w-[8px]" />
          <span className="relative -mt-4 block">
            <LogoTag className="w-full drop-shadow-[0_8px_14px_rgba(51,6,15,0.28)]" />
            <RibbonKnot className="pointer-events-none absolute left-1/2 top-[10%] z-10 h-auto w-[52%] -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_4px_6px_rgba(51,6,15,0.45)]" />
          </span>
        </div>
        <h1 className="wide mt-10 text-center text-3xl">{first ? "This shop is yours. Lock the door." : "Welcome back"}</h1>
        <p className="mx-auto mt-3 max-w-[38ch] text-center text-lg">{first ? "Choose the password you'll use to run the shop. Only the first person here can set it." : "Sign in to run the shop."}</p>
        <form
          className="mt-7 space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError("");
            try {
              await api(`/api/admin/${first ? "claim" : "login"}`, { password });
              router.refresh();
            } catch (x) {
              setError((x as Error).message);
              setBusy(false);
            }
          }}
        >
          <label className="block">
            <span className="mb-1 block font-medium">{first ? "New password, at least 8 characters" : "Password"}</span>
            <input type="password" autoFocus autoComplete={first ? "new-password" : "current-password"} className="field" value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={Boolean(error)} />
          </label>
          {error && <p role="alert" className="text-sindoor-deep">{error}</p>}
          <button className="btn btn-lac w-full" disabled={busy || !password}>{busy ? "One moment" : first ? "Open my shop" : "Sign in"}</button>
        </form>
        <p className="mt-6 text-center"><Link href="/" className="link">Back to the shop</Link></p>
      </div>
    </main>
  );
}

export function Title({ children, text, action }: { children: ReactNode; text?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div>
        <h1 className="wide text-[clamp(1.6rem,3vw,2.3rem)]">{children}</h1>
        {text && <p className="mt-1.5 max-w-[65ch] text-lac-soft">{text}</p>}
      </div>
      {action && <div className="flex flex-wrap gap-2">{action}</div>}
    </div>
  );
}

export const Panel = ({ title, children, className = "", hint }: { title?: string; hint?: ReactNode; children: ReactNode; className?: string }) => (
  <section className={`rounded-lg bg-paper p-5 sm:p-6 ${className}`}>
    {title && <h2 className="semiwide text-lg font-semibold">{title}</h2>}
    {hint && <p className="mt-0.5 max-w-[62ch] text-[0.95rem] text-lac-soft">{hint}</p>}
    <div className={title ? "mt-4" : ""}>{children}</div>
  </section>
);

export function Field({ label, hint, children, className = "" }: { label: string; hint?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block font-medium">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[0.9rem] text-lac-soft">{hint}</span>}
    </label>
  );
}

/** Edits an amount in the shop's currency while the value underneath stays in hundredths. */
export function MoneyInput({ value, onChange, placeholder, id }: { value: number | null; onChange: (cents: number | null) => void; placeholder?: string; id?: string }) {
  const { currency } = useAdmin();
  const [text, setText] = useState(value === null ? "" : String(value / 100));
  return (
    <span className="relative block">
      <span aria-hidden className="absolute left-3 top-1/2 -translate-y-1/2 text-[0.85rem] font-semibold text-lac-soft">{currency}</span>
      <input
        id={id}
        inputMode="decimal"
        className="field pl-[3.4rem]"
        placeholder={placeholder}
        value={text}
        onChange={(e) => {
          const v = e.target.value.replace(/[^0-9.]/g, "");
          setText(v);
          onChange(v === "" ? null : Math.round((parseFloat(v) || 0) * 100));
        }}
      />
    </span>
  );
}

/** Asks once more, in place, before doing something that can't be undone. */
export function Sure({ children, ask, onYes, className = "btn btn-line btn-sm" }: { children: ReactNode; ask: string; onYes: () => void; className?: string }) {
  const [open, setOpen] = useState(false);
  if (!open) return <button type="button" className={className} onClick={() => setOpen(true)}>{children}</button>;
  return (
    <span className="inline-flex flex-wrap items-center gap-2 rounded-md bg-khadi py-1 pl-3 pr-1">
      <span className="text-[0.95rem]">{ask}</span>
      <button type="button" className="btn btn-sm bg-sindoor-deep text-white" onClick={() => { setOpen(false); onYes(); }}>Yes</button>
      <button type="button" className="min-h-11 px-3 font-medium" onClick={() => setOpen(false)}>No</button>
    </span>
  );
}

export const StatusDot = ({ tone, children }: { tone: "good" | "wait" | "off" | "bad"; children: ReactNode }) => (
  <span className="inline-flex items-center gap-2 whitespace-nowrap"><span className={`gable-mini h-3.5 w-3 ${{ good: "bg-moss", wait: "bg-sindoor", off: "bg-dip-deep", bad: "bg-lac" }[tone]}`} />{children}</span>
);
