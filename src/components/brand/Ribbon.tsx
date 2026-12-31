import { useId } from "react";

/**
 * A satin ribbon knot tied through an eyelet: two shaded loops, a lit centre
 * knot and notched tails, drawn so it reads as something dimensional sitting
 * on top of whatever hangs from the ribbon. Pair with the `ribbon` utility
 * (vertical) or `ribbon-x` (horizontal) for the band itself.
 */
export function RibbonKnot({ className = "" }: { className?: string }) {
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
