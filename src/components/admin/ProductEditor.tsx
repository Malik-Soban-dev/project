"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { Gable } from "@/components/brand/Gable";
import { ArrowIcon, CloseIcon, UploadIcon } from "@/components/brand/icons";
import { Img } from "@/components/Img";
import type { Highlight, ProductImage } from "@/db/schema";
import { guessColor } from "@/lib/colors";
import { tidyTitle } from "@/lib/csv";
import { wordmarkLines } from "@/lib/gable";
import { money } from "@/lib/money";
import { bySize, normaliseSize } from "@/lib/sizes";
import { FIT_LABEL } from "@/lib/store-config";
import { Field, MoneyInput, Panel, Sure, useAdmin } from "./ui";

export type EditorVariant = { id: number | null; color: string; hex: string; size: string; sku: string; priceCents: number | null; stock: number | null };
export type EditorProduct = {
  id: number | null;
  slug: string;
  title: string;
  wordmark: string;
  hook: string;
  description: string;
  categoryId: number | null;
  department: string;
  priceCents: number | null;
  compareAtCents: number | null;
  costCents: number | null;
  supplierName: string;
  supplierUrl: string;
  supplierSku: string;
  status: string;
  featured: boolean;
  tags: string[];
  highlights: Highlight[];
  images: ProductImage[];
  material: string;
  care: string;
  fit: string;
  fitNote: string;
  handlingDays: number | null;
  transitMinDays: number | null;
  transitMaxDays: number | null;
  variants: EditorVariant[];
};

const SIZE_SETS: [string, string[]][] = [
  ["XS to XL", ["XS", "S", "M", "L", "XL"]],
  ["S to XXL", ["S", "M", "L", "XL", "XXL"]],
  ["Waist 28 to 38", ["28", "30", "32", "34", "36", "38"]],
  ["One size", ["One size"]],
];

/** Shrinks a photo in the browser so phone pictures don't slow the shop down. */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error("Couldn't read that photo."))), "image/webp", 0.84));
}

export function ProductEditor({ initial, categories }: { initial: EditorProduct; categories: { id: number; name: string }[] }) {
  const { run, say, currency, busy } = useAdmin();
  const router = useRouter();
  const [p, setP] = useState(initial);
  const [dirty, setDirty] = useState(false);
  const [paste, setPaste] = useState("");
  const [uploading, setUploading] = useState(0);
  const [newCategory, setNewCategory] = useState("");
  const [colorText, setColorText] = useState("");
  const [sizeText, setSizeText] = useState("");
  const [bulk, setBulk] = useState("");
  const file = useRef<HTMLInputElement>(null);

  const set = <K extends keyof EditorProduct>(k: K, v: EditorProduct[K]) => {
    setP((x) => ({ ...x, [k]: v }));
    setDirty(true);
  };

  const colors = useMemo(() => [...new Map(p.variants.filter((v) => v.color).map((v) => [v.color, v.hex])).entries()], [p.variants]);
  const sizes = useMemo(() => [...new Set(p.variants.map((v) => v.size).filter(Boolean))].sort(bySize), [p.variants]);

  /** Rebuild the colour by size grid and keep whatever was already filled in. */
  const rebuild = (cs: [string, string][], zs: string[]) => {
    const old = new Map(p.variants.map((v) => [`${v.color}|${v.size}`, v]));
    const c = cs.length ? cs : ([["", ""]] as [string, string][]);
    const z = zs.length ? [...zs].sort(bySize) : ["One size"];
    set("variants", c.flatMap(([color, hex]) => z.map((size): EditorVariant => {
      const hit = old.get(`${color}|${size}`) ?? (cs.length === 1 ? old.get(`|${size}`) : undefined);
      return hit ? { ...hit, color, hex } : { id: null, color, hex, size, sku: "", priceCents: null, stock: null };
    })));
  };
  const patch = (i: number, v: Partial<EditorVariant>) => set("variants", p.variants.map((x, n) => (n === i ? { ...x, ...v } : x)));

  const addColor = () => {
    const names = colorText.split(/[,\n]/).map((x) => x.trim()).filter(Boolean);
    if (!names.length) return;
    rebuild([...colors, ...names.filter((n) => !colors.some(([c]) => c.toLowerCase() === n.toLowerCase())).map((n): [string, string] => [n, guessColor(n).hex])], sizes);
    setColorText("");
  };
  const addSizes = (list: string[]) => rebuild(colors, [...new Set([...sizes.filter((z) => z !== "One size" || list.includes("One size")), ...list.map(normaliseSize)])]);

  const addImages = (urls: string[]) => set("images", [...p.images, ...urls.filter((u) => !p.images.some((i) => i.url === u)).map((url) => ({ url }))]);
  const pasteUrls = () => {
    const urls = paste.match(/https?:\/\/[^\s"'<>,]+/g) ?? [];
    if (!urls.length) return say("Paste one or more links that start with https://", true);
    addImages(urls);
    setPaste("");
  };
  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    const list = [...files].slice(0, 12);
    setUploading(list.length);
    const done: string[] = [];
    for (const f of list) {
      try {
        const blob = await shrink(f);
        const res = await fetch("/api/admin-media", { method: "POST", headers: { "x-aasra": "1", "content-type": blob.type }, body: blob });
        const json = (await res.json()) as { url?: string; error?: string };
        if (!res.ok || !json.url) throw new Error(json.error);
        done.push(json.url);
      } catch (e) {
        say((e as Error).message || "One photo didn't upload. Try again.", true);
      }
      setUploading((n) => n - 1);
    }
    addImages(done);
    setUploading(0);
    if (file.current) file.current.value = "";
  };
  const move = (i: number, d: number) => {
    const next = [...p.images];
    const [x] = next.splice(i, 1);
    next.splice(i + d, 0, x);
    set("images", next);
  };

  const save = async (status = p.status) => {
    const r = await run<{ id: number; slug: string }>("product.save", { ...p, status, priceCents: p.priceCents ?? 0, newCategory }, status === "active" ? "Saved. It's in the shop." : "Saved as a draft.");
    if (!r) return;
    setDirty(false);
    setNewCategory("");
    if (!p.id) router.replace(`/admin/products/${r.id}`);
    else setP((x) => ({ ...x, status, slug: r.slug }));
  };

  const keep = p.priceCents !== null && p.costCents !== null ? p.priceCents - p.costCents : null;
  const margin = keep !== null && p.priceCents ? Math.round((keep / p.priceCents) * 100) : null;
  const lettering = wordmarkLines(p.wordmark || p.title || "Your piece");

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_21rem]">
      <div className="min-w-0 space-y-6">
        <Panel title="The piece">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" className="sm:col-span-2" hint={p.title.length > 48 ? <button type="button" className="link" onClick={() => set("title", tidyTitle(p.title))}>That reads like a supplier title. Tidy it up</button> : undefined}>
              <input className="field text-lg font-semibold" value={p.title} onChange={(e) => set("title", e.target.value)} placeholder="Linen Overshirt" />
            </Field>
            <Field label="One line that sells it" className="sm:col-span-2" hint="Shown under the name. Say what it does for the person wearing it.">
              <input className="field" value={p.hook} maxLength={200} onChange={(e) => set("hook", e.target.value)} placeholder="Cool in the sun, smart enough for dinner." />
            </Field>
            <Field label="Description" className="sm:col-span-2"><textarea rows={5} className="field" value={p.description} onChange={(e) => set("description", e.target.value)} /></Field>
          </div>
        </Panel>

        <Panel title="Photos and videos" hint="One good photo is enough. The shop builds the rest of the gallery from it. White backgrounds blend into the page on their own, and .mp4 links play in the gallery.">
          {p.images.length > 0 && (
            <ul className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {p.images.map((img, i) => (
                <li key={img.url} className="relative">
                  <div className="relative aspect-[4/5] overflow-hidden rounded-md bg-dip/60"><Img src={img.url} alt="" label="Photo not loading" sizes="200px" className="sink size-full object-cover" /></div>
                  {i === 0 && <span className="absolute left-1.5 top-1.5 rounded bg-khadi px-1.5 py-0.5 text-[0.78rem] font-semibold text-kohl">Main</span>}
                  <button type="button" aria-label="Remove photo" onClick={() => set("images", p.images.filter((_, n) => n !== i))} className="absolute right-1.5 top-1.5 grid size-9 place-items-center rounded bg-khadi text-kohl"><CloseIcon width={15} /></button>
                  <div className="mt-1.5 flex items-center gap-1">
                    <button type="button" aria-label="Move earlier" disabled={i === 0} onClick={() => move(i, -1)} className="grid size-9 place-items-center rounded hover:bg-dip/60 disabled:opacity-30"><ArrowIcon width={16} className="rotate-180" /></button>
                    <button type="button" aria-label="Move later" disabled={i === p.images.length - 1} onClick={() => move(i, 1)} className="grid size-9 place-items-center rounded hover:bg-dip/60 disabled:opacity-30"><ArrowIcon width={16} /></button>
                    {colors.length > 1 && (
                      <select aria-label="Colour shown in this photo" className="h-9 min-w-0 flex-1 rounded border border-dip-deep bg-paper px-1 text-[0.85rem]" value={img.color ?? ""} onChange={(e) => set("images", p.images.map((x, n) => (n === i ? { ...x, color: e.target.value || undefined } : x)))}>
                        <option value="">Any colour</option>
                        {colors.map(([c]) => <option key={c} value={c}>{c}</option>)}
                      </select>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
            <textarea rows={2} className="field" aria-label="Photo links" placeholder="Paste photo or video links from your supplier, one or many" value={paste} onChange={(e) => setPaste(e.target.value)} />
            <div className="flex gap-2 sm:flex-col">
              <button type="button" className="btn btn-line btn-sm" onClick={pasteUrls} disabled={!paste.trim()}>Add links</button>
              <button type="button" className="btn btn-line btn-sm" onClick={() => file.current?.click()} disabled={uploading > 0}><UploadIcon width={18} /> {uploading ? `${uploading} left` : "Upload"}</button>
            </div>
          </div>
          <input ref={file} type="file" accept="image/*" multiple hidden onChange={(e) => upload(e.target.files)} />
        </Panel>

        <Panel title="Price">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Price"><MoneyInput value={p.priceCents} onChange={(v) => set("priceCents", v)} /></Field>
            <Field label="Old price" hint="Only if it was really sold at this price."><MoneyInput value={p.compareAtCents} onChange={(v) => set("compareAtCents", v)} placeholder="None" /></Field>
            <Field label="What it costs you" hint="Item plus supplier shipping. Never shown."><MoneyInput value={p.costCents} onChange={(v) => set("costCents", v)} /></Field>
          </div>
          {keep !== null && margin !== null && (
            <p className={`mt-4 rounded-md px-4 py-3 ${keep <= 0 ? "bg-sindoor-deep text-white" : "bg-khadi text-kohl"}`}>
              {keep <= 0 ? "You lose money on every sale at this price." : <>You keep <strong>{money(keep, currency)}</strong> per piece, {margin}% of the price, before ads and payment fees.{margin < 45 ? " Most dropship shops need 55% or more once ads are paid for." : ""}</>}
            </p>
          )}
        </Panel>

        <Panel title="Colours and sizes" hint="Leave stock empty if your supplier always has it. Fill it in and the shop shows real low-stock notes and stops selling at zero.">
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <p className="mb-1.5 font-medium">Colours</p>
              <div className="mb-2 flex flex-wrap gap-2">
                {colors.map(([c, hex]) => (
                  <span key={c} className="flex items-center gap-1 rounded-md bg-dip/50 pl-1.5">
                    <input type="color" aria-label={`Swatch for ${c}`} value={/^#[0-9a-f]{6}$/i.test(hex) ? hex : "#bbbbbb"} onChange={(e) => set("variants", p.variants.map((v) => (v.color === c ? { ...v, hex: e.target.value } : v)))} className="size-7 cursor-pointer rounded border-0 bg-transparent p-0" />
                    <span className="px-1 font-medium">{c}</span>
                    <button type="button" aria-label={`Remove ${c}`} className="grid size-10 place-items-center" onClick={() => rebuild(colors.filter(([x]) => x !== c), sizes)}><CloseIcon width={13} /></button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2"><input className="field !min-h-11" aria-label="Add colours" placeholder="Navy, Sand, Black" value={colorText} onChange={(e) => setColorText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addColor(); } }} /><button type="button" className="btn btn-line btn-sm" onClick={addColor}>Add</button></div>
            </div>
            <div>
              <p className="mb-1.5 font-medium">Sizes</p>
              <div className="mb-2 flex flex-wrap gap-2">
                {sizes.map((z) => <span key={z} className="flex items-center rounded-md bg-dip/50 pl-3 font-medium">{z}<button type="button" aria-label={`Remove ${z}`} className="grid size-10 place-items-center" onClick={() => rebuild(colors, sizes.filter((x) => x !== z))}><CloseIcon width={13} /></button></span>)}
              </div>
              <div className="flex gap-2"><input className="field !min-h-11" aria-label="Add sizes" placeholder="S, M, L" value={sizeText} onChange={(e) => setSizeText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addSizes(sizeText.split(",").map((x) => x.trim()).filter(Boolean)); setSizeText(""); } }} /><button type="button" className="btn btn-line btn-sm" onClick={() => { addSizes(sizeText.split(",").map((x) => x.trim()).filter(Boolean)); setSizeText(""); }}>Add</button></div>
              <div className="mt-2 flex flex-wrap gap-x-4">{SIZE_SETS.map(([t, list]) => <button key={t} type="button" className="link min-h-9 text-[0.92rem]" onClick={() => rebuild(colors, list)}>{t}</button>)}</div>
            </div>
          </div>
          {p.variants.length > 0 && (
            <div className="mt-5">
              <div className="mb-2 flex flex-wrap items-center gap-2"><span className="text-[0.95rem]">Set all stock to</span><input className="field !min-h-10 !w-24" inputMode="numeric" aria-label="Stock for every size" placeholder="Any" value={bulk} onChange={(e) => setBulk(e.target.value.replace(/\D/g, ""))} /><button type="button" className="btn btn-line btn-sm !min-h-10" onClick={() => set("variants", p.variants.map((v) => ({ ...v, stock: bulk === "" ? null : Number(bulk) })))}>Apply</button></div>
              <div className="max-h-[26rem] overflow-auto rounded-md border border-dip">
                <table className="w-full min-w-[32rem] text-left text-[0.96rem]">
                  <thead className="sticky top-0 z-10 bg-dip"><tr><th className="px-3 py-2 font-semibold">Variant</th><th className="px-3 py-2 font-semibold">Stock</th><th className="px-3 py-2 font-semibold">Own price</th><th className="px-3 py-2 font-semibold">Supplier SKU</th></tr></thead>
                  <tbody>
                    {p.variants.map((v, i) => (
                      <tr key={`${v.color}|${v.size}`} className="border-t border-dip">
                        <td className="whitespace-nowrap px-3 py-1.5 font-medium">{[v.color, v.size].filter(Boolean).join(", ")}</td>
                        <td className="px-3 py-1.5"><input className="field !min-h-10 !w-24" inputMode="numeric" aria-label={`Stock of ${v.color} ${v.size}`} placeholder="Always" value={v.stock ?? ""} onChange={(e) => patch(i, { stock: e.target.value === "" ? null : Math.max(0, parseInt(e.target.value, 10) || 0) })} /></td>
                        <td className="px-3 py-1.5"><input className="field !min-h-10 !w-28" inputMode="decimal" aria-label={`Price of ${v.color} ${v.size}`} placeholder="Same" defaultValue={v.priceCents === null ? "" : v.priceCents / 100} onBlur={(e) => patch(i, { priceCents: e.target.value.trim() === "" ? null : Math.round((parseFloat(e.target.value) || 0) * 100) || null })} /></td>
                        <td className="px-3 py-1.5"><input className="field !min-h-10" aria-label={`SKU of ${v.color} ${v.size}`} value={v.sku} onChange={(e) => patch(i, { sku: e.target.value })} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </Panel>

        <Panel title="Reasons to buy" hint="Up to four. Each one becomes a large statement next to your photo. Answer the doubts people would have.">
          <div className="space-y-3">
            {[...p.highlights, ...(p.highlights.length < 4 ? [{ title: "", body: "" }] : [])].map((h, i) => (
              <div key={i} className="grid gap-2 sm:grid-cols-[15rem_1fr]">
                <input className="field" aria-label={`Reason ${i + 1}`} placeholder="Room for a knit" value={h.title} onChange={(e) => { const n = [...p.highlights]; n[i] = { ...h, title: e.target.value }; set("highlights", n.filter((x) => x.title || x.body)); }} />
                <input className="field" aria-label={`Reason ${i + 1}, detail`} placeholder="Cut with a deep armhole, so a jumper fits underneath." value={h.body} onChange={(e) => { const n = [...p.highlights]; n[i] = { ...h, body: e.target.value }; set("highlights", n.filter((x) => x.title || x.body)); }} />
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Fit, fabric and care">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="How it runs" hint="The size finder adjusts for this."><select className="field" value={p.fit} onChange={(e) => set("fit", e.target.value)}>{Object.entries(FIT_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
            <Field label="Fit note"><input className="field" value={p.fitNote} onChange={(e) => set("fitNote", e.target.value)} placeholder="Our model is 175 cm and wears S." /></Field>
            <Field label="Fabric"><input className="field" value={p.material} onChange={(e) => set("material", e.target.value)} placeholder="100% cotton" /></Field>
            <Field label="Care"><input className="field" value={p.care} onChange={(e) => set("care", e.target.value)} placeholder="Machine wash cold." /></Field>
          </div>
        </Panel>

        <Panel title="Supplier" hint="Only you see this. It appears beside every order so you can place it in one click.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Supplier"><input className="field" value={p.supplierName} onChange={(e) => set("supplierName", e.target.value)} /></Field>
            <Field label="Supplier SKU"><input className="field" value={p.supplierSku} onChange={(e) => set("supplierSku", e.target.value)} /></Field>
            <Field label="Link to the supplier's page" className="sm:col-span-2"><input type="url" className="field" value={p.supplierUrl} onChange={(e) => set("supplierUrl", e.target.value)} placeholder="https://" /></Field>
            <div className="grid grid-cols-3 gap-3 sm:col-span-2">
              {([["handlingDays", "Days to send"], ["transitMinDays", "Fastest, days"], ["transitMaxDays", "Slowest, days"]] as const).map(([k, t]) => <Field key={k} label={t}><input className="field" inputMode="numeric" placeholder="Shop default" value={p[k] ?? ""} onChange={(e) => set(k, e.target.value === "" ? null : parseInt(e.target.value, 10) || 0)} /></Field>)}
            </div>
          </div>
        </Panel>
      </div>

      <div className="space-y-6 xl:sticky xl:top-10 xl:self-start">
        <Panel>
          <div className="flex flex-col gap-2.5">
            <button type="button" className="btn btn-lac" disabled={busy} onClick={() => save("active")}>{p.status === "active" ? "Save changes" : "Put it in the shop"}</button>
            <button type="button" className="btn btn-line btn-sm" disabled={busy} onClick={() => save("draft")}>{p.status === "active" ? "Take it out of the shop" : "Save as draft"}</button>
            {p.id && p.slug && <Link href={`/p/${p.slug}`} target="_blank" className="link min-h-11 content-center text-center font-medium">See it in the shop</Link>}
          </div>
          <p className="mt-2 text-center text-[0.92rem] text-lac-soft">{dirty ? "You have unsaved changes" : p.status === "active" ? "Live in the shop" : "Not visible to shoppers"}</p>
        </Panel>
        <Panel title="Its own lettering" hint="Drawn from the name, in your logo's style.">
          <div className="grid h-56 place-items-end justify-center rounded-md bg-lac p-6 text-dip"><Gable lines={lettering} width={460} wall={lettering.length > 1 ? 170 : 300} roof={140} className="max-h-full w-full max-w-[13rem]" /></div>
          <Field label="Words to draw" className="mt-4" hint="One to three short words."><input className="field" value={p.wordmark} maxLength={40} onChange={(e) => set("wordmark", e.target.value)} placeholder={wordmarkLines(p.title || "Your piece").join(" ")} /></Field>
        </Panel>
        <Panel title="Where it lives">
          <div className="space-y-4">
            <Field label="Room">
              <select className="field" value={newCategory ? "new" : (p.categoryId ?? "")} onChange={(e) => { if (e.target.value === "new") setNewCategory(" "); else { setNewCategory(""); set("categoryId", e.target.value ? Number(e.target.value) : null); } }}>
                <option value="">None</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                <option value="new">New room</option>
              </select>
            </Field>
            {newCategory && <Field label="New room's name"><input autoFocus className="field" value={newCategory.trimStart()} onChange={(e) => { setNewCategory(e.target.value || " "); setDirty(true); }} /></Field>}
            <Field label="For"><select className="field" value={p.department} onChange={(e) => set("department", e.target.value)}><option value="all">Everyone</option><option value="women">Women</option><option value="men">Men</option></select></Field>
            <Field label="Search words" hint="Separate with commas."><input className="field" defaultValue={p.tags.join(", ")} onBlur={(e) => set("tags", e.target.value.split(",").map((t) => t.trim()).filter(Boolean))} /></Field>
            <label className="flex min-h-11 cursor-pointer items-center gap-3"><input type="checkbox" className="size-5 accent-lac" checked={p.featured} onChange={(e) => set("featured", e.target.checked)} /> <span className="font-medium">Show it first</span></label>
          </div>
        </Panel>
        {p.id && <Sure ask="Delete this piece for good?" onYes={async () => { if (await run("product.delete", { ids: [p.id] }, "Deleted")) router.push("/admin/products"); }} className="link min-h-11 font-medium text-sindoor-deep">Delete this piece</Sure>}
      </div>
    </div>
  );
}
