"use client";

/** A real <select> that reads as part of the sentence, underlined with the thread. */
export function InlineSelect({ label, value, options, onChange }: {
  label: string;
  value: string;
  options: { value: string; label: string; disabled?: boolean }[];
  onChange: (value: string) => void;
}) {
  const current = options.find((o) => o.value === value)?.label ?? options[0]?.label ?? "";
  return (
    <span className="relative inline-grid max-w-full align-baseline focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-sindoor">
      <span aria-hidden className="col-start-1 row-start-1 inline-flex max-w-full items-baseline gap-[0.18em] border-b-[0.07em] border-sindoor">
        <span className="truncate text-sindoor-deep">{current}</span>
        <svg viewBox="0 0 12 8" className="w-[0.38em] shrink-0 self-center text-sindoor-deep" fill="none" stroke="currentColor" strokeWidth="2"><path d="m1 1.500 5 5 5-5" /></svg>
      </span>
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 size-full cursor-pointer text-lg opacity-0">
        {options.map((o) => <option key={o.value} value={o.value} disabled={o.disabled}>{o.label}</option>)}
      </select>
    </span>
  );
}
