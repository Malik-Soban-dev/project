import type { ReactNode, SVGProps } from "react";

/** One weight, round corners and flat ends, to sit next to the lettering. */
type P = SVGProps<SVGSVGElement>;
const I = ({ children, ...p }: P & { children: ReactNode }) => (
  <svg
    viewBox="0 0 24 24"
    width="22"
    height="22"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinejoin="round"
    aria-hidden
    {...p}
  >
    {children}
  </svg>
);

export const BagIcon = (p: P) => <I {...p}><path d="M4 21V9.500L12 4l8 5.500V21Z" /><path d="M9 14.500a3 3 0 0 0 6 0" /></I>;
export const HeartIcon = ({ filled, ...p }: P & { filled?: boolean }) => (
  <I {...p} fill={filled ? "currentColor" : "none"}><path d="M12 20 4.600 12.600a4.700 4.700 0 0 1 0-6.700 4.700 4.700 0 0 1 6.700 0l.7.8.7-.8a4.700 4.700 0 0 1 6.700 0 4.700 4.700 0 0 1 0 6.700Z" /></I>
);
export const SearchIcon = (p: P) => <I {...p}><circle cx="10.500" cy="10.500" r="6.500" /><path d="m15.500 15.500 5.500 5.500" /></I>;
export const MenuIcon = (p: P) => <I {...p}><path d="M3 7.500h18M3 16.500h12" /></I>;
export const CloseIcon = (p: P) => <I {...p}><path d="m5 5 14 14M19 5 5 19" /></I>;
export const ArrowIcon = (p: P) => <I {...p}><path d="M3 12h17M14 6l6 6-6 6" /></I>;
export const ChevronIcon = (p: P) => <I {...p}><path d="m6 9 6 6 6-6" /></I>;
export const PlusIcon = (p: P) => <I {...p}><path d="M12 4v16M4 12h16" /></I>;
export const MinusIcon = (p: P) => <I {...p}><path d="M4 12h16" /></I>;
export const CheckIcon = (p: P) => <I {...p}><path d="m4 12.500 5.500 5.500L20 6.500" /></I>;
export const TruckIcon = (p: P) => <I {...p}><path d="M2 17V6h12v11M14 10h4.500L22 13.500V17H2" /><circle cx="7" cy="18" r="2" fill="currentColor" stroke="none" /><circle cx="17.500" cy="18" r="2" fill="currentColor" stroke="none" /></I>;
export const ReturnIcon = (p: P) => <I {...p}><path d="M8 5 4 9l4 4" /><path d="M4 9h10.500a5.500 5.500 0 0 1 0 11H8" /></I>;
export const CashIcon = (p: P) => <I {...p}><path d="M2.500 6.500h19v11h-19z" /><circle cx="12" cy="12" r="2.600" /></I>;
export const LockIcon = (p: P) => <I {...p}><path d="M5 11h14v9.500H5z" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></I>;
export const RulerIcon = (p: P) => <I {...p}><path d="M2.500 8h19v8h-19zM7 8v3.500M11.500 8v4.500M16 8v3.500" /></I>;
export const ChatIcon = (p: P) => <I {...p}><path d="M4 4.500h16v11.500h-9L6 20.500V16H4z" /></I>;
export const ShareIcon = (p: P) => <I {...p}><path d="M12 15V3.500M7.500 8 12 3.500 16.500 8M5 13v7.500h14V13" /></I>;
export const FilterIcon = (p: P) => <I {...p}><path d="M3 7h9M18 7h3M3 17h3M12 17h9" /><circle cx="15" cy="7" r="2.600" /><circle cx="9" cy="17" r="2.600" /></I>;
export const TrashIcon = (p: P) => <I {...p}><path d="M4 7h16M9 7V4h6v3M6 7l1 13.500h10L18 7" /></I>;
export const ZoomIcon = (p: P) => <I {...p}><circle cx="10.500" cy="10.500" r="6.500" /><path d="m15.500 15.500 5.500 5.500M10.500 7.500v6M7.500 10.500h6" /></I>;
export const TagIcon = (p: P) => <I {...p}><path d="M5 21V9.500L12 3l7 6.500V21Z" /><circle cx="12" cy="9" r="1.300" /></I>;
export const UserIcon = (p: P) => <I {...p}><circle cx="12" cy="8" r="4" /><path d="M4 21v-1.500a5.500 5.500 0 0 1 5.500-5.500h5a5.500 5.500 0 0 1 5.500 5.500V21" /></I>;
export const UploadIcon = (p: P) => <I {...p}><path d="M12 16V4M7 9l5-5 5 5M4 15v5.500h16V15" /></I>;
export const LinkIcon = (p: P) => <I {...p}><path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6" /></I>;

export function StarIcon({ fill = 1, ...p }: Omit<P, "fill"> & { fill?: number }) {
  const pct = `${Math.max(0, Math.min(1, fill)) * 100}%`;
  const d = "M12 2.800 14.800 8.700l6.500.9-4.700 4.500 1.100 6.400L12 17.400l-5.700 3.100 1.100-6.400L2.700 9.600l6.500-.9Z";
  return (
    <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden {...p}>
      <path d={d} fill="currentColor" opacity="0.22" />
      <path d={d} fill="currentColor" style={{ clipPath: `inset(0 calc(100% - ${pct}) 0 0)` }} />
    </svg>
  );
}

export function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span className={`inline-flex gap-0.5 ${className ?? ""}`} role="img" aria-label={`${value.toFixed(1)} out of 5`}>
      {[0, 1, 2, 3, 4].map((i) => (
        <StarIcon key={i} fill={value - i} />
      ))}
    </span>
  );
}
