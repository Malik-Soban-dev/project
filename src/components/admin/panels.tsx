"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Img } from "@/components/Img";
import { ThreadProgress } from "@/components/store/BagDrawer";
import { api } from "@/lib/client";
import { parseCsv, rowsToProducts, type ImportProduct } from "@/lib/csv";
import { CURRENCIES, money } from "@/lib/money";
import type { StoreSettings } from "@/lib/store-config";
import { Field, MoneyInput, Panel, StatusDot, Sure, useAdmin } from "./ui";

/* --------------------------------------------------------- pieces list */

export type PieceRow = { id: number; slug: string; title: string; image: string | null; status: string; featured: boolean; priceCents: number; costCents: number | null; category: string | null; stock: number | null; variants: number; sold: number; isDemo: boolean };

export function PieceTable({ rows, total, page, pages }: { rows: PieceRow[]; total: number; page: number; pages: number }) {
  const { run, currency, busy } = useAdmin();
  const params = useSearchParams();
  const router = useRouter();
  const [picked, setPicked] = useState<number[]>([]);
  const [percent, setPercent] = useState("");
  const [q, setQ] = useState(params.get("q") ?? "");
  const go = (patch: Record<string, string>) => {
    const n = new URLSearchParams(params.toString());
    n.delete("page");
    for (const [k, v] of Object.entries(patch)) if (v) n.set(k, v); else n.delete(k);
    router.push(`/admin/products?${n}`);
  };
  const act = async (action: string, body: object, done: string) => {
    if (await run(action, { ids: picked, ...body }, done)) setPicked([]);
  };
  const all = rows.length > 0 && rows.every((r) => picked.includes(r.id));
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2.5">
        <form className="min-w-0 flex-1 basis-60" onSubmit={(e) => { e.preventDefault(); go({ q }); }}><input type="search" className="field" aria-label="Search pieces" placeholder="Search by name" value={q} onChange={(e) => setQ(e.target.value)} /></form>
        <select className="field !w-auto" aria-label="Status" value={params.get("status") ?? ""} onChange={(e) => go({ status: e.target.value })}><option value="">All</option><option value="active">In the shop</option><option value="draft">Drafts</option><option value="low">Low or sold out</option></select>
      </div>
      {picked.length > 0 && (
        <div className="rise-in sticky top-2 z-20 mb-4 flex flex-wrap items-center gap-2 rounded-lg bg-lac px-4 py-2.5 text-khadi on-lac">
          <span className="mr-2 font-semibold">{picked.length} picked</span>
          <button type="button" disabled={busy} className="btn btn-khadi btn-sm" onClick={() => act("product.status", { status: "active" }, "In the shop")}>Put in shop</button>
          <button type="button" disabled={busy} className="btn btn-line btn-sm" onClick={() => act("product.status", { status: "draft" }, "Taken out of the shop")}>Take out</button>
          <span className="flex items-center gap-1.5"><input className="field !min-h-11 !w-24" inputMode="numeric" aria-label="Change price by percent" placeholder="+10" value={percent} onChange={(e) => setPercent(e.target.value.replace(/[^0-9.+-]/g, ""))} /><button type="button" className="btn btn-line btn-sm" disabled={busy || !Number(percent)} onClick={() => act("product.adjust", { percent: Number(percent) }, `Prices changed by ${percent}%`)}>% price</button></span>
          <Sure ask={`Delete ${picked.length}?`} onYes={() => act("product.delete", {}, "Deleted")} className="btn btn-line btn-sm">Delete</Sure>
        </div>
      )}
      <div className="overflow-x-auto rounded-lg bg-paper">
        <table className="w-full min-w-[46rem] text-left">
          <thead><tr className="border-b border-dip text-[0.95rem]">
            <th className="w-12 py-3 pl-4"><input type="checkbox" aria-label="Pick all on this page" className="size-5 accent-lac" checked={all} onChange={() => setPicked(all ? [] : rows.map((r) => r.id))} /></th>
            <th className="py-3 font-semibold">Piece</th><th className="px-3 font-semibold">Status</th><th className="px-3 font-semibold">Stock</th><th className="px-3 text-right font-semibold">Price</th><th className="px-3 text-right font-semibold">You keep</th><th className="px-4 text-right font-semibold">Sold</th>
          </tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-dip/70 last:border-0 hover:bg-dip/20">
                <td className="py-2 pl-4"><input type="checkbox" aria-label={`Pick ${r.title}`} className="size-5 accent-lac" checked={picked.includes(r.id)} onChange={() => setPicked((x) => (x.includes(r.id) ? x.filter((i) => i !== r.id) : [...x, r.id]))} /></td>
                <td className="py-2"><Link href={`/admin/products/${r.id}`} className="flex items-center gap-3"><span className="gable-card h-14 w-11 shrink-0 overflow-hidden bg-dip/60"><Img src={r.image} alt="" label={r.title} sizes="48px" className="sink size-full object-cover" /></span><span className="min-w-0"><span className="block truncate font-semibold hover:underline">{r.title}</span><span className="text-[0.9rem] text-lac-soft">{[r.category, `${r.variants} ${r.variants === 1 ? "variant" : "variants"}`, r.isDemo ? "demo" : ""].filter(Boolean).join(", ")}</span></span></Link></td>
                <td className="px-3"><StatusDot tone={r.status === "active" ? "good" : "off"}>{r.status === "active" ? "In shop" : "Draft"}</StatusDot></td>
                <td className="px-3">{r.stock === null ? "Always" : r.stock === 0 ? <span className="font-semibold text-sindoor-deep">Sold out</span> : r.stock}</td>
                <td className="px-3 text-right font-medium">{money(r.priceCents, currency)}</td>
                <td className="px-3 text-right">{r.costCents ? money(r.priceCents - r.costCents, currency) : "–"}</td>
                <td className="px-4 text-right">{r.sold}</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={7} className="px-4 py-12 text-center text-lg">Nothing here. <Link href="/admin/products/new" className="link font-semibold">Add a piece</Link> or <Link href="/admin/products/import" className="link font-semibold">import a file</Link>.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="mt-4 flex items-center justify-between"><p className="text-lac-soft">{total.toLocaleString("en")} {total === 1 ? "piece" : "pieces"}</p>{pages > 1 && <div className="flex items-center gap-2"><button type="button" className="btn btn-line btn-sm" disabled={page <= 1} onClick={() => go({ page: String(page - 1) })}>Previous</button><span>{page} of {pages}</span><button type="button" className="btn btn-line btn-sm" disabled={page >= pages} onClick={() => go({ page: String(page + 1) })}>Next</button></div>}</div>
    </>
  );
}

/* -------------------------------------------------------------- import */

export function Importer() {
  const { say, currency } = useAdmin();
  const router = useRouter();
  const [rows, setRows] = useState<string[][] | null>(null);
  const [name, setName] = useState("");
  const [tidy, setTidy] = useState(true);
  const [publish, setPublish] = useState(true);
  const [markup, setMarkup] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const [done, setDone] = useState<{ created: number; updated: number } | null>(null);
  const parsed = useMemo(() => (rows ? rowsToProducts(rows, tidy) : null), [rows, tidy]);
  const list = parsed?.products ?? [];
  const factor = Number(markup) || 0;
  const priceOf = (p: ImportProduct) => (factor && p.costCents ? Math.max(100, Math.round((p.costCents * factor) / 100) * 100) : p.priceCents);

  const read = async (f: File | undefined) => {
    if (!f) return;
    setDone(null);
    setName(f.name);
    setRows(parseCsv(await f.text()));
  };
  const start = async () => {
    setProgress(0);
    const total = { created: 0, updated: 0 };
    try {
      for (let i = 0; i < list.length; i += 40) {
        const r = await api<{ result: typeof total }>("/api/admin/import", { products: list.slice(i, i + 40), markup: factor, publish });
        total.created += r.result.created;
        total.updated += r.result.updated;
        setProgress(Math.min(1, (i + 40) / list.length));
      }
      setDone(total);
      setRows(null);
      router.refresh();
    } catch (e) {
      say(`${(e as Error).message} ${total.created + total.updated} pieces were saved before it stopped.`, true);
    }
    setProgress(null);
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
      <div className="min-w-0 space-y-6">
        {done && <Panel><p className="wide text-2xl">{done.created} added{done.updated ? `, ${done.updated} updated` : ""}</p><Link href="/admin/products" className="btn btn-lac btn-sm mt-4">See your pieces</Link></Panel>}
        <Panel title="Your file" hint="A CSV from Shopify, or from a dropshipping tool that exports in Shopify's format. A plain sheet with title, price, image, category, sizes and colours columns works too.">
          <label className="flex min-h-32 cursor-pointer flex-col items-center justify-center rounded-md border-2 border-dashed border-dip-deep px-4 text-center hover:border-lac" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void read(e.dataTransfer.files[0]); }}>
            <span className="font-semibold">{name || "Drop a CSV here, or choose one"}</span>
            <span className="text-lac-soft">{rows ? `${list.length} pieces found` : "Nothing is saved until you press import"}</span>
            <input type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => void read(e.target.files?.[0])} />
          </label>
          {parsed && parsed.problems.length > 0 && <ul className="mt-3 list-disc space-y-1 pl-5 text-sindoor-deep">{parsed.problems.slice(0, 6).map((x) => <li key={x}>{x}</li>)}{parsed.problems.length > 6 && <li>And {parsed.problems.length - 6} more.</li>}</ul>}
        </Panel>
        {list.length > 0 && (
          <Panel title="A first look">
            <ul className="divide-y divide-dip">
              {list.slice(0, 8).map((p) => <li key={p.slug} className="flex items-center gap-4 py-2.5"><span className="gable-card h-16 w-[3.2rem] shrink-0 overflow-hidden bg-dip/60"><Img src={p.images[0]?.url} alt="" label={p.title} sizes="56px" className="sink size-full object-cover" /></span><span className="min-w-0 flex-1"><span className="block truncate font-semibold">{p.title}</span><span className="text-[0.92rem] text-lac-soft">{[p.category, `${p.variants.length} variants`, `${p.images.length} photos`].filter(Boolean).join(", ")}</span></span><span className="font-semibold">{money(priceOf(p), currency)}</span></li>)}
            </ul>
            {list.length > 8 && <p className="mt-2 text-lac-soft">And {list.length - 8} more.</p>}
          </Panel>
        )}
      </div>
      <Panel title="How to bring them in" className="xl:self-start">
        <div className="space-y-4">
          <label className="flex cursor-pointer items-start gap-3"><input type="checkbox" className="mt-0.5 size-5 accent-lac" checked={tidy} onChange={(e) => setTidy(e.target.checked)} /><span><span className="block font-medium">Tidy supplier titles</span><span className="text-[0.92rem] text-lac-soft">Drops emoji, years and search filler.</span></span></label>
          <label className="flex cursor-pointer items-start gap-3"><input type="checkbox" className="mt-0.5 size-5 accent-lac" checked={publish} onChange={(e) => setPublish(e.target.checked)} /><span><span className="block font-medium">Put them straight in the shop</span><span className="text-[0.92rem] text-lac-soft">Untick to review them as drafts.</span></span></label>
          <Field label="Price at a multiple of cost" hint="Needs a cost column. Leave empty to keep the file's prices."><input className="field" inputMode="decimal" placeholder="2.5" value={markup} onChange={(e) => setMarkup(e.target.value.replace(/[^0-9.]/g, ""))} /></Field>
          <button type="button" className="btn btn-lac w-full" disabled={!list.length || progress !== null} onClick={start}>{progress !== null ? "Importing" : list.length ? `Import ${list.length} pieces` : "Choose a file first"}</button>
          {progress !== null && <ThreadProgress value={progress} label="Import progress" />}
          <p className="text-[0.92rem] text-lac-soft">Importing the same file again updates pieces instead of doubling them.</p>
        </div>
      </Panel>
    </div>
  );
}

/* --------------------------------------------------------------- order */

export function OrderActions({ order, address }: { order: { id: number; status: string; carrier: string; trackingNumber: string; trackingUrl: string; adminNote: string; phone: string; number: string; name: string; token: string }; address: string }) {
  const { run, say, busy } = useAdmin();
  const [f, setF] = useState(order);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const save = async (status: string, done: string) => {
    if (await run("order.update", { ...f, status }, done)) setF((x) => ({ ...x, status }));
  };
  const next = { placed: ["preparing", "I've ordered it from the supplier"], preparing: ["shipped", "It has shipped"], shipped: ["delivered", "It was delivered"] }[f.status] as [string, string] | undefined;
  const wa = f.phone.replace(/\D/g, "");
  return (
    <Panel title="Move it along">
      <div className="space-y-4">
        {f.status === "cancelled" ? <p>This order was cancelled and its stock went back on sale.</p> : (
          <>
            {(f.status === "preparing" || f.status === "shipped") && (
              <div className="grid gap-3">
                <Field label="Courier"><input className="field" value={f.carrier} onChange={set("carrier")} /></Field>
                <Field label="Tracking number"><input className="field" value={f.trackingNumber} onChange={set("trackingNumber")} /></Field>
                <Field label="Tracking link"><input className="field" type="url" placeholder="https://" value={f.trackingUrl} onChange={set("trackingUrl")} /></Field>
              </div>
            )}
            {next && <button type="button" className="btn btn-lac w-full" disabled={busy} onClick={() => save(next[0], "Updated. The customer's order page shows it now.")}>{next[1]}</button>}
            <Field label="Note to yourself"><textarea rows={2} className="field" value={f.adminNote} onChange={set("adminNote")} /></Field>
            <button type="button" className="btn btn-line btn-sm w-full" disabled={busy} onClick={() => save(f.status, "Saved")}>Save details</button>
          </>
        )}
        <div className="flex flex-wrap gap-2 border-t border-dip pt-4">
          <button type="button" className="btn btn-line btn-sm" onClick={async () => { try { await navigator.clipboard.writeText(address); say("Address copied for the supplier form"); } catch { say("Copying is blocked here. Select the address instead.", true); } }}>Copy address</button>
          {wa.length > 7 && <button type="button" className="btn btn-line btn-sm" onClick={() => window.open(`https://wa.me/${wa}?text=${encodeURIComponent(`Hello ${f.name.split(" ")[0]}, this is AASRA about order ${f.number}. You can follow it here: ${window.location.origin}/order/${order.token}`)}`, "_blank", "noopener")}>WhatsApp the customer</button>}
        </div>
        {!["cancelled", "delivered"].includes(f.status) && <Sure ask="Cancel and restock?" onYes={() => save("cancelled", "Cancelled and restocked")} className="link min-h-11 font-medium text-sindoor-deep">Cancel this order</Sure>}
      </div>
    </Panel>
  );
}

/* --------------------------------------------------------------- rooms */

type Room = { id: number | null; name: string; tagline: string; image: string; sort: number; count: number };
function RoomForm({ room, onDone }: { room: Room; onDone?: () => void }) {
  const { run, busy } = useAdmin();
  const [f, setF] = useState(room);
  return (
    <form className="grid items-end gap-3 sm:grid-cols-[1fr_1.4fr_1.4fr_5.5rem_auto]" onSubmit={async (e) => { e.preventDefault(); if (await run("category.save", f, "Room saved")) onDone?.(); }}>
      <Field label="Name"><input className="field" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
      <Field label="One line about it"><input className="field" value={f.tagline} onChange={(e) => setF({ ...f, tagline: e.target.value })} /></Field>
      <Field label="Photo link"><input className="field" value={f.image} placeholder="Uses its first piece" onChange={(e) => setF({ ...f, image: e.target.value })} /></Field>
      <Field label="Order"><input className="field" inputMode="numeric" value={f.sort} onChange={(e) => setF({ ...f, sort: parseInt(e.target.value, 10) || 0 })} /></Field>
      <div className="flex gap-2"><button className="btn btn-lac btn-sm" disabled={busy}>Save</button>{f.id && <Sure ask={f.count ? `Its ${f.count} pieces stay, without a room. Delete?` : "Delete?"} onYes={() => run("category.delete", { id: f.id }, "Room deleted")}>Delete</Sure>}</div>
    </form>
  );
}
export function RoomList({ rooms }: { rooms: Room[] }) {
  const [n, setN] = useState(0);
  return (
    <div className="space-y-4">
      <Panel title="Add a room"><RoomForm key={n} room={{ id: null, name: "", tagline: "", image: "", sort: (rooms.at(-1)?.sort ?? 0) + 10, count: 0 }} onDone={() => setN(n + 1)} /></Panel>
      {rooms.map((r) => <Panel key={r.id} title={`${r.name}, ${r.count} ${r.count === 1 ? "piece" : "pieces"}`}><RoomForm room={r} /></Panel>)}
    </div>
  );
}

/* ----------------------------------------------------------- discounts */

export type DiscountRow = { id: number; code: string; kind: string; value: number; minSubtotalCents: number; firstOrderOnly: boolean; usageLimit: number | null; usedCount: number; endsAt: string | null; active: boolean };
export function DiscountList({ rows }: { rows: DiscountRow[] }) {
  const { run, currency, busy } = useAdmin();
  const blank = { code: "", kind: "percent", value: "10", min: null as number | null, firstOrderOnly: false, usageLimit: "", endsAt: "" };
  const [f, setF] = useState(blank);
  const [n, setN] = useState(0);
  const describe = (d: DiscountRow) => [d.kind === "percent" ? `${d.value}% off` : d.kind === "fixed" ? `${money(d.value, currency)} off` : "Free standard delivery", d.minSubtotalCents ? `over ${money(d.minSubtotalCents, currency)}` : "", d.firstOrderOnly ? "first order only" : "", d.endsAt ? `until ${d.endsAt.slice(0, 10)}` : ""].filter(Boolean).join(", ");
  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_23rem]">
      <Panel title="Your codes">
        {rows.length ? <ul className="divide-y divide-dip">{rows.map((d) => <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><p className="text-lg font-bold">{d.code}</p><p className="text-lac-soft">{describe(d)}. Used {d.usedCount}{d.usageLimit ? ` of ${d.usageLimit}` : ""} {d.usedCount === 1 && !d.usageLimit ? "time" : "times"}.</p></div><div className="flex gap-2"><button type="button" className="btn btn-line btn-sm" disabled={busy} onClick={() => run("discount.save", { ...d, active: !d.active }, d.active ? "Code paused" : "Code is on")}>{d.active ? "Pause" : "Turn on"}</button><Sure ask="Delete?" onYes={() => run("discount.delete", { id: d.id }, "Code deleted")}>Delete</Sure></div></li>)}</ul> : <p>No codes yet. Make one to send to your list.</p>}
      </Panel>
      <Panel title="New code" className="xl:self-start">
        <form key={n} className="space-y-4" onSubmit={async (e) => { e.preventDefault(); const value = f.kind === "fixed" ? Math.round((parseFloat(f.value) || 0) * 100) : parseInt(f.value, 10) || 0; if (await run("discount.save", { ...f, value, minSubtotalCents: f.min ?? 0 }, "Code saved")) { setF(blank); setN(n + 1); } }}>
          <Field label="Code"><input className="field uppercase" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} placeholder="MONSOON15" /></Field>
          <div className="grid grid-cols-2 gap-3"><Field label="Takes off"><select className="field" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}><option value="percent">A percentage</option><option value="fixed">An amount</option><option value="shipping">Delivery cost</option></select></Field>{f.kind !== "shipping" && <Field label={f.kind === "percent" ? "Percent" : currency}><input className="field" inputMode="decimal" value={f.value} onChange={(e) => setF({ ...f, value: e.target.value })} /></Field>}</div>
          <Field label="Minimum bag"><MoneyInput value={f.min} onChange={(min) => setF({ ...f, min })} placeholder="None" /></Field>
          <div className="grid grid-cols-2 gap-3"><Field label="Uses allowed"><input className="field" inputMode="numeric" placeholder="No limit" value={f.usageLimit} onChange={(e) => setF({ ...f, usageLimit: e.target.value.replace(/\D/g, "") })} /></Field><Field label="Last day"><input type="date" className="field" value={f.endsAt} onChange={(e) => setF({ ...f, endsAt: e.target.value })} /></Field></div>
          <label className="flex min-h-11 cursor-pointer items-center gap-3"><input type="checkbox" className="size-5 accent-lac" checked={f.firstOrderOnly} onChange={(e) => setF({ ...f, firstOrderOnly: e.target.checked })} /> First order only</label>
          <button className="btn btn-lac w-full" disabled={busy}>Save code</button>
        </form>
      </Panel>
    </div>
  );
}

/* --------------------------------------------------------------- inbox */

export function ReviewItem({ r }: { r: { id: number; name: string; rating: number; title: string; body: string; status: string; product: string; isSample: boolean } }) {
  const { run, busy } = useAdmin();
  return (
    <li className="py-4">
      <p className="font-semibold">{r.rating} of 5 for {r.product}{r.title ? `: “${r.title}”` : ""}</p>
      <p className="mt-1 max-w-[70ch]">{r.body}</p>
      <div className="mt-2 flex flex-wrap items-center gap-2"><span className="mr-2 text-lac-soft">{r.name}, {r.isSample ? "sample" : "verified buyer"}</span>
        {r.status !== "published" ? <button type="button" className="btn btn-lac btn-sm" disabled={busy} onClick={() => run("review.status", { id: r.id, status: "published" }, "Review is live")}>Publish</button> : <button type="button" className="btn btn-line btn-sm" disabled={busy} onClick={() => run("review.status", { id: r.id, status: "hidden" }, "Review hidden")}>Hide</button>}
        <Sure ask="Delete?" onYes={() => run("review.delete", { id: r.id }, "Review deleted")}>Delete</Sure>
      </div>
    </li>
  );
}
export function MessageItem({ m }: { m: { id: number; name: string; email: string; body: string; status: string; productTitle: string; when: string } }) {
  const { run, busy } = useAdmin();
  return (
    <li className="py-4">
      <p className="font-semibold">{m.name}{m.productTitle ? `, about ${m.productTitle}` : ""} <span className="font-normal text-lac-soft">{m.when}</span></p>
      <p className="mt-1 max-w-[70ch] whitespace-pre-line">{m.body}</p>
      <div className="mt-2 flex flex-wrap gap-2"><a className="btn btn-lac btn-sm" href={`mailto:${m.email}?subject=${encodeURIComponent(m.productTitle ? `About ${m.productTitle}` : "Your message to AASRA")}`}>Reply by email</a><button type="button" className="btn btn-line btn-sm" disabled={busy} onClick={() => run("message.status", { id: m.id, status: m.status === "open" ? "done" : "open" }, m.status === "open" ? "Marked as answered" : "Reopened")}>{m.status === "open" ? "Mark answered" : "Reopen"}</button></div>
    </li>
  );
}
export function UnfinishedItem({ c }: { c: { token: string; email: string; phone: string; name: string; summary: string; total: string; when: string } }) {
  const { say } = useAdmin();
  const link = () => `${window.location.origin}/checkout?restore=${c.token}`;
  const text = () => `Hello${c.name ? ` ${c.name.split(" ")[0]}` : ""}, you left ${c.summary} in your AASRA bag. It's saved here whenever you're ready: ${link()}`;
  const wa = c.phone.replace(/\D/g, "");
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-4">
      <div className="min-w-0"><p className="font-semibold">{c.name || c.email} <span className="font-normal text-lac-soft">{c.when}</span></p><p>{c.summary}, {c.total}</p></div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-lac btn-sm" onClick={() => { window.location.href = `mailto:${c.email}?subject=${encodeURIComponent("Your AASRA bag is saved")}&body=${encodeURIComponent(text())}`; }}>Email it back</button>
        {wa.length > 7 && <button type="button" className="btn btn-line btn-sm" onClick={() => window.open(`https://wa.me/${wa}?text=${encodeURIComponent(text())}`, "_blank", "noopener")}>WhatsApp</button>}
        <button type="button" className="btn btn-line btn-sm" onClick={async () => { try { await navigator.clipboard.writeText(link()); say("Bag link copied"); } catch { say("Copying is blocked here.", true); } }}>Copy link</button>
      </div>
    </li>
  );
}
export function AlertItem({ a }: { a: { ids: number[]; label: string; emails: string[]; back: boolean } }) {
  const { run, busy } = useAdmin();
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3">
      <p><strong>{a.label}</strong><br /><span className="text-lac-soft">{a.emails.length} waiting{a.back ? ". It's back in stock, so tell them." : ""}</span></p>
      <div className="flex gap-2"><a className={`btn btn-sm ${a.back ? "btn-lac" : "btn-line"}`} href={`mailto:?bcc=${a.emails.join(",")}&subject=${encodeURIComponent(`${a.label} is back`)}`}>Email them</a><button type="button" className="btn btn-line btn-sm" disabled={busy} onClick={() => run("alert.done", { ids: a.ids }, "Cleared")}>Done</button></div>
    </li>
  );
}

/* ------------------------------------------------------------ settings */

export function SettingsForm({ initial, cards, emails }: { initial: StoreSettings; cards: boolean; emails: boolean }) {
  const { run, busy, say } = useAdmin();
  const [s, setS] = useState(initial);
  const [pw, setPw] = useState({ current: "", next: "" });
  const set = <K extends keyof StoreSettings>(k: K, v: StoreSettings[K]) => setS((x) => ({ ...x, [k]: v }));
  const num = (k: keyof StoreSettings, label: string, hint?: string) => <Field label={label} hint={hint}><input className="field" inputMode="numeric" value={String(s[k])} onChange={(e) => set(k, (parseInt(e.target.value.replace(/\D/g, ""), 10) || 0) as never)} /></Field>;
  const cash = (k: "freeShippingCents" | "standardShippingCents" | "expressShippingCents" | "codFeeCents", label: string, hint?: string) => <Field label={label} hint={hint}><MoneyInput value={s[k]} onChange={(v) => set(k, v ?? 0)} /></Field>;
  const check = (k: "expressEnabled" | "codEnabled" | "exitOffer", label: string) => <label className="flex min-h-11 cursor-pointer items-center gap-3"><input type="checkbox" className="size-5 accent-lac" checked={s[k]} onChange={(e) => set(k, e.target.checked)} /> <span className="font-medium">{label}</span></label>;
  const zones = useMemo(() => { try { return Intl.supportedValuesOf("timeZone"); } catch { return ["UTC"]; } }, []);
  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Shop front" hint="The three hero words are drawn as a house. Short ones look best.">
          <div className="space-y-4">
            <Field label="Hero words, one line each"><textarea rows={3} className="field" value={s.heroLines.join("\n")} onChange={(e) => set("heroLines", e.target.value.split("\n").slice(0, 4))} /></Field>
            <Field label="Text beside them"><textarea rows={2} className="field" value={s.heroText} onChange={(e) => set("heroText", e.target.value)} /></Field>
            <Field label="Hero photo" hint="Use one of a piece's photos and its price tag hangs in the hero automatically."><input className="field" value={s.heroImage} onChange={(e) => set("heroImage", e.target.value)} /></Field>
            <Field label="Announcement bar, one per line" hint="{free}, {returns}, {bundle} and {bundleQty} fill in from your real rules below."><textarea rows={3} className="field" value={s.announcements.join("\n")} onChange={(e) => set("announcements", e.target.value.split("\n"))} /></Field>
          </div>
        </Panel>
        <Panel title="Money">
          <div className="space-y-4">
            <Field label="Currency" hint="Changes the symbol. Existing prices keep their numbers, so set this before adding pieces."><select className="field" value={s.currency} onChange={(e) => set("currency", e.target.value)}>{CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.label} ({c.code})</option>)}</select></Field>
            <div className="rounded-md bg-khadi px-4 py-3 text-kohl">{cards ? "Card payments are on, through Stripe." : <>Card payments are off. Add <strong>STRIPE_SECRET_KEY</strong> to your environment variables and they switch on.</>}</div>
            {check("codEnabled", "Offer pay on delivery")}
            {s.codEnabled && cash("codFeeCents", "Pay on delivery fee")}
            <div><p className="mb-1 font-medium">Money off for taking more</p><p className="mb-2 text-[0.92rem] text-lac-soft">Shown on every piece and in the bag.</p>{[0, 1, 2].map((i) => <div key={i} className="mb-2 flex items-center gap-2"><input className="field !w-20" inputMode="numeric" aria-label="Pieces" placeholder="–" value={s.bundleTiers[i]?.qty ?? ""} onChange={(e) => { const t = [...s.bundleTiers]; t[i] = { qty: parseInt(e.target.value, 10) || 0, percent: t[i]?.percent ?? 0 }; set("bundleTiers", t.filter((x) => x && (x.qty || x.percent))); }} /><span>pieces or more,</span><input className="field !w-20" inputMode="numeric" aria-label="Percent off" placeholder="–" value={s.bundleTiers[i]?.percent ?? ""} onChange={(e) => { const t = [...s.bundleTiers]; t[i] = { qty: t[i]?.qty ?? 0, percent: parseInt(e.target.value, 10) || 0 }; set("bundleTiers", t.filter((x) => x && (x.qty || x.percent))); }} /><span>% off</span></div>)}</div>
          </div>
        </Panel>
        <Panel title="Delivery" hint="Every date in the shop is worked out from these. Set them to what your suppliers really manage.">
          <div className="grid gap-4 sm:grid-cols-2">
            {num("handlingDays", "Working days to send")}
            <Field label="Order cut-off" hint="Orders before this hour count as today."><select className="field" value={s.cutoffHour} onChange={(e) => set("cutoffHour", Number(e.target.value))}>{Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{String(h).padStart(2, "0")}:00</option>)}</select></Field>
            {num("transitMinDays", "Fastest delivery, days")}{num("transitMaxDays", "Slowest delivery, days")}
            {cash("standardShippingCents", "Standard delivery")}{cash("freeShippingCents", "Free delivery over", "0 turns it off.")}
            <div className="sm:col-span-2">{check("expressEnabled", "Offer express")}</div>
            {s.expressEnabled && <>{cash("expressShippingCents", "Express delivery")}<div className="grid grid-cols-2 gap-3">{num("expressMinDays", "From, days")}{num("expressMaxDays", "To, days")}</div></>}
            <Field label="Time zone" className="sm:col-span-2"><select className="field" value={s.timezone} onChange={(e) => set("timezone", e.target.value)}>{[...new Set([s.timezone, "UTC", ...zones])].map((z) => <option key={z}>{z}</option>)}</select></Field>
          </div>
        </Panel>
        <Panel title="Winning people over">
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">{num("returnsDays", "Days to return")}{num("lowStockAt", "Say “only a few left” at")}</div>
            <Field label="Welcome code" hint="Given to people who leave their email. Set what it takes off under Discounts."><input className="field uppercase" value={s.welcomeCode} onChange={(e) => set("welcomeCode", e.target.value.toUpperCase())} /></Field>
            {check("exitOffer", "Offer it to people who are about to leave")}
            <div className="rounded-md bg-khadi px-4 py-3 text-kohl">{emails ? "Order emails are on, and new orders are sent to your contact email." : <>Order emails are off, so customers follow orders on their order page. Add <strong>RESEND_API_KEY</strong> and <strong>EMAIL_FROM</strong> to switch them on.</>}</div>
            <Field label="Contact email"><input type="email" className="field" value={s.contactEmail} onChange={(e) => set("contactEmail", e.target.value)} placeholder="hello@yourshop.com" /></Field>
            <Field label="WhatsApp number, with country code"><input className="field" inputMode="tel" value={s.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} placeholder="+92 300 1234567" /></Field>
            <Field label="Instagram"><input className="field" value={s.instagram} onChange={(e) => set("instagram", e.target.value)} placeholder="@aasra" /></Field>
          </div>
        </Panel>
      </div>
      <div className="sticky bottom-4 z-10"><button type="button" className="btn btn-lac w-full shadow-[0_14px_30px_-12px_rgba(51,6,15,0.6)] sm:w-auto sm:px-12" disabled={busy} onClick={() => run("settings.save", s, "Saved. The shop is up to date.")}>Save settings</button></div>
      <Panel title="Your password">
        <form className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]" onSubmit={async (e) => { e.preventDefault(); if (await run("password", pw)) { setPw({ current: "", next: "" }); say("Password changed"); } }}>
          <Field label="Current"><input type="password" autoComplete="current-password" className="field" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} /></Field>
          <Field label="New, at least 8 characters"><input type="password" autoComplete="new-password" className="field" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} /></Field>
          <button className="btn btn-line" disabled={busy || !pw.current || !pw.next}>Change</button>
        </form>
      </Panel>
    </div>
  );
}

/* ----------------------------------------------------------- demo tools */

export function DemoTools({ demo, scale, own }: { demo: number; scale: number; own: number }) {
  const { run, busy } = useAdmin();
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {demo > 0 && (
        <Panel title="Ready for your own pieces?" hint={`${(demo - scale).toLocaleString("en")} demo pieces and their sample reviews are in the shop. Remove them once you've added yours.`}>
          <Sure ask="Remove every demo piece and sample review?" onYes={() => run("demo.remove", {}, "Demo cleared. The shop is all yours.")} className="btn btn-lac btn-sm">Remove the demo</Sure>
          {own === 0 && <p className="mt-3 text-[0.95rem] text-lac-soft">You haven&apos;t added a piece of your own yet, so the shop would show its opening page.</p>}
        </Panel>
      )}
      <Panel title="See it with a thousand pieces" hint="Fills the shop with test copies so you can try the filters and search at full size. They go away with one click.">
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-line btn-sm" disabled={busy} onClick={() => run("scale.add", { count: 1000 }, "1,000 test pieces added")}>{busy ? "Working" : "Add 1,000 test pieces"}</button>
          {scale > 0 && <button type="button" className="btn btn-lac btn-sm" disabled={busy} onClick={() => run("scale.remove", {}, "Test pieces removed")}>Remove all {scale.toLocaleString("en")}</button>}
        </div>
      </Panel>
    </div>
  );
}
