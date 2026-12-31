import type { Metadata } from "next";
import { Gable } from "@/components/brand/Gable";
import { FitQuestions } from "@/components/store/FitFinder";
import { BODY_CHART } from "@/lib/sizes";

export const metadata: Metadata = { title: "Size guide", description: "Find your AASRA size from your height and weight, or measure yourself against the chart." };

const HOW = [
  { t: "Bust or chest", b: "Wrap the tape around the fullest part, under your arms and level across your back." },
  { t: "Waist", b: "Find the narrowest part, usually just above your belly button. Breathe out and keep a finger under the tape." },
  { t: "Hip", b: "Stand with your feet together and measure around the widest part." },
];

export default function SizeGuidePage() {
  return (
    <div className="mx-auto max-w-[96rem] px-5 pb-24 pt-16 sm:px-8 lg:px-10 lg:pt-24">
      <div className="grid gap-x-20 gap-y-12 lg:grid-cols-[1fr_1.2fr]">
        <div>
          <Gable lines={["Your", "size"]} width={460} wall={150} roof={130} className="w-full max-w-[21rem] text-lac" />
          <h1 className="wide mt-8 text-[clamp(1.8rem,3.4vw,2.8rem)]">Find your size without a tape measure</h1>
          <p className="mt-4 max-w-[46ch] text-lg">Two sliders and two questions. We&apos;ll remember the answer on this device and point out your size on every piece.</p>
        </div>
        <div className="rounded-lg bg-paper p-5 sm:p-8"><FitQuestions /></div>
      </div>

      <div className="mt-24 grid gap-x-16 gap-y-14 lg:grid-cols-2">
        {(["women", "men"] as const).map((who) => (
          <section key={who} aria-label={`${who}'s measurements`}>
            <h2 className="wide mb-4 text-2xl">{who === "women" ? "Women" : "Men"}</h2>
            <div className="overflow-x-auto">
              <table className="tnum w-full min-w-[22rem] text-left">
                <thead><tr className="border-b-2 border-lac">{BODY_CHART[who].head.map((h) => <th key={h} scope="col" className="py-3 pr-4 font-semibold">{h}</th>)}</tr></thead>
                <tbody>
                  {BODY_CHART[who].rows.map(([size, ...cm]) => (
                    <tr key={size} className="border-b border-dip"><th scope="row" className="py-3 pr-4 text-lg font-bold">{size}</th>{cm.map((n, i) => <td key={i} className="py-3 pr-4">{n} cm <span className="block text-lac-soft sm:inline"><span className="hidden sm:inline">/ </span>{Math.round(n / 2.54)} in</span></td>)}</tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ))}
      </div>

      <section className="mt-24" aria-label="How to measure">
        <h2 className="wide text-[clamp(1.6rem,3vw,2.4rem)]">If you do have a tape measure</h2>
        <dl className="mt-8 grid gap-x-12 gap-y-8 md:grid-cols-3">
          {HOW.map((h) => <div key={h.t} className="border-t-2 border-sindoor pt-4"><dt className="semiwide text-xl font-semibold">{h.t}</dt><dd className="mt-2 max-w-[40ch] leading-relaxed">{h.b}</dd></div>)}
        </dl>
      </section>
    </div>
  );
}
