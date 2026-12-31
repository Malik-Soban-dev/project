"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { house, markId } from "@/lib/gable";

/**
 * A room's name. The letters stand short until the house is hovered or
 * focused, then grow to the full height of the logo.
 */
export function GableGrow({ text, className, rest = 0 }: { text: string; className?: string; rest?: number }) {
  const id = markId("grow", text, useId());
  const ref = useRef<SVGSVGElement>(null);
  const [k, setK] = useState(rest);
  const frame = useRef(0);
  const value = useRef(rest);

  const full = useMemo(() => house([text], { wall: 250 }), [text]);
  const g = useMemo(
    () => house([text], { width: full.width, wall: 250 - 110 * (1 - k), roof: (full.height - 250) * (0.55 + 0.45 * k) }),
    [text, full, k],
  );

  const run = useCallback((target: number) => {
    cancelAnimationFrame(frame.current);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let v = 0;
    const tick = () => {
      v = (v + (target - value.current) * 0.09) * 0.72;
      value.current += v;
      setK(value.current);
      if (Math.abs(target - value.current) > 0.002 || Math.abs(v) > 0.002) frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  }, []);

  useEffect(() => {
    const host = ref.current?.closest("[data-house]");
    if (!host) return;
    const on = () => run(1);
    const off = () => run(rest);
    host.addEventListener("pointerenter", on);
    host.addEventListener("pointerleave", off);
    host.addEventListener("focusin", on);
    host.addEventListener("focusout", off);
    return () => {
      cancelAnimationFrame(frame.current);
      host.removeEventListener("pointerenter", on);
      host.removeEventListener("pointerleave", off);
      host.removeEventListener("focusin", on);
      host.removeEventListener("focusout", off);
    };
  }, [run, rest]);

  const lift = full.height - g.height;
  return (
    <svg ref={ref} viewBox={`0 0 ${full.width} ${full.height}`} className={className} aria-hidden>
      <g transform={`translate(0 ${lift})`}>
        <clipPath id={id}>
          <path d={g.clip} />
        </clipPath>
        <path d={g.d} fill="none" stroke="currentColor" strokeWidth={g.stroke} strokeMiterlimit={3} clipPath={`url(#${id})`} />
      </g>
    </svg>
  );
}
