import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Gable } from "@/components/brand/Gable";
import { LogoLockup } from "@/components/brand/Logo";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Our story", description: "Aasra means shelter. This is what that means for the clothes we choose." };

export default async function StoryPage() {
  const s = await getSettings();
  return (
    <>
      <section className="-mt-16 grid lg:min-h-[calc(100svh-var(--top,2.25rem))] lg:grid-cols-2">
        <div className="flex flex-col justify-end bg-dip px-5 pt-36 sm:px-8 lg:px-10">
          <h1><Gable lines={["Lean", "on it"]} width={620} wall={210} roof={190} align="xMinYMax meet" label="Lean on it" className="w-full max-w-[44rem] text-lac" /></h1>
        </div>
        <div className="relative min-h-[110vw] bg-lac sm:min-h-[70vw] lg:min-h-0">
          <Image src="/images/campaign-man.jpg" alt="A man in a loose bone linen shirt and pale blue trousers against a deep red wall" fill priority sizes="(min-width:1024px) 50vw, 100vw" className="object-cover object-[50%_40%]" />
        </div>
      </section>

      <section className="mx-auto grid max-w-[96rem] gap-x-20 gap-y-10 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_1.3fr] lg:px-10 lg:py-32">
        <p className="flex flex-col text-lac" aria-hidden>
          <span dir="rtl" lang="ur" className="self-start pb-8 text-[clamp(4rem,9vw,8rem)] leading-[2.35]" style={{ fontFamily: "var(--font-urdu)" }}>آسرا</span>
          <span lang="hi" className="text-[clamp(4rem,9vw,8rem)] font-semibold leading-none" style={{ fontFamily: "var(--font-hindi)" }}>आसरा</span>
        </p>
        <div className="max-w-[58ch] space-y-6 text-[1.2rem] leading-relaxed">
          <h2 className="wide text-[clamp(1.8rem,3.6vw,3rem)]">The word came first</h2>
          <p>Aasra is an Urdu and Hindi word for shelter. It can be a roof. It can also be a person, a habit or a hope, anything you put your weight on and trust to hold.</p>
          <p>Clothes do that job more often than they get credit for. There&apos;s the coat you wear to the hard conversation, the shirt you pack because you know how you feel in it, and the jumper you put on when you get home and nobody else is allowed to borrow.</p>
          <p>We look for pieces like that. If something is only good in the photo, we leave it out.</p>
        </div>
      </section>

      <section className="on-lac overflow-hidden bg-lac text-khadi">
        <div className="mx-auto grid max-w-[96rem] items-center gap-x-16 gap-y-12 px-5 py-20 sm:px-8 lg:grid-cols-[1.2fr_1fr] lg:px-10 lg:py-28">
          <div className="gable-wide relative aspect-[100/72] overflow-hidden"><Image src="/images/thread-tag.jpg" alt="Hands tying a red thread through the eyelet of a bone-coloured swing tag" fill sizes="(min-width:1024px) 50vw, 95vw" className="object-cover" /></div>
          <div>
            <h2 className="wide text-[clamp(1.7rem,3.2vw,2.7rem)]">Why everything hangs from a red thread</h2>
            <p className="mt-5 max-w-[48ch] text-[1.12rem] leading-relaxed text-dip">Our logo is a swing tag cut in the shape of a house. The thread that holds it is red because across South Asia a red thread tied at the wrist is a wish for protection. You&apos;ll find it all over the shop: holding up the prices, marking how far your parcel has come and tying the box when it lands.</p>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-[96rem] items-center gap-x-20 gap-y-12 px-5 py-20 sm:px-8 lg:grid-cols-[1.1fr_1fr] lg:px-10 lg:py-32">
        <div>
          <h2 className="wide text-[clamp(1.7rem,3.2vw,2.7rem)]">What we hold ourselves to</h2>
          <dl className="mt-8 space-y-7">
            {[
              ["Honest dates", "The delivery dates you see are worked out from how long things really take. No countdown clocks that start again when you refresh."],
              ["Honest stock", "If it says three left, there are three left. If we don't say anything, you have time."],
              ["Honest reviews", "Only people who bought a piece can review it, and the three-star ones stay up."],
              ["An easy way back", `${s.returnsDays} days to return anything you haven't worn, for a refund or a different size.`],
            ].map(([t, b]) => <div key={t}><dt className="semiwide text-xl font-semibold">{t}</dt><dd className="mt-1 max-w-[52ch] text-[1.08rem] leading-relaxed">{b}</dd></div>)}
          </dl>
          <Link href="/shop" className="btn btn-lac mt-10">See the pieces</Link>
        </div>
        <div className="relative mx-auto w-full max-w-[30rem]">
          <div className="gable-tall relative aspect-[4/5] overflow-hidden"><Image src="/images/folded-stack.jpg" alt="A stack of folded wool, cotton and linen in deep red, pale blue and bone" fill sizes="(min-width:1024px) 30rem, 90vw" className="object-cover" /></div>
          <LogoLockup className="absolute -bottom-10 -left-3 w-28 sm:-left-12 sm:w-36" />
        </div>
      </section>
    </>
  );
}
