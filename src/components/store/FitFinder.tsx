"use client";

import { useEffect, useState } from "react";
import { Gable } from "@/components/brand/Gable";
import { closestSize, estimateSize, type FitAnswers } from "@/lib/sizes";
import { Dialog } from "./Dialog";
import { useStore } from "./StoreProvider";

const DEFAULTS: FitAnswers = { heightCm: 168, weightKg: 64, body: "women", feel: "regular" };

function Choice<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <fieldset>
      <legend className="mb-1.5 font-semibold">{label}</legend>
      <div className="flex gap-1.5">
        {options.map(([v, text]) => (
          <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)} className={`min-h-11 flex-1 rounded-md border-[1.5px] px-2 font-medium transition-colors ${value === v ? "border-lac bg-lac text-khadi" : "border-dip-deep hover:border-lac"}`}>
            {text}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

const feetInches = (cm: number) => {
  const total = Math.round(cm / 2.54);
  return `${Math.floor(total / 12)} ft ${total % 12} in`;
};

export function FitQuestions({ runs = "true", available, department, onUse, cta }: {
  runs?: string;
  available?: string[];
  department?: string;
  onUse?: (size: string) => void;
  cta?: (size: string) => string;
}) {
  const { profile, setProfile } = useStore();
  const [a, setA] = useState<FitAnswers>(DEFAULTS);
  const [imperial, setImperial] = useState(false);

  useEffect(() => {
    if (profile) setA(profile);
    else if (department === "men") setA({ heightCm: 178, weightKg: 78, body: "men", feel: "regular" });
    try {
      setImperial(/^en-(US|LR)/.test(navigator.language));
    } catch {
      /* metric is a fine default */
    }
  }, [profile, department]);

  const ideal = estimateSize(a, runs);
  const size = available ? closestSize(ideal, available) : ideal;
  const set = (patch: Partial<FitAnswers>) => setA((p) => ({ ...p, ...patch }));

  return (
    <div className="grid gap-6 sm:grid-cols-[1fr_10rem] sm:gap-8">
      <div className="space-y-5">
        <Choice label="Clothes usually cut for" value={a.body} onChange={(body) => set({ body })} options={[["women", "Women"], ["men", "Men"]]} />
        <div>
          <div className="mb-1 flex items-baseline justify-between">
            <label htmlFor="fit-h" className="font-semibold">Height</label>
            <output className="tnum semiwide text-lg font-semibold">{imperial ? feetInches(a.heightCm) : `${a.heightCm} cm`}</output>
          </div>
          <input id="fit-h" type="range" min={140} max={205} value={a.heightCm} onChange={(e) => set({ heightCm: +e.target.value })} className="h-8 w-full accent-lac" />
        </div>
        <div>
          <div className="mb-1 flex items-baseline justify-between">
            <label htmlFor="fit-w" className="font-semibold">Weight</label>
            <output className="tnum semiwide text-lg font-semibold">{imperial ? `${Math.round(a.weightKg * 2.2046)} lb` : `${a.weightKg} kg`}</output>
          </div>
          <input id="fit-w" type="range" min={38} max={150} value={a.weightKg} onChange={(e) => set({ weightKg: +e.target.value })} className="h-8 w-full accent-lac" />
        </div>
        <Choice label="I like clothes to sit" value={a.feel} onChange={(feel) => set({ feel })} options={[["close", "Close"], ["regular", "Regular"], ["relaxed", "Loose"]]} />
        <button type="button" className="link min-h-9 text-[0.92rem]" onClick={() => setImperial((v) => !v)}>{imperial ? "Use cm and kg" : "Use feet and pounds"}</button>
      </div>

      <div className="flex flex-col items-center justify-end rounded-md bg-lac px-4 pb-5 pt-6 text-khadi">
        {size ? (
          <>
            <Gable lines={[size]} wall={250} roof={90} width={size.length === 1 ? 210 : size.length === 2 ? 270 : 330} className="h-32 text-dip sm:h-40" label={size} />
            <p className="mt-4 text-center" aria-live="polite">We&apos;d put you in <strong>{size}</strong></p>
            {runs !== "true" && <p className="mt-1 text-center text-[0.9rem] text-dip">This one runs {runs}, so we adjusted for it.</p>}
          </>
        ) : (
          <p className="text-center">This piece uses its own sizing. Check the measurements instead.</p>
        )}
      </div>

      {size && (
        <div className="sm:col-span-2">
          <button
            type="button"
            className="btn btn-lac w-full"
            onClick={() => {
              setProfile(a);
              onUse?.(size);
            }}
          >
            {cta ? cta(size) : `Remember ${size} as my size`}
          </button>
          <p className="mt-2 text-center text-[0.9rem] text-lac-soft">Saved on this device only, so every piece can show your size.</p>
        </div>
      )}
    </div>
  );
}

export function FitFinder({ open, onClose, ...rest }: { open: boolean; onClose: () => void; runs?: string; available?: string[]; department?: string; onUse: (size: string) => void }) {
  return (
    <Dialog open={open} onClose={onClose} title="Find my size" side="bottom">
      <div className="overflow-y-auto px-5 pb-6 sm:px-6">
        <FitQuestions {...rest} cta={(z) => `Pick ${z} for me`} />
      </div>
    </Dialog>
  );
}
