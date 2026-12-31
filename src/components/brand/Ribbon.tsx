import { useId } from "react";

/**
 * How the ribbon is tied depends on what it holds, so the eye can tell them
 * apart at a glance:
 * - `bow`   — the full bow with loops and tails. The brand signature, used
 *             where the logo hangs (header, admin) and, in the pale-blue
 *             `dip` colourway, on product cards.
 * - `knot`  — a tight wrapped knot with short tails. For prices and parcels:
 *             the hero tag, chapter deals, the buy box, the order card and
 *             the testimonial swing tags. All in the site sindoor.
 * Both share the same satin shading. Pair with the `rope` utility
 * (vertical) or `rope-x` (horizontal) for the cord itself, and
 * `rope-dip` for the matching product colourway.
 */
export function RibbonKnot({ className = "", variant = "bow", dip = false }: { className?: string; variant?: "bow" | "knot"; dip?: boolean }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const grad = { l: `hk${uid}l`, r: `hk${uid}r`, k: `hk${uid}k`, t: `hk${uid}t` };
  const fold = dip ? "#547080" : "#7e1808";
  const PAL = dip
    ? { l: ["#d7e5ee", "#a9c2d4", "#7e9ab0"], r: ["#c3d5e2", "#93aec2", "#6d87a0"], k: ["#e2edf4", "#aec6d8", "#7e9ab0"], t: ["#a9c2d4", "#6d87a0"] }
    : { l: ["#ff8a63", "#e8492a", "#b92c14"], r: ["#f26a48", "#cf3a1c", "#9c2110"], k: ["#ff9a76", "#e04a2a", "#a82410"], t: ["#d63d20", "#8f1d0c"] };
  return (
    <svg aria-hidden viewBox="0 0 96 72" className={className} fill="none">
      <defs>
        <linearGradient id={grad.l} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={PAL.l[0]} /><stop offset="0.45" stopColor={PAL.l[1]} /><stop offset="1" stopColor={PAL.l[2]} />
        </linearGradient>
        <linearGradient id={grad.r} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={PAL.r[0]} /><stop offset="0.5" stopColor={PAL.r[1]} /><stop offset="1" stopColor={PAL.r[2]} />
        </linearGradient>
        <linearGradient id={grad.k} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={PAL.k[0]} /><stop offset="0.5" stopColor={PAL.k[1]} /><stop offset="1" stopColor={PAL.k[2]} />
        </linearGradient>
        <linearGradient id={grad.t} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={PAL.t[0]} /><stop offset="1" stopColor={PAL.t[1]} />
        </linearGradient>
      </defs>
      {variant === "bow" && (
        <>
          {/* tails, hanging below the knot with a notched end */}
          <path d="M44 40L27 66L35 62L38 69L47 45Z" fill={`url(#${grad.t})`} />
          <path d="M52 40L69 66L61 62L58 69L49 45Z" fill={`url(#${grad.t})`} />
          {/* loops */}
          <path d="M48 34C39 16 19 11 10 21C1 31 9 47 24 47C36 47 44 42 48 34Z" fill={`url(#${grad.l})`} />
          <path d="M48 34C57 16 77 11 86 21C95 31 87 47 72 47C60 47 52 42 48 34Z" fill={`url(#${grad.r})`} />
          {/* folds where the loops dive into the knot */}
          <path d="M48 34C43 25 30 20 21 25C31 30 40 33 48 34Z" fill={fold} opacity="0.45" />
          <path d="M48 34C53 25 66 20 75 25C65 30 56 33 48 34Z" fill={fold} opacity="0.5" />
          <path d="M48 34L40 27v14Z" fill={fold} opacity="0.35" />
          <path d="M48 34L56 27v14Z" fill={fold} opacity="0.4" />
          {/* satin sheen along the top of each loop */}
          <path d="M19 24C27 17 39 19 44 28" stroke="#fff" strokeOpacity="0.55" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M77 24C69 17 57 19 52 28" stroke="#fff" strokeOpacity="0.45" strokeWidth="2.5" strokeLinecap="round" />
          {/* the knot itself */}
          <rect x="39" y="23" width="18" height="21" rx="6" fill={`url(#${grad.k})`} />
          <rect x="42.5" y="26" width="3.5" height="15" rx="1.75" fill="#fff" opacity="0.35" />
        </>
      )}
      {variant === "knot" && (
        <>
          {/* the band arriving from above, behind the knot */}
          <rect x="41" y="0" width="14" height="36" fill={`url(#${grad.k})`} />
          {/* short tails, pulled tight */}
          <path d="M44 36L24 63L32.5 59.5L36 67L47 41Z" fill={`url(#${grad.t})`} />
          <path d="M52 36L72 63L63.5 59.5L60 67L49 41Z" fill={`url(#${grad.t})`} />
          {/* the wrapped knot body */}
          <ellipse cx="48" cy="30" rx="16.5" ry="12.5" transform="rotate(-8 48 30)" fill={`url(#${grad.k})`} />
          {/* wraps around it */}
          <path d="M35 25C43 21 53 21 61 25" stroke={fold} strokeOpacity="0.5" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M33.5 31C42 27 54 27 62.5 31" stroke={fold} strokeOpacity="0.5" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M35.5 37C43 33.5 53 33.5 60.5 37" stroke={fold} strokeOpacity="0.35" strokeWidth="2.6" strokeLinecap="round" />
          {/* sheen across the top wrap */}
          <path d="M38 21.5C44 18.5 52 18.5 57 21" stroke="#fff" strokeOpacity="0.55" strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}
