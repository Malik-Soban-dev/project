import Link from "next/link";
import { Gable } from "@/components/brand/Gable";
import { ArrowIcon, ChevronIcon } from "@/components/brand/icons";
import { Img } from "@/components/Img";
import { ProductRail, RecentlySeen } from "@/components/store/Rails";
import { getPairings, getReviews, getSimilar, type FullProduct } from "@/lib/catalog";
import { deliveryWindow } from "@/lib/delivery";
import { wordmarkLines } from "@/lib/gable";
import { isVideo } from "@/lib/img";
import { money } from "@/lib/money";
import { cardPaymentsEnabled, getSettings } from "@/lib/settings";
import { BODY_CHART, isAlphaSize } from "@/lib/sizes";
import { BuyBox, LastCall, StickyBuy } from "./BuyBox";
import { Gallery } from "./Gallery";
import { ProductProvider, type ProductData } from "./ProductProvider";
import { Reviews } from "./Reviews";

export async function ProductExperience({ product, heading = "h1", color, solo }: { product: FullProduct; heading?: "h1" | "h2"; color?: string; solo?: boolean }) {
  const s = await getSettings();
  const [pairings, similar, reviews] = await Promise.all([getPairings(product, 10), getSimilar(product, 8), getReviews(product.id)]);
  const stills = product.images.filter((i) => !isVideo(i.url));
  const lettering = wordmarkLines(product.wordmark || product.title);

  const delivery = {
    handlingDays: product.handlingDays ?? s.handlingDays,
    transitMinDays: product.transitMinDays ?? s.transitMinDays,
    transitMaxDays: product.transitMaxDays ?? s.transitMaxDays,
    cutoffHour: s.cutoffHour,
    timezone: s.timezone,
  };

  const p: ProductData = {
    id: product.id,
    slug: product.slug,
    title: product.title,
    lettering,
    hook: product.hook,
    description: product.description,
    category: product.category,
    categorySlug: product.categorySlug,
    department: product.department,
    priceCents: product.priceCents,
    compareAtCents: product.compareAtCents,
    images: stills,
    videos: product.images.filter((i) => isVideo(i.url)).map((i) => i.url),
    variants: product.variants,
    highlights: product.highlights,
    material: product.material,
    care: product.care,
    fit: product.fit,
    fitNote: product.fitNote,
    ratingAvg: product.ratingAvg,
    ratingCount: product.ratingCount,
    sold: product.soldCount,
    delivery,
    arrives: deliveryWindow(delivery),
  };

  // Nothing written yet? Say what is true of every piece here, plus whatever we know about this one.
  const reasons = product.highlights.length
    ? product.highlights
    : [
        product.material ? { title: product.material, body: product.care || "Check the label inside for how to wash it." } : null,
        { title: product.fit === "true" ? "Cut true to size" : `Runs a little ${product.fit}`, body: product.fitNote || (product.fit === "true" ? "Order what you normally wear. If you're unsure, the size finder takes about ten seconds." : `Between two sizes? Take the ${product.fit === "small" ? "larger" : "smaller"} one.`) },
        { title: `${s.returnsDays} days to live with it`, body: "Try it on with your own clothes, in your own mirror. Send it back unworn if it isn't right." },
        s.codEnabled ? { title: "See it before you pay", body: "Choose pay on delivery and keep your money until it's at your door." } : null,
      ].filter((r): r is { title: string; body: string } => Boolean(r));

  const story = stills[1]?.url ?? stills[0]?.url;
  const last = stills[stills.length - 1]?.url;
  const alpha = product.variants.some((v) => isAlphaSize(v.size));
  const chart = product.department === "men" ? BODY_CHART.men : BODY_CHART.women;
  const cards = cardPaymentsEnabled();

  const worries = [
    { q: "What if it doesn't fit?", a: `Send it back within ${s.returnsDays} days, unworn and with the tag still on. We'll swap the size or refund you. ${product.fit === "true" ? "This one is cut true to size, so start with what you normally wear" : `This one runs ${product.fit}, so go ${product.fit === "small" ? "up" : "down"} if you're between sizes`}.` },
    { q: "When will it get here?", a: `We send it within ${p.delivery.handlingDays} working ${p.delivery.handlingDays === 1 ? "day" : "days"}, then it travels for ${p.delivery.transitMinDays} to ${p.delivery.transitMaxDays}. The dates beside the button are worked out from today, and you get a tracking link once it leaves.` },
    ...(s.codEnabled ? [{ q: "Can I pay when it arrives?", a: `Yes. Choose pay on delivery at checkout and hand over cash at the door${s.codFeeCents ? `. The courier charges ${money(s.codFeeCents, s.currency)} for this` : ". It costs nothing extra"}.` }] : []),
    ...(cards ? [{ q: "Is it safe to pay by card here?", a: "Card payments run on Stripe. Your card number goes to them and never touches our servers." }] : []),
    { q: "Can I change my order after placing it?", a: "Yes, until it ships. Reply through the order page or the help page with your order number and we'll sort it out." },
  ];

  return (
    <ProductProvider p={p} initialColor={color}>
      <div className={`mx-auto max-w-[96rem] pb-16 lg:px-10 lg:pb-24 ${solo ? "pt-10 lg:pt-16" : "pt-6 sm:pt-8 lg:pt-10"}`}>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-7 lg:grid-cols-[minmax(0,1.42fr)_minmax(24rem,1fr)] xl:gap-x-16">
          <Gallery />
          <div className="px-5 lg:px-0">
            <div className="lg:sticky lg:top-24"><BuyBox pairings={pairings.slice(0, 5)} heading={heading} /></div>
          </div>
        </div>
      </div>

      {reasons.length > 0 && (
        <section className="on-lac bg-lac text-khadi" aria-label="Why you'll keep it">
          <div className="mx-auto grid max-w-[96rem] lg:grid-cols-2">
            <div className="relative flex min-h-[26rem] items-end overflow-hidden lg:min-h-0">
              <div className="gable-tall absolute inset-x-[8%] bottom-0 top-12 overflow-hidden bg-lac-mid lg:inset-x-[14%] lg:top-20">
                <Img src={story} alt="" label={lettering.join(" ")} sizes="(min-width:1024px) 45vw, 90vw" className="size-full object-cover" />
              </div>
            </div>
            <div className="px-5 py-14 sm:px-8 lg:py-28 lg:pr-10">
              <Gable lines={lettering} width={520} wall={lettering.length > 1 ? 120 : 170} roof={110} className="w-full max-w-[17rem] text-dip" />
              <ul className="mt-10 space-y-9">
                {reasons.slice(0, 4).map((h) => (
                  <li key={h.title}>
                    <h3 className="wide text-[clamp(1.35rem,2.2vw,1.9rem)]">{h.title}</h3>
                    <p className="mt-2 max-w-[48ch] text-[1.08rem] leading-relaxed text-dip">{h.body}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      {alpha && (
        <section className="mx-auto max-w-[96rem] px-5 py-16 sm:px-8 lg:px-10 lg:py-24" aria-label="Size and fit">
          <div className="grid items-end gap-x-16 gap-y-8 lg:grid-cols-[1fr_1.25fr]">
            <div>
              <h2 className="wide text-[clamp(1.8rem,3.6vw,3rem)]">{product.fit === "true" ? "Take your usual size" : product.fit === "small" ? "Go up if you're between sizes" : "Go down if you're between sizes"}</h2>
              <p className="mt-4 max-w-[48ch] text-lg">{product.fitNote || (product.fit === "true" ? "This piece is cut true to size. The numbers here are body measurements, so measure yourself and skip the maths." : `This piece runs ${product.fit}. The numbers here are body measurements, and the size finder already allows for the cut.`)}</p>
              <Link href="/size-guide" className="link mt-5 inline-flex min-h-11 items-center gap-2 font-semibold">How to measure yourself <ArrowIcon width={18} /></Link>
            </div>
            <div className="overflow-x-auto">
              <table className="tnum w-full min-w-[22rem] text-left">
                <caption className="sr-only">Body measurements in centimetres and inches</caption>
                <thead><tr className="border-b-2 border-lac">{chart.head.map((h) => <th key={h} scope="col" className="py-3 pr-4 font-semibold">{h}</th>)}</tr></thead>
                <tbody>
                  {chart.rows.map(([size, ...cm]) => (
                    <tr key={size} className="border-b border-dip">
                      <th scope="row" className="py-3 pr-4 text-lg font-bold">{size}</th>
                      {cm.map((n, i) => <td key={i} className="py-3 pr-4">{n} cm <span className="block text-lac-soft sm:inline"><span className="hidden sm:inline">/ </span>{Math.round(n / 2.54)} in</span></td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      <section id="reviews" className="scroll-mt-20 bg-paper">
        <div className="mx-auto max-w-[96rem] px-5 py-16 sm:px-8 lg:px-10 lg:py-24">
          <Reviews productId={product.id} title={product.title} reviews={reviews} avg={product.ratingAvg} count={product.ratingCount} />
        </div>
      </section>

      <section className="mx-auto grid max-w-[96rem] gap-x-16 gap-y-8 px-5 py-16 sm:px-8 lg:grid-cols-[1fr_1.6fr] lg:px-10 lg:py-24">
        <h2 className="wide max-w-[12ch] text-[clamp(1.8rem,3.6vw,3rem)]">Before you decide</h2>
        <div className="border-t border-dip-deep/60">
          {worries.map((w, i) => (
            <details key={w.q} className="group border-b border-dip-deep/60" open={i === 0}>
              <summary className="semiwide flex min-h-16 list-none items-center justify-between gap-4 text-xl font-semibold [&::-webkit-details-marker]:hidden">
                {w.q}
                <ChevronIcon className="shrink-0 transition-transform group-open:rotate-180" />
              </summary>
              <p className="max-w-[62ch] pb-6 text-[1.08rem] leading-relaxed">{w.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="on-lac overflow-hidden bg-lac text-khadi" aria-label="Add to bag">
        <div className="mx-auto grid max-w-[96rem] items-end gap-10 px-5 pt-14 sm:px-8 lg:grid-cols-[1.1fr_1fr] lg:px-10 lg:pt-20">
          <div className="pb-14 lg:pb-20">
            <h2 className="wide mb-7 max-w-[14ch] text-[clamp(2rem,4.4vw,3.8rem)]">Still thinking about it? That&apos;s usually a yes.</h2>
            <LastCall />
          </div>
          <div className="gable-tall relative mx-auto h-[24rem] w-full max-w-[25rem] overflow-hidden bg-lac-mid lg:h-[34rem]">
            <Img src={last} alt="" label={lettering.join(" ")} sizes="(min-width:1024px) 30vw, 90vw" className="size-full object-cover" />
          </div>
        </div>
      </section>

      {pairings.length > 0 && (
        <section className="py-16 lg:py-24">
          <ProductRail title="Wear it with" items={pairings} />
        </section>
      )}
      {similar.length > 2 && (
        <section className="pb-16 lg:pb-24">
          <ProductRail title={`More ${product.category?.toLowerCase() ?? "like this"}`} items={similar} href={product.categorySlug ? `/shop/${product.categorySlug}` : undefined} />
        </section>
      )}
      <RecentlySeen exclude={product.id} />
      <StickyBuy early={!solo} />
    </ProductProvider>
  );
}
