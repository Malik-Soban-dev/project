"use client";

import { useEffect, useRef, useState } from "react";

export type SelectOption = { value: string; label: string; disabled?: boolean };

/**
 * Form dropdown in site colours. A native <select> shows the browser's own
 * menu (blue on Chrome/Windows), so this mirrors the InlineSelect listbox
 * behind a field-styled trigger: bone panel, lac highlight, sindoor marker
 * on the current choice, full keyboard support.
 */
export function Select({ label, value, options, onChange, className, triggerClassName, panelAlign = "left", invalid, id, disabled }: {
  label: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  /** Classes for the wrapper (must include `relative` for the panel to anchor). Default: relative block w-full. */
  className?: string;
  /** Replaces the default field trigger styling (for compact custom sizes). */
  triggerClassName?: string;
  panelAlign?: "left" | "right";
  invalid?: boolean;
  id?: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLSpanElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const wasOpen = useRef(false);
  const typeBuffer = useRef("");
  const typeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const selected = options.findIndex((o) => o.value === value);
  const current = options[selected]?.label ?? options[0]?.label ?? "";
  const enabled = options.map((o, i) => (o.disabled ? -1 : i)).filter((i) => i >= 0);

  const focusOption = (i: number, scroll = false) => {
    setActive(i);
    const el = optionRefs.current[i];
    el?.focus({ preventScroll: true });
    if (scroll) el?.scrollIntoView({ block: "nearest" });
  };

  const openMenu = (fromEnd = false) => {
    const start = selected >= 0 && !options[selected].disabled ? selected : fromEnd ? enabled[enabled.length - 1] : enabled[0];
    setActive(start ?? 0);
    setOpen(true);
  };

  const close = (backToTrigger = false) => {
    setOpen(false);
    if (backToTrigger) triggerRef.current?.focus({ preventScroll: true });
  };

  const choose = (i: number) => {
    if (options[i].disabled) return;
    onChange(options[i].value);
    close(true);
  };

  const move = (dir: 1 | -1) => {
    if (!enabled.length) return;
    let i = active;
    for (let n = 0; n < options.length; n++) {
      i = (i + dir + options.length) % options.length;
      if (!options[i].disabled) return focusOption(i, true);
    }
  };

  const typeahead = (ch: string) => {
    typeBuffer.current += ch.toLowerCase();
    if (typeTimer.current) clearTimeout(typeTimer.current);
    typeTimer.current = setTimeout(() => (typeBuffer.current = ""), 500);
    for (let n = 1; n <= options.length; n++) {
      const i = (active + n) % options.length;
      if (!options[i].disabled && options[i].label.toLowerCase().startsWith(typeBuffer.current)) return focusOption(i, true);
    }
  };

  useEffect(() => {
    if (open && !wasOpen.current) focusOption(active, true);
    wasOpen.current = open;
    // Only on open transitions.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open) {
      if (e.key === "ArrowDown") { e.preventDefault(); openMenu(false); }
      if (e.key === "ArrowUp") { e.preventDefault(); openMenu(true); }
      return;
    }
    if (e.key === "Escape") { e.preventDefault(); close(true); }
    else if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
    else if (e.key === "Home") { e.preventDefault(); if (enabled[0] != null) focusOption(enabled[0], true); }
    else if (e.key === "End") { e.preventDefault(); if (enabled[enabled.length - 1] != null) focusOption(enabled[enabled.length - 1], true); }
    else if (e.key === "Tab") setOpen(false);
    else if (e.key.length === 1 && e.key !== " " && !e.metaKey && !e.ctrlKey && !e.altKey) typeahead(e.key);
  };

  const fieldLook = invalid
    ? "border-sindoor-deep bg-paper"
    : open
      ? "border-lac bg-paper shadow-[0_0_0_3px_color-mix(in_srgb,var(--color-lac)_16%,transparent)]"
      : "border-dip-deep bg-paper hover:border-lac-soft focus:border-lac focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--color-lac)_16%,transparent)]";

  return (
    <span ref={rootRef} className={className ?? "relative block w-full"} onKeyDown={onKeyDown}>
      <button
        type="button"
        id={id}
        ref={triggerRef}
        disabled={disabled}
        aria-label={`${label}: ${current}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => (open ? close() : openMenu())}
        className={`flex w-full cursor-pointer items-center justify-between gap-2 text-left focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 ${triggerClassName ?? `min-h-[3.1rem] rounded-[0.4rem] border-[1.5px] px-[0.9rem] py-[0.7rem] transition-[border-color,box-shadow] ${fieldLook}`}`}
      >
        <span aria-hidden className="min-w-0 flex-1 truncate">{current}</span>
        <svg aria-hidden viewBox="0 0 12 8" className={`w-3 shrink-0 text-lac-deep transition-transform duration-300 ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2"><path d="m1 1.500 5 5 5-5" /></svg>
      </button>
      {open && (
        <span
          role="listbox"
          aria-label={label}
          className={`fade-in absolute ${panelAlign === "right" ? "right-0" : "left-0"} top-full z-50 mt-1.5 block max-h-[17rem] w-max min-w-full max-w-[92vw] overflow-y-auto rounded-md bg-khadi p-1.5 text-left font-medium text-kohl shadow-[0_24px_44px_-16px_rgba(51,6,15,0.45)] ring-1 ring-lac/25`}
        >
          {options.map((o, i) => (
            <button
              key={`${o.value}-${i}`}
              type="button"
              role="option"
              aria-selected={i === selected}
              aria-disabled={o.disabled || undefined}
              disabled={o.disabled}
              ref={(el) => { optionRefs.current[i] = el; }}
              onClick={() => choose(i)}
              onMouseEnter={() => !o.disabled && setActive(i)}
              className={`flex w-full items-center gap-2 whitespace-nowrap rounded-[4px] px-3 py-2 text-left text-[0.95rem] leading-tight transition-colors ${o.disabled ? "cursor-not-allowed opacity-40" : "cursor-pointer"} ${i === active && !o.disabled ? "bg-lac text-khadi" : ""} ${i !== active && !o.disabled ? "hover:bg-lac/10" : ""} ${i === selected && i !== active ? "text-sindoor-deep" : ""}`}
            >
              <span aria-hidden className={`gable-mini h-2.5 w-2 shrink-0 ${i === selected ? "bg-sindoor" : "bg-transparent"}`} />
              <span>{o.label}</span>
            </button>
          ))}
        </span>
      )}
    </span>
  );
}
