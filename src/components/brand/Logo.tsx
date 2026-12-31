import { useId } from "react";
import { markId } from "@/lib/gable";

/** The AASRA swing tag, redrawn as vector from the original artwork. The eyelet is a real hole. */
export function LogoTag({ className, title = "AASRA" }: { className?: string; title?: string }) {
  const id = markId("logo", className, useId());
  return (
    <svg viewBox="112 54 365 420" className={className} role="img" aria-label={title}>
      <mask id={id}>
        <rect x="100" y="40" width="400" height="450" fill="#fff" />
        <circle cx="294.5" cy="96" r="11.5" fill="#000" />
      </mask>
      <g mask={`url(#${id})`}>
        <path
          fill="#F4EDE0"
          d="M269 69Q294.500 47 320 69L449 192Q475 217 475 250V455Q475 472 458 472H131Q114 472 114 455V250Q114 217 140 192Z"
        />
        <g fill="none" stroke="#2D2B29" strokeWidth="20" strokeMiterlimit="3">
          <path d="M136 462V247Q136 228 150 214.500L171 194.400V462M136 346L171 335" />
          <path d="M204 462V182Q204 163 217 150.500L238 130.300V462M204 316L238 305" />
          <path d="M351 462V130.400L373 151.500Q386 163.800 386 183V262Q386 276 378 286L370 296L378 304Q386 312 386 326V462M351 296H372" />
          <path d="M418 462V194.400L442 217.500Q456 230.800 456 250V462M418 335L456 347" />
          <path
            strokeWidth="21"
            d="M316.500 238V105Q316.500 83 294.500 83Q272.500 83 272.500 105V226Q272.500 240 280 251L309 298Q316.500 310 316.500 326V430Q316.500 452 294.500 452Q272.500 452 272.500 430V306"
          />
        </g>
        <path fill="#2D2B29" d="M268 92H321V131H306Q306 119.500 294.500 119.500T283 131H268Z" />
      </g>
    </svg>
  );
}

/** Tag plus the ruled FASHION line, as in the supplied logo. */
export function LogoLockup({ className }: { className?: string }) {
  return (
    <span className={`inline-flex flex-col items-center gap-3 ${className ?? ""}`}>
      <LogoTag className="w-full" title="AASRA Fashion" />
      <span aria-hidden className="flex w-full items-center gap-2.5 text-[0.7rem] font-medium">
        <span className="h-px flex-1 bg-current" />
        <span className="-mr-[0.42em] tracking-[0.42em]">FASHION</span>
        <span className="h-px flex-1 bg-current" />
      </span>
    </span>
  );
}
