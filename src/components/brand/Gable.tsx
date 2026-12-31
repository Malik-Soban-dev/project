import { useId } from "react";
import { house, markId, type HouseOptions } from "@/lib/gable";

type Props = HouseOptions & {
  lines: string[];
  className?: string;
  /** Set when the lettering is the only place the words appear. */
  label?: string;
  /** Where the mark sits when its box is a different shape. */
  align?: string;
};

/** Words drawn in the logo's own letterforms, under a roofline. */
export function Gable({ lines, className, label, align, ...opts }: Props) {
  const id = markId(lines, opts, useId());
  const g = house(lines, opts);
  return (
    <svg
      viewBox={`0 0 ${g.width} ${g.height}`}
      className={className}
      preserveAspectRatio={align}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    >
      <clipPath id={id}>
        <path d={g.clip} />
      </clipPath>
      <path
        d={g.d}
        fill="none"
        stroke="currentColor"
        strokeWidth={g.stroke}
        strokeMiterlimit={3}
        clipPath={`url(#${id})`}
      />
    </svg>
  );
}
