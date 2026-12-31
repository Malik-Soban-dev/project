import Image from "next/image";
import Link from "next/link";
import { useId, type ReactNode } from "react";
import { Gable } from "@/components/brand/Gable";
import { GableGrow } from "@/components/brand/GableGrow";
import { ArrowIcon, CashIcon, ChatIcon, ReturnIcon, Stars, TruckIcon } from "@/components/brand/icons";
import { Img } from "@/components/Img";
import { JoinForm } from "@/components/store/Extras";
import { PriceTag } from "@/components/store/PriceTag";
import { ScrollButtons } from "@/components/store/Rails";
import type { CategoryWithCount, ProductCard, Voice } from "@/lib/catalog";
import { wordmarkLines } from "@/lib/gable";
import { money, percentOff } from "@/lib/money";
import type { StoreSettings } from "@/lib/store-config";
import { ChapterBuy } from "./ChapterBuy";

/* --------------------------------------------------------------- hero */

/**
 * A satin ribbon knot tied through the swing tag's eyelet: two shaded loops,
 * a lit centre knot and notched tails, drawn so it reads as something
 * dimensional sitting on top of the tag.
 */
function RibbonKnot({ className = "" }: { className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const grad = { l: `hk${uid}l`, r: `hk${uid}r`, k: `hk${uid}k`, t: `hk${uid}t` };
  return (
    <svg aria-hidden viewBox="0 0 96 72" className={className} fill="none">
      <defs>
        <linearGradient id={grad.l} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff8a63" />
          <stop offset="0.45" stopColor="#e8492a" />
          <stop offset="1" stopColor="#b92c14" />
        </linearGradient>
        <linearGradient id={grad.r} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f26a48" />
          <stop offset="0.5" stopColor="#cf3a1c" />
          <stop offset="1" stopColor="#9c2110" />
        </linearGradient>
        <linearGradient id={grad.k} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff9a76" />
          <stop offset="0.5" stopColor="#e04a2a" />
          <stop offset="1" stopColor="#a82410" />
        </linearGradient>
        <linearGradient id={grad.t} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d63d20" />
          <stop offset="1" stopColor="#8f1d0c" />
        </linearGradient>
      </defs>
      {/* tails, hanging below the knot with a notched end */}
      <path d="M44 40L27 66L35 62L38 69L47 45Z" fill={`url(#${grad.t})`} />
      <path d="M52 40L69 66L61 62L58 69L49 45Z" fill={`url(#${grad.t})`} />
      {/* loops */}
      <path d="M48 34C39 16 19 11 10 21C1 31 9 47 24 47C36 47 44 42 48 34Z" fill={`url(#${grad.l})`} />
      <path d="M48 34C57 16 77 11 86 21C95 31 87 47 72 47C60 47 52 42 48 34Z" fill={`url(#${grad.r})`} />
      {/* folds where the loops dive into the knot */}
      <path d="M48 34C43 25 30 20 21 25C31 30 40 33 48 34Z" fill="#7e1808" opacity="0.45" />
      <path d="M48 34C53 25 66 20 75 25C65 30 56 33 48 34Z" fill="#7e1808" opacity="0.5" />
      <path d="M48 34L40 27v14Z" fill="#7e1808" opacity="0.35" />
      <path d="M48 34L56 27v14Z" fill="#7e1808" opacity="0.4" />
      {/* satin sheen along the top of each loop */}
      <path d="M19 24C27 17 39 19 44 28" stroke="#fff" strokeOpacity="0.55" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M77 24C69 17 57 19 52 28" stroke="#fff" strokeOpacity="0.45" strokeWidth="2.5" strokeLinecap="round" />
      {/* the knot itself */}
      <rect x="39" y="23" width="18" height="21" rx="6" fill={`url(#${grad.k})`} />
      <rect x="42.5" y="26" width="3.5" height="15" rx="1.75" fill="#fff" opacity="0.35" />
    </svg>
  );
}

/**
 * Two houses side by side in swapped colours — on every screen, never stacked:
 * one built from words on blue (left), one built from a photograph on red
 * (right). The logo tag hangs where they meet.
 */
export function Hero({ lines, text, image, imageAlt, cta, tagged, s }: {
  lines: string[];
  text: string;
  image: string | null;
  imageAlt: string;
  cta: ReactNode;
  tagged?: { title: string; slug: string; priceCents: number; compareAtCents: number | null } | null;
  s: StoreSettings;
}) {
  const say = lines.join(" ");
  const off = tagged ? percentOff(tagged.priceCents, tagged.compareAtCents) : 0;
  return (
    <section className="-mt-16 grid min-h-[calc(100svh-var(--top,2.25rem))] grid-cols-2 lg:max-h-[62rem]">
      <div className="flex min-w-0 flex-col bg-dip px-4 pt-[7.4rem] sm:px-8 lg:px-10 lg:pt-[6.2rem]">
        <div className="max-w-[25rem] [&_.btn]:max-w-full [&_.btn]:px-4 [&_.btn]:text-[0.95rem] sm:[&_.btn]:px-[1.6rem] sm:[&_.btn]:text-base lg:pr-6">
          <p className="text-pretty text-[0.95rem] leading-snug sm:text-[1.12rem] lg:text-[1.2rem]">{text}</p>
          <div className="mt-4 sm:mt-5">{cta}</div>
        </div>
        <h1 className="mt-5 flex min-h-0 flex-1 items-end sm:mt-7">
          <Gable lines={lines} width={620} wall={lines.length > 2 ? 132 : lines.length === 2 ? 190 : 330} roof={180} label={say} align="xMinYMax meet" className="h-full w-full text-lac" />
        </h1>
      </div>
      <div className="on-lac relative min-w-0 overflow-hidden bg-lac">
        <div className="gable-tall absolute inset-x-[5%] bottom-0 top-[9%] overflow-hidden bg-lac-mid sm:inset-x-[7%] lg:inset-x-[11%] lg:top-[12%]">
          <Img src={image} alt={imageAlt} label={say} eager sizes="(min-width:1024px) 42vw, 46vw" className="size-full object-cover object-[50%_30%]" />
        </div>
        {tagged && (
          <Link href={`/p/${tagged.slug}`} className="drop-in group absolute right-[5%] top-16 lg:right-[5.5%]">
            <span aria-hidden className="hero-ribbon absolute left-1/2 top-0 h-24 w-[9px] -translate-x-1/2 sm:h-32 sm:w-[11px] lg:h-[9.5rem] lg:w-[13px]" />
            <span className="relative mt-24 block sm:mt-32 lg:mt-[9.5rem]">
              <PriceTag price={money(tagged.priceCents, s.currency)} was={off ? money(tagged.compareAtCents!, s.currency) : null} note={tagged.title} className="relative" />
              <RibbonKnot className="pointer-events-none absolute left-1/2 top-[16%] z-10 h-auto w-[74px] -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_4px_6px_rgba(51,6,15,0.45)] sm:w-[86px] lg:w-[98px]" />
            </span>
          </Link>
        )}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------- rooms */

const GROUNDS = [
  { bg: "var(--color-lac)", ink: "var(--color-dip)" },
  { bg: "var(--color-khadi)", ink: "var(--color-lac)" },
  { bg: "var(--color-dip-deep)", ink: "var(--color-lac-deep)" },
  { bg: "var(--color-sindoor-deep)", ink: "var(--color-khadi)" },
  { bg: "var(--color-dip)", ink: "var(--color-lac)" },
];
const HEIGHTS = [100, 84, 93, 78, 96, 88];

/** Categories as a street. Every room you add becomes another house. */
export function Rooms({ categories, title, text }: { categories: CategoryWithCount[]; title: string; text?: string }) {
  if (categories.length < 2) return null;
  const few = categories.length <= 4;
  return (
    <section className="pt-20 lg:pt-28" aria-label={title}>
      <div className="mx-auto flex max-w-[96rem] items-end justify-between gap-6 px-5 sm:px-8 lg:px-10">
        <div>
          <h2 className="wide text-[clamp(1.9rem,4.2vw,3.6rem)]">{title}</h2>
          {text && <p className="mt-3 max-w-[50ch] text-lg">{text}</p>}
        </div>
        {!few && <ScrollButtons target="street" />}
      </div>
      <ul id="street" className={`mt-10 items-end ${few ? "mx-auto grid max-w-[96rem] grid-cols-2 gap-3 px-5 sm:px-8 lg:grid-cols-4 lg:px-10" : "rail-scroll bleed-row gap-3 lg:gap-4"}`}>
        {categories.map((c, i) => {
          const g = GROUNDS[i % GROUNDS.length];
          return (
            <li key={c.slug} className={few ? "" : "w-[58vw] max-w-[17.5rem] shrink-0 snap-start lg:w-[19vw] lg:max-w-[20rem]"}>
              <Link href={`/shop/${c.slug}`} data-house aria-label={`${c.name}, ${c.count} ${c.count === 1 ? "piece" : "pieces"}`} className="group relative block">
                <span className="gable-tall relative block overflow-hidden" style={{ background: g.bg, color: g.ink, height: `calc(${HEIGHTS[i % HEIGHTS.length]} * clamp(3.9px, 0.36vw, 5.6px))` }}>
                  <span className="absolute inset-x-0 bottom-[29%] top-0 overflow-hidden">
                    <Img src={c.image} alt="" label={c.name} sizes="(min-width:1024px) 20rem, 60vw" className="size-full object-cover object-[50%_22%] transition-transform duration-700 ease-hang group-hover:scale-[1.04]" />
                  </span>
                  <GableGrow text={c.name} className="absolute inset-x-[7%] bottom-[5%] w-[86%]" />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <div aria-hidden className="h-[3px] bg-lac" />
    </section>
  );
}

/* ---------------------------------------------------------- spotlight */

export function Spotlight({ p, s }: { p: ProductCard; s: StoreSettings }) {
  const lines = wordmarkLines(p.wordmark || p.title);
  const off = percentOff(p.priceCents, p.compareAtCents);
  return (
    <section className="overflow-hidden bg-khadi text-kohl" aria-label={p.title}>
      <div className="mx-auto grid max-w-[96rem] items-end gap-x-14 px-5 pt-14 sm:px-8 lg:grid-cols-[1fr_1.05fr] lg:px-10 lg:pt-24">
        <Link href={`/p/${p.slug}`} className="gable-tall relative order-2 block h-[112vw] overflow-hidden bg-dip sm:h-[80vw] lg:order-1 lg:h-[43rem]" tabIndex={-1} aria-hidden>
          <Img src={p.images[0]?.url} alt="" label={p.title} sizes="(min-width:1024px) 45vw, 95vw" className="size-full object-cover" />
        </Link>
        <div className="relative order-1 pb-12 lg:order-2 lg:pb-24">
          <Gable lines={lines} width={560} wall={lines.length > 1 ? 170 : 250} roof={150} className="w-full max-w-[30rem] text-lac" />
          <h2 className="wide mt-8 text-[clamp(1.5rem,2.6vw,2.2rem)]">{p.title}</h2>
          <p className="mt-2 max-w-[42ch] text-[1.15rem] leading-snug">{p.hook}</p>
          <p className="tnum mt-4 flex items-baseline gap-3 text-xl font-semibold">
            {money(p.priceCents, s.currency)}
            {off > 0 && <s className="text-base font-normal opacity-70">{money(p.compareAtCents!, s.currency)}</s>}
          </p>
          <Link href={`/p/${p.slug}`} className="btn btn-lac mt-6">See it properly <ArrowIcon width={18} /></Link>
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------- chapters */

const CHAPTER = [
  { section: "bg-mist text-lac-deep", mark: "text-lac", dark: false },
  { section: "on-lac bg-lac text-khadi", mark: "text-dip", dark: true },
  { section: "bg-khadi text-kohl", mark: "text-lac", dark: false },
  { section: "bg-dip text-lac-deep", mark: "text-lac", dark: false },
];

/** Two to six pieces: each one gets a whole screen and its own way to buy. */
export function Chapters({ items, s }: { items: ProductCard[]; s: StoreSettings }) {
  return (
    <div id="pieces" className="scroll-mt-16">
      {items.map((p, i) => {
        const look = CHAPTER[i % CHAPTER.length];
        const lines = wordmarkLines(p.wordmark || p.title);
        const off = percentOff(p.priceCents, p.compareAtCents);
        const flip = i % 2 === 1;
        return (
          <section key={p.id} className={`overflow-hidden ${look.section}`} aria-label={p.title}>
            <div className={`mx-auto grid max-w-[96rem] items-end gap-x-16 gap-y-10 px-5 pt-16 sm:px-8 lg:px-10 lg:pt-24 ${flip ? "lg:grid-cols-[1fr_1.05fr]" : "lg:grid-cols-[1.05fr_1fr]"}`}>
              <div className={`relative ${flip ? "lg:order-2" : ""}`}>
                <Link href={`/p/${p.slug}`} className="gable-tall relative block h-[118vw] overflow-hidden bg-dip-deep/40 sm:h-[86vw] lg:h-[46rem]" aria-label={`See ${p.title}`}>
                  <Img src={p.images[0]?.url} alt={p.images[0]?.alt || p.title} label={p.title} eager={i === 0} sizes="(min-width:1024px) 48vw, 95vw" className="size-full object-cover" />
                </Link>
                <span className={`hang-group absolute top-[16%] ${flip ? "left-[-2%]" : "right-[-2%]"}`}>
                  <span className="hang block">
                    <span aria-hidden className="thread absolute bottom-[60%] left-1/2 h-24 -translate-x-1/2" />
                    <PriceTag tone={look.dark ? "khadi" : "lac"} price={money(p.priceCents, s.currency)} was={off ? money(p.compareAtCents!, s.currency) : null} note={off ? `${off}% off` : null} className="relative" />
                  </span>
                </span>
              </div>
              <div className="pb-14 lg:pb-24">
                <Gable lines={lines} width={560} wall={lines.length > 1 ? 160 : 240} roof={150} className={`w-full max-w-[29rem] ${look.mark}`} />
                <h2 className="wide mt-8 text-[clamp(1.6rem,2.8vw,2.4rem)]"><Link href={`/p/${p.slug}`}>{p.title}</Link></h2>
                <p className="mt-2 max-w-[44ch] text-[1.15rem] leading-snug">{p.hook}</p>
                <ChapterBuy p={p} dark={look.dark} />
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------- voices */

/** What buyers wrote, each on its own swing tag. */
export function Voices({ items }: { items: Voice[] }) {
  if (!items.length) return null;
  const sample = items.some((v) => v.isSample);
  return (
    <section className="on-lac overflow-hidden bg-lac pb-20 pt-20 text-khadi lg:pb-28 lg:pt-28" aria-label="Reviews">
      <div className="mx-auto flex max-w-[96rem] items-end justify-between gap-6 px-5 pb-8 sm:px-8 lg:px-10 [&_button]:border-dip/60 [&_button:enabled:hover]:bg-khadi [&_button:enabled:hover]:text-lac-deep">
        <div>
          <h2 className="wide text-[clamp(1.7rem,3.4vw,2.9rem)]">What it&apos;s like to own one</h2>
          {sample && <p className="mt-2 text-dip">These are sample reviews. Yours will hang here once customers write them.</p>}
        </div>
        <ScrollButtons target="voices" />
      </div>
      <ul id="voices" className="rail-scroll bleed-row gap-5 lg:gap-7">
        {items.map((v) => (
          <li key={v.id} className="hang-group relative w-[78vw] max-w-[21rem] shrink-0 snap-start pt-7">
            <span aria-hidden className="absolute -left-4 -right-4 top-0 h-[2px] bg-dip/70" />
            <div className="hang relative h-full">
              <span aria-hidden className="thread absolute -top-7 left-1/2 z-10 h-[3.6rem] -translate-x-1/2" />
              <figure className="flex h-full flex-col bg-khadi px-6 pb-6 pt-[5.6rem] text-kohl [clip-path:polygon(50%_0,100%_4rem,100%_100%,0_100%,0_4rem)]" style={{ mask: "radial-gradient(circle at 50% 1.9rem, transparent 7px, #000 7.6px)" }}>
                <Stars value={v.rating} className="text-sindoor" />
                <blockquote className="mt-3 flex-1">
                  {v.title && <p className="wide text-xl">{v.title}</p>}
                  <p className="mt-2 text-[1.02rem] leading-relaxed">{v.body}</p>
                </blockquote>
                <figcaption className="mt-5 border-t border-kohl/20 pt-3 text-[0.95rem]">
                  {v.name}{v.isSample ? " (sample)" : ""}, on <Link href={`/p/${v.slug}`} className="link font-semibold">{v.product}</Link>{v.size ? ` in ${v.size}` : ""}
                </figcaption>
              </figure>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------ meaning */

export function Meaning() {
  return (
    <section className="overflow-hidden bg-dip" aria-label="What AASRA means">
      <div className="mx-auto grid max-w-[96rem] items-center gap-x-16 gap-y-10 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_1.15fr] lg:px-10 lg:py-28">
        <div>
          <p className="flex flex-wrap items-center gap-x-8 gap-y-2 text-lac" aria-hidden>
            <span dir="rtl" lang="ur" className="pb-3 text-[clamp(3rem,6vw,5.2rem)] leading-[2.3]" style={{ fontFamily: "var(--font-urdu)" }}>آسرا</span>
            <span lang="hi" className="text-[clamp(3.2rem,6.6vw,5.6rem)] font-semibold leading-none" style={{ fontFamily: "var(--font-hindi)" }}>आसरा</span>
          </p>
          <h2 className="wide mt-4 text-[clamp(1.7rem,3.2vw,2.7rem)]">Aasra. A shelter. Something, or someone, you can lean on.</h2>
          <p className="mt-5 max-w-[50ch] text-[1.12rem] leading-relaxed">The word is shared by Urdu and Hindi, and it covers the roof over your head and the friend who picks up at 2 a.m. We think a good coat belongs somewhere on that list.</p>
          <Link href="/story" className="btn btn-line mt-7">Read our story</Link>
        </div>
        <div className="gable-wide relative aspect-[100/72] overflow-hidden bg-dip-deep">
          <Image src="/images/campaign-wide.jpg" alt="Two people leaning on each other on the steps of a pale blue house with a deep red door" fill sizes="(min-width:1024px) 52vw, 95vw" className="object-cover" />
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------- promises */

export function Promises({ s, cards }: { s: StoreSettings; cards: boolean }) {
  const items = [
    { icon: ReturnIcon, title: `${s.returnsDays} days to change your mind`, body: "Try it with everything you own. If it isn't right, send it back unworn for a refund or another size." },
    { icon: TruckIcon, title: s.freeShippingCents ? `Free delivery over ${money(s.freeShippingCents, s.currency)}` : `Delivery from ${money(s.standardShippingCents, s.currency)}`, body: `Sent within ${s.handlingDays} working days. Every piece shows its real arrival dates before you pay.` },
    s.codEnabled
      ? { icon: CashIcon, title: cards ? "Pay by card or at the door" : "Pay when it arrives", body: "Hold it before you hand over any money. Choose pay on delivery at checkout." }
      : { icon: CashIcon, title: "Secure card payment", body: "Card details go straight to Stripe and never touch our servers." },
    { icon: ChatIcon, title: "A person answers", body: "Ask about a sleeve length or a missing parcel and someone who knows the clothes will write back." },
  ];
  return (
    <section className="mx-auto max-w-[96rem] px-5 py-20 sm:px-8 lg:px-10 lg:py-28" aria-label="How we look after you">
      <div className="grid items-center gap-x-16 gap-y-12 lg:grid-cols-[1.05fr_1fr]">
        <div className="gable-wide relative order-2 aspect-[100/72] overflow-hidden bg-dip lg:order-1">
          <Image src="/images/parcel.jpg" alt="A pale blue AASRA box tied with red thread on a doorstep" fill sizes="(min-width:1024px) 48vw, 95vw" className="object-cover" />
        </div>
        <ul className="order-1 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:order-2">
          {items.map(({ icon: Icon, title, body }) => (
            <li key={title}>
              <Icon width={30} height={30} className="text-sindoor" />
              <h3 className="wide mt-3 text-xl">{title}</h3>
              <p className="mt-2 leading-relaxed">{body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------- join */

export function JoinBand({ percent }: { percent: number | null }) {
  return (
    <section className="on-lac bg-lac text-khadi" aria-label="Join the list">
      <div className="mx-auto grid max-w-[96rem] items-center gap-x-16 gap-y-10 px-5 py-20 sm:px-8 lg:grid-cols-[auto_1fr] lg:px-10 lg:py-24">
        <Gable lines={percent ? [`${percent}% off`] : ["Come in"]} width={520} wall={170} roof={120} className="w-full max-w-[24rem] text-dip" />
        <div className="max-w-xl">
          <h2 className="wide text-[clamp(1.6rem,3vw,2.5rem)]">{percent ? `Your first order, ${percent}% lighter` : "Hear about new pieces first"}</h2>
          <p className="mb-5 mt-3 text-lg text-dip">{percent ? "Leave your email and the code goes straight onto your bag." : "Leave your email and we'll write when something new goes on the rail."}</p>
          <JoinForm source="home" dark cta={percent ? "Get the code" : "Join"} />
        </div>
      </div>
    </section>
  );
}
