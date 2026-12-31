import Link from "next/link";
import { Fragment } from "react";
import { Gable } from "@/components/brand/Gable";
import { ThreadProgress } from "@/components/store/BagDrawer";
import { ProductCard } from "@/components/store/ProductCard";
import { ProductRail } from "@/components/store/Rails";
import { getCategories, getFacets, getStoreShape, listProducts, PAGE_SIZE, type Filters } from "@/lib/catalog";
import { JoinForm } from "@/components/store/Extras";
import { FilterBar, FilterSentence, NoMatches, Pending, RestStop, ShopNav } from "./FilterBar";

export type ShopParams = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;
const many = (v: string | string[] | undefined) => one(v)?.split(",").map((x) => x.trim()).filter(Boolean).slice(0, 12);
const cents = (v: string | undefined) => (v && Number.isFinite(Number(v)) ? Math.round(Number(v) * 100) : undefined);

/** After this many pages in one go the list starts afresh, so the page never becomes endless. */
const MAX_PAGES = 5;

export async function ShopView({ params, category }: { params: ShopParams; category?: string }) {
  const filters: Filters = {
    q: one(params.q)?.slice(0, 80),
    category: category ? [category] : undefined,
    department: ["women", "men"].includes(one(params.for) ?? "") ? one(params.for) : undefined,
    size: many(params.size),
    color: many(params.color),
    min: cents(one(params.min)),
    max: cents(one(params.max)),
    sale: one(params.sale) === "1",
    stock: one(params.stock) === "1",
    sort: one(params.sort),
  };
  const pages = Math.min(MAX_PAGES, Math.max(1, parseInt(one(params.page) ?? "1", 10) || 1));
  const start = Math.max(0, parseInt(one(params.start) ?? "0", 10) || 0);
  const view = ["large", "dense"].includes(one(params.view) ?? "") ? one(params.view)! : "";

  const [{ items, total }, facets, categories, shape] = await Promise.all([
    listProducts(filters, PAGE_SIZE * pages, start),
    getFacets(filters),
    getCategories(),
    getStoreShape(),
  ]);
  const room = categories.find((c) => c.slug === category);
  const fallback = total === 0 ? await listProducts({}, 10) : null;

  const seen = start + items.length;
  const left = total - seen;
  const link = (patch: Record<string, string | null>) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (one(v)) q.set(k, one(v)!);
    for (const [k, v] of Object.entries(patch)) if (v) q.set(k, v); else q.delete(k);
    return `${category ? `/shop/${category}` : "/shop"}${q.size ? `?${q}` : ""}`;
  };
  const more = pages < MAX_PAGES ? link({ page: String(pages + 1) }) : link({ start: String(seen), page: null });

  // Few pieces get bigger photos, so a small shop still fills the page.
  const roomy = view === "large" || (!view && total <= 6);
  const grid =
    view === "dense"
      ? "grid-cols-3 gap-x-4 gap-y-8 sm:grid-cols-4 sm:gap-x-5 lg:grid-cols-6"
      : roomy
        ? "grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3"
        : "grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 sm:gap-x-7 lg:grid-cols-4";
  const sizes = view === "dense" ? "(min-width:1024px) 16vw, 33vw" : roomy ? "(min-width:1024px) 33vw, 95vw" : "(min-width:1024px) 24vw, 48vw";
  const title = filters.q ? `Results for “${filters.q}”` : room?.name ?? (filters.sale ? "On sale" : one(params.sort) === "new" ? "New in" : "Everything");
  const lettering = filters.q ? "Found" : title;
  const stopEvery = view === "dense" ? 36 : 24;

  if (shape.total === 0) {
    return (
      <section className="mx-auto max-w-[96rem] px-5 pb-28 pt-20 sm:px-8 lg:px-10 lg:pt-28">
        <Gable lines={["Soon"]} wall={190} roof={130} className="h-40 w-auto max-w-full text-lac sm:h-52" align="xMinYMax meet" />
        <h1 className="wide mt-9 text-[clamp(1.7rem,3.2vw,2.6rem)]">The rails are still empty</h1>
        <p className="mb-6 mt-3 max-w-[46ch] text-lg">The first pieces are on their way. Leave your email and we&apos;ll tell you the day they arrive.</p>
        <div className="max-w-xl"><JoinForm source="shop-empty" cta="Tell me" /></div>
      </section>
    );
  }
  // A handful of pieces doesn't need a filter. Let people just look.
  const small = shape.total <= 6;

  return (
    <ShopNav category={category ?? null}>
      <header className="mx-auto grid max-w-[96rem] items-end gap-x-14 gap-y-7 px-5 pb-8 pt-12 sm:px-8 lg:grid-cols-[auto_1fr] lg:px-10 lg:pb-12 lg:pt-14">
        <h1 className="flex flex-col">
          <Gable lines={[lettering]} wall={150} roof={110} className="h-28 w-auto max-w-full self-start text-lac sm:h-36 lg:h-44" align="xMinYMax meet" label={filters.q ? undefined : title} />
          {filters.q && <span className="wide mt-4 block text-2xl">{title}</span>}
        </h1>
        <div>
          {room?.tagline && !filters.q && <p className="mb-3 text-lg text-lac-soft">{room.tagline}</p>}
          {small ? <p className="semiwide max-w-[30ch] text-[clamp(1.45rem,2.7vw,2.25rem)] font-semibold leading-tight tracking-[-0.02em]">{shape.total === 1 ? "One piece, picked with care." : `${shape.total} pieces. Take your time with each one.`}</p> : <FilterSentence facets={facets} />}
        </div>
      </header>

      {!small && <FilterBar facets={facets} total={total} view={view} />}

      <Pending>
        <div className="mx-auto max-w-[96rem] px-5 pb-20 pt-6 sm:px-8 lg:px-10 lg:pb-28">
          {start > 0 && (
            <p className="mb-8 flex flex-wrap items-center gap-x-4">
              <span className="tnum">Picking up from piece {(start + 1).toLocaleString("en")}.</span>
              <Link href={link({ start: null, page: null })} className="link inline-flex min-h-11 items-center font-semibold">Back to the start</Link>
            </p>
          )}
          {items.length > 0 && <h2 className="sr-only">Pieces</h2>}
          {items.length > 0 ? (
            <ul className={`grid ${grid}`}>
              {items.map((p, i) => (
                <Fragment key={p.id}>
                  {i > 0 && i % stopEvery === 0 && total > 60 && (
                    <li className="col-span-full"><RestStop facets={facets} left={total - start - i} /></li>
                  )}
                  <li><ProductCard p={p} sizes={sizes} eager={i < 4} compact={view === "dense"} /></li>
                </Fragment>
              ))}
            </ul>
          ) : (
            <div className="py-10">
              <h2 className="wide text-[clamp(1.6rem,3vw,2.4rem)]">{filters.q ? `Nothing for “${filters.q}”` : "Nothing matches all of that"}</h2>
              <p className="mb-6 mt-3 max-w-[52ch] text-lg">{filters.q ? "Check the spelling, or try a colour, a fabric or a type of clothing." : "Let go of one filter and more will appear."}</p>
              <NoMatches />
            </div>
          )}

          {left > 0 && (
            <div className="mx-auto mt-16 max-w-md text-center">
              <p className="tnum mb-2">You&apos;ve seen {seen.toLocaleString("en")} of {total.toLocaleString("en")}</p>
              <ThreadProgress value={seen / total} label="How much of the list you've seen" />
              <Link href={more} scroll={pages >= MAX_PAGES} className="btn btn-lac tnum mt-5 w-full">Show {Math.min(PAGE_SIZE, left)} more</Link>
            </div>
          )}
          {left === 0 && total > 12 && (
            <p className="mt-16 text-center text-lac-soft">That&apos;s all {total.toLocaleString("en")} of them. <Link href={link({ start: null, page: null })} className="link">Back to the top</Link></p>
          )}
        </div>
      </Pending>
      {fallback && fallback.items.length > 0 && (
        <div className="pb-24"><ProductRail title="Worth a look instead" items={fallback.items} href="/shop" /></div>
      )}
    </ShopNav>
  );
}
