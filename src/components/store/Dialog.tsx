"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { CloseIcon } from "@/components/brand/icons";

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  /** right: side panel. bottom: sheet on phones, centred card on desktop. top: search. */
  side?: "right" | "left" | "bottom" | "top";
  className?: string;
  hideHeader?: boolean;
  children: ReactNode;
};

/** Native <dialog>, so focus trapping, Escape and the backdrop come from the browser. */
export function Dialog({ open, onClose, title, side = "right", className = "", hideHeader, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
      el.querySelector<HTMLElement>("[data-panel]")?.focus({ preventScroll: true });
      document.documentElement.style.overflow = "hidden";
    }
    if (!open && el.open) el.close();
    return () => {
      if (open) document.documentElement.style.overflow = "";
    };
  }, [open]);

  const place = {
    right: "ml-auto mr-0 my-0 h-dvh max-h-dvh w-full max-w-[29rem] panel-in",
    left: "mr-auto ml-0 my-0 h-dvh max-h-dvh w-full max-w-[25rem] fade-in",
    bottom:
      "mx-auto mb-0 mt-auto w-full max-w-full max-h-[92dvh] rounded-t-xl sheet-in sm:my-auto sm:max-w-[34rem] sm:rounded-xl",
    top: "mx-auto mt-0 mb-auto w-full max-w-full max-h-dvh fade-in",
  }[side];

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onClose={onClose}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className={`m-0 overflow-hidden bg-mist p-0 text-lac-deep outline-none backdrop:bg-lac-deep/55 ${place} ${className}`}
    >
      {open && (
        <div data-panel tabIndex={-1} className="flex h-full max-h-[inherit] flex-col outline-none">
          {!hideHeader && (
            <div className="flex items-center justify-between gap-4 px-5 pb-3 pt-5 sm:px-6">
              <h2 className="wide text-xl">{title}</h2>
              <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 grid size-11 place-items-center rounded-md hover:bg-dip/60">
                <CloseIcon />
              </button>
            </div>
          )}
          {children}
        </div>
      )}
    </dialog>
  );
}
