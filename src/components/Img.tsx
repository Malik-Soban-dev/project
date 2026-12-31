"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { wordmarkLines } from "@/lib/gable";
import { isVideo, sized, srcSet } from "@/lib/img";
import { Gable } from "./brand/Gable";

type Props = {
  src: string | null | undefined;
  alt: string;
  /** Drawn in AASRA lettering when the photo is missing or the supplier's link has died. */
  label: string;
  sizes?: string;
  className?: string;
  style?: CSSProperties;
  eager?: boolean;
};

export function Img({ src, alt, label, sizes = "50vw", className = "", style, eager }: Props) {
  const [broken, setBroken] = useState(false);
  const ref = useRef<HTMLImageElement>(null);

  useEffect(() => {
    setBroken(false);
    const el = ref.current;
    // A photo can fail before React attaches its error handler.
    if (el && el.complete && el.naturalWidth === 0 && el.currentSrc) setBroken(true);
  }, [src]);

  if (!src || broken) {
    return (
      <span className={`flex items-end justify-center bg-lac p-[12%] text-dip ${className}`} style={style} role="img" aria-label={alt || label}>
        <Gable lines={wordmarkLines(label)} width={420} wall={170} className="max-h-full w-full" />
      </span>
    );
  }
  if (isVideo(src)) {
    // Shows the first frame wherever a still photo was expected.
    return <video src={`${src}#t=0.1`} muted playsInline preload="metadata" aria-label={alt || label} className={className} style={style} />;
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={ref}
      src={sized(src, 828)}
      srcSet={srcSet(src)}
      sizes={sizes}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : undefined}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setBroken(true)}
      className={className}
      style={style}
    />
  );
}
