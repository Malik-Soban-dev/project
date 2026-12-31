import Link from "next/link";
import { Gable } from "@/components/brand/Gable";
import { Finder } from "@/components/home/Finder";
import { Chapters, Hero, JoinBand, Meaning, Promises, Rooms, Spotlight, Voices } from "@/components/home/Sections";
import { ProductExperience } from "@/components/product/ProductExperience";
import { JoinForm } from "@/components/store/Extras";
import { ProductCard } from "@/components/store/ProductCard";
import { ProductRail, RecentlySeen } from "@/components/store/Rails";
import { getCategories, getFacets, getProduct, getStoreShape, getVoices, listProducts } from "@/lib/catalog";
import { wordmarkLines } from "@/lib/gable";
import { findDiscount } from "@/lib/orders";
import { cardPaymentsEnabled, getSettings } from "@/lib/settings";

/**
 * The shop front changes shape with its stock:
 * none: a door and a mailing list. One: the whole site is about that piece.
 * 2 to 6: a chapter each. 7 to 24: everything on show. More: rooms and a finder.
 */
export default async function HomePage() {
  const [s, { total, mode }] = await Promise.all([getSettings(), getStoreShape()]);
  const cards = cardPaymentsEnabled();
  const welcome = s.welcomeCode ? await findDiscount(s.welcomeCode).catch(() => null) : null;
  const percent = welcome?.kind === "percent" ? welcome.value : null;

  if (mode === "empty") {
    return (
      <>
        <Hero s={s} lines={s.heroLines} text="We're still hanging the first pieces. Leave your email and you'll hear the day we open." image={s.heroImage} imageAlt="" cta={<JoinForm source="opening" cta="Tell me" />} />
        <Meaning />
      </>
    );
  }

  const { items: picks } = await listProducts({ sort: "featured" }, mode === "house" ? 14 : 24);

  if (mode === "solo") {
    const product = (await getProduct(picks[0].slug))!;
    const campaign = product.images.find((i) => i.url === s.heroImage)?.url ?? product.images[0]?.url ?? null;
    return (
      <>
        <Hero
          s={s}
          lines={wordmarkLines(product.wordmark || product.title)}
          text={product.hook || product.title}
          image={campaign}
          imageAlt={product.title}
          tagged={product}
          cta={
            <div className="flex flex-wrap gap-2.5">
              <Link href="#pieces" className="btn btn-lac">Choose your size</Link>
              {product.ratingCount > 0 ? <Link href="#reviews" className="btn btn-line">What people say</Link> : <Link href="/help" className="btn btn-line">Delivery and returns</Link>}
            </div>
          }
        />
        <div id="pieces" className="scroll-mt-16"><ProductExperience product={product} heading="h2" solo /></div>
        <Meaning />
        <Promises s={s} cards={cards} />
        <JoinBand percent={percent} />
      </>
    );
  }

  const tagged = picks.find((p) => p.images.some((i) => i.url === s.heroImage)) ?? null;
  const hero = (
    <Hero
      s={s}
      lines={s.heroLines}
      text={s.heroText}
      image={s.heroImage}
      imageAlt={tagged ? tagged.title : "AASRA campaign"}
      tagged={tagged}
      cta={
        <div className="flex flex-wrap gap-2.5">
          <Link href={mode === "capsule" ? "#pieces" : "/shop"} className="btn btn-lac">{mode === "capsule" ? `See all ${total} pieces` : "Shop everything"}</Link>
          {mode !== "capsule" && <Link href="/shop?sort=new" className="btn btn-line">What&apos;s new</Link>}
        </div>
      }
    />
  );

  if (mode === "capsule") {
    return (
      <>
        {hero}
        <Chapters items={picks} s={s} />
        <Voices items={await getVoices()} />
        <Meaning />
        <Promises s={s} cards={cards} />
        <JoinBand percent={percent} />
      </>
    );
  }

  const [categories, voices] = await Promise.all([getCategories(), getVoices()]);

  if (mode === "edit") {
    // Blocks of nine fill their rows exactly: one big card with four beside it, then a row of four.
    const tail = total % 9;
    const loose = tail >= 5 ? tail - 5 : tail;
    const gapWide = (4 - (loose % 4)) % 4;
    const gapNarrow = loose % 2;
    return (
      <>
        {hero}
        <section className="mx-auto max-w-[96rem] px-5 pt-20 sm:px-8 lg:px-10 lg:pt-28" aria-label="Every piece">
          <h2 className="wide mb-10 max-w-[18ch] text-[clamp(1.9rem,4.2vw,3.6rem)]">{total} pieces. No filler.</h2>
          <ul className="grid grid-flow-dense grid-cols-2 gap-x-5 gap-y-10 sm:gap-x-7 lg:grid-cols-4">
            {picks.map((p, i) => {
              const big = i % 9 === 0 && picks.length - i >= 5;
              return (
                <li key={p.id} className={big ? `col-span-2 lg:row-span-2 ${i % 18 === 9 ? "lg:col-start-3" : ""}` : ""}>
                  <ProductCard p={p} sizes={big ? "(min-width:1024px) 48vw, 95vw" : "(min-width:1024px) 24vw, 48vw"} eager={i < 3} />
                </li>
              );
            })}
            {gapWide > 0 && (
              <li className={`items-end rounded-md bg-lac p-[9%] text-dip lg:p-10 ${gapNarrow ? "flex" : "hidden lg:flex"} ${["", "", "lg:col-span-2", "lg:col-span-3"][gapWide]}`}>
                <Gable lines={["That's", "all"]} width={480} wall={130} roof={110} label="That's all" className="w-full max-w-[22rem]" />
              </li>
            )}
          </ul>
        </section>
        <Rooms categories={categories} title="Or go room by room" />
        <Voices items={voices} />
        <Meaning />
        <Promises s={s} cards={cards} />
        <JoinBand percent={percent} />
      </>
    );
  }

  const [facets, fresh, small] = await Promise.all([
    getFacets({}),
    listProducts({ sort: "new" }, 12),
    listProducts({ sort: "price-asc", stock: true }, 12),
  ]);
  const spotlight = picks.find((p) => p.id !== tagged?.id && p.images.length > 1) ?? picks[1] ?? picks[0];

  return (
    <>
      {hero}
      <Finder facets={facets} total={total} />
      <Rooms categories={categories} title="Walk the street" text="Every kind of piece has its own house. Go in wherever you like." />
      <section className="py-20 lg:py-28"><ProductRail title="New on the rail" items={fresh.items} href="/shop?sort=new" hrefLabel="All new pieces" /></section>
      <Spotlight p={spotlight} s={s} />
      <section className="py-20 lg:py-28"><ProductRail title="The ones we'd pick" items={picks.filter((p) => p.id !== spotlight.id).slice(0, 12)} href="/shop" /></section>
      <Voices items={voices} />
      <Meaning />
      <section className="pt-20 lg:pt-28"><ProductRail title="Small prices, same care" items={small.items} href="/shop?sort=price-asc" /></section>
      <Promises s={s} cards={cards} />
      <RecentlySeen />
      <JoinBand percent={percent} />
    </>
  );
}
