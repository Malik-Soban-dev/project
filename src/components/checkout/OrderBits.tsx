"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CheckIcon, LinkIcon } from "@/components/brand/icons";
import { useStore } from "@/components/store/StoreProvider";
import { api, save, track, type ApiError } from "@/lib/client";

export function TrackForm() {
  const router = useRouter();
  const [f, setF] = useState({ number: "", email: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        try {
          const r = await api<{ token: string }>("/api/lookup", f);
          router.push(`/order/${r.token}`);
        } catch (x) {
          setError(x as ApiError);
          setBusy(false);
        }
      }}
    >
      <label className="block"><span className="mb-1 block font-medium">Order number</span><input className="field uppercase placeholder:normal-case" placeholder="A1001" value={f.number} onChange={(e) => setF({ ...f, number: e.target.value })} aria-invalid={error?.field === "number"} /></label>
      <label className="block"><span className="mb-1 block font-medium">Email you ordered with</span><input type="email" autoComplete="email" className="field" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} aria-invalid={error?.field === "email"} /></label>
      {error && <p role="alert" className="text-sindoor-deep">{error.message}</p>}
      <button className="btn btn-lac w-full" disabled={busy}>{busy ? "Looking" : "Find my order"}</button>
    </form>
  );
}

export function AskForm() {
  const [f, setF] = useState({ name: "", email: "", body: "" });
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState<ApiError | null>(null);
  if (state === "done") return <p role="status" className="rounded-md bg-khadi px-5 py-4 text-lg">Got it. We&apos;ll reply to {f.email}.</p>;
  return (
    <form
      noValidate
      className="grid gap-4 sm:grid-cols-2"
      onSubmit={async (e) => {
        e.preventDefault();
        setState("busy");
        setError(null);
        try {
          await api("/api/messages", f);
          setState("done");
        } catch (x) {
          setError(x as ApiError);
          setState("idle");
        }
      }}
    >
      <label className="block"><span className="mb-1 block font-medium">Name</span><input autoComplete="name" className="field" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} aria-invalid={error?.field === "name"} /></label>
      <label className="block"><span className="mb-1 block font-medium">Email</span><input type="email" autoComplete="email" className="field" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} aria-invalid={error?.field === "email"} /></label>
      <label className="block sm:col-span-2"><span className="mb-1 block font-medium">Message</span><textarea rows={5} className="field" placeholder="Include your order number if you have one" value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} aria-invalid={error?.field === "body"} /></label>
      {error && <p role="alert" className="text-sindoor-deep sm:col-span-2">{error.message}</p>}
      <button className="btn btn-lac sm:col-span-2 sm:justify-self-start" disabled={state === "busy"}>Send message</button>
    </form>
  );
}

/** Tidies up after a finished order: empties the bag and stops first-order offers. */
export function OrderPlaced({ paidByCard }: { paidByCard: boolean }) {
  const { clear, ready } = useStore();
  useEffect(() => {
    if (!ready) return;
    save("ordered", true);
    if (paidByCard) {
      track("purchase");
      clear();
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, [ready, paidByCard, clear]);
  return null;
}

export function CopyLink() {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="btn btn-line btn-sm"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(window.location.origin + window.location.pathname);
          setDone(true);
          setTimeout(() => setDone(false), 2000);
        } catch {
          /* clipboard blocked: the address bar still has it */
        }
      }}
    >
      {done ? <><CheckIcon width={18} /> Copied</> : <><LinkIcon width={18} /> Copy this page&apos;s link</>}
    </button>
  );
}
