"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Gable } from "@/components/brand/Gable";
import { ArrowIcon, CloseIcon, ZoomIcon } from "@/components/brand/icons";
import { Img } from "@/components/Img";
import { Dialog } from "@/components/store/Dialog";
import { FIT_LABEL } from "@/lib/store-config";
import { useProduct } from "./ProductProvider";

type Tile =
  | { kind: "photo"; url: string; alt: string; index: number }
  | { kind: "crop"; url: string; alt: string; index: number; origin: string; scale: number }
  | { kind: "video"; url: string }
  | { kind: "mark" }
  | { kind: "fact"; title: string; body: string };

/**
 * Suppliers often send one photo. This builds a full gallery from whatever
 * exists: real photos first, then close-ups cut from them, the piece's own
 * lettering, and a fabric card.
 */
function useTiles() {
  const { p, color } = useProduct();
  return useMemo(() => {
    const tagged = p.images.filter((i) => i.color === color);
    const photos = tagged.length ? [...tagged, ...p.images.filter((i) => !i.color)] : p.images;
    const shownColor = tagged.length ? color : p.images[0]?.color;
    const tiles: Tile[] = photos.map((i, index) => ({ kind: "photo", url: i.url, alt: i.alt || `${p.title}, view ${index + 1}`, index }));
    p.videos.slice(0, 2).forEach((url, i) => tiles.splice(1 + i * 2, 0, { kind: "video", url }));
    if (photos.length === 1) {
      tiles.push({ kind: "crop", url: photos[0].url, alt: `${p.title}, close up`, index: 0, origin: "50% 30%", scale: 2.1 });
    }
    tiles.splice(Math.min(2, tiles.length), 0, { kind: "mark" });
    if (photos.length === 1) {
      tiles.push({ kind: "crop", url: photos[0].url, alt: `${p.title}, lower detail`, index: 0, origin: "50% 78%", scale: 1.75 });
    }
    if ((tiles.length - 3) % 2 !== 0 || tiles.length === 3) {
      tiles.push(
        p.material
          ? { kind: "fact", title: p.material, body: p.care || FIT_LABEL[p.fit] || "" }
          : { kind: "fact", title: FIT_LABEL[p.fit] ?? "True to size", body: p.fitNote || "Take the size you usually wear." },
      );
    }
    return { tiles, photos, mismatch: Boolean(color && shownColor && shownColor !== color), shownColor };
  }, [p, color]);
}

/** Plays quietly on a loop, with a button to stop it. Stays still for people who asked for less motion. */
function VideoTile({ url, className }: { url: string; className: string }) {
  const { p } = useProduct();
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) ref.current?.play().catch(() => undefined);
  }, []);
  return (
    <div className={`overflow-hidden bg-dip/70 ${className}`}>
      <video ref={ref} src={url} muted loop playsInline preload="metadata" aria-label={`${p.title}, video`} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} className="size-full object-cover" />
      <button type="button" onClick={() => (playing ? ref.current?.pause() : void ref.current?.play())} className="absolute bottom-3 left-3 min-h-10 rounded-md bg-khadi/90 px-3 text-[0.9rem] font-semibold text-kohl">{playing ? "Pause" : "Play"}</button>
    </div>
  );
}

function TileView({ tile, sizes, eager, className = "" }: { tile: Tile; sizes: string; eager?: boolean; className?: string }) {
  const { p } = useProduct();
  if (tile.kind === "video") return <VideoTile url={tile.url} className={`relative ${className}`} />;
  if (tile.kind === "mark") {
    return (
      <div className={`flex items-end bg-lac p-[11%] text-dip ${className}`}>
        <Gable lines={p.lettering} width={460} wall={[0, 400, 210, 140][p.lettering.length] ?? 120} roof={150} align="xMidYMax meet" className="size-full" />
      </div>
    );
  }
  if (tile.kind === "fact") {
    const long = tile.title.length > 60;
    return (
      <div className={`flex flex-col justify-between bg-khadi p-[9%] text-kohl ${className}`}>
        <p className={`wide ${long ? "text-xl" : "text-[clamp(1.35rem,2vw,1.9rem)]"}`}>{tile.title}</p>
        <p className="mt-6 max-w-[30ch] text-[0.98rem]">{tile.body}</p>
      </div>
    );
  }
  return (
    <div className={`overflow-hidden bg-dip/70 ${className}`}>
      <Img
        src={tile.url}
        alt={tile.alt}
        label={p.lettering.join(" ")}
        sizes={tile.kind === "crop" ? "(min-width:1024px) 62vw, 200vw" : sizes}
        eager={eager}
        className="sink size-full object-cover"
        style={tile.kind === "crop" ? { scale: String(tile.scale), transformOrigin: tile.origin } : undefined}
      />
    </div>
  );
}

export function Gallery() {
  const { p, color } = useProduct();
  const { tiles, photos, mismatch, shownColor } = useTiles();
  const [zoom, setZoom] = useState<number | null>(null);
  const [slide, setSlide] = useState(0);
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    track.current?.scrollTo({ left: 0 });
    setSlide(0);
  }, [color]);

  useEffect(() => {
    if (zoom === null) return;
    const on = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") setZoom((z) => ((z ?? 0) + 1) % photos.length);
      if (e.key === "ArrowLeft") setZoom((z) => ((z ?? 0) - 1 + photos.length) % photos.length);
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [zoom, photos.length]);

  const wrap = (tile: Tile, i: number, node: React.ReactNode, className: string) =>
    tile.kind === "photo" || tile.kind === "crop" ? (
      <button key={i} type="button" onClick={() => setZoom(tile.index)} aria-label={`Enlarge: ${tile.alt}`} className={`group relative block cursor-zoom-in text-left ${className}`}>
        {node}
        <span aria-hidden className="absolute bottom-3 right-3 grid size-10 place-items-center rounded-md bg-khadi/90 text-kohl opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"><ZoomIcon width={18} /></span>
      </button>
    ) : (
      <div key={i} className={className}>{node}</div>
    );

  const [main, side1, side2, ...rest] = tiles;

  return (
    <div>
      {/* Desktop: the whole piece, a close look and its name, all above the fold. */}
      <div className="hidden gap-3 lg:grid lg:grid-cols-[2fr_1fr] lg:grid-rows-2">
        {main && wrap(main, 0, <TileView tile={main} sizes="(min-width:1024px) 40vw, 100vw" eager className="gable-card aspect-[100/126] w-full" />, "row-span-2")}
        {side1 && wrap(side1, 1, <TileView tile={side1} sizes="(min-width:1024px) 30vw, 100vw" className="!absolute inset-0" />, "relative min-h-0")}
        {side2 && wrap(side2, 2, <TileView tile={side2} sizes="(min-width:1024px) 30vw, 100vw" className="!absolute inset-0" />, "relative min-h-0")}
      </div>
      {rest.length > 0 && (
        <div className="mt-3 hidden grid-cols-2 gap-3 lg:grid">
          {rest.map((t, i) => wrap(t, i + 3, <TileView tile={t} sizes="(min-width:1024px) 28vw, 100vw" className="aspect-[4/5] w-full" />, "block w-full"))}
        </div>
      )}

      {/* Phone: swipe, with a thread that shows how far along you are. */}
      <div className="lg:hidden">
        <div
          ref={track}
          className="rail-scroll snap-mandatory"
          onScroll={(e) => {
            const el = e.currentTarget;
            setSlide(Math.round(el.scrollLeft / (el.firstElementChild?.clientWidth || 1)));
          }}
        >
          {tiles.map((t, i) => wrap(t, i, <TileView tile={t} sizes="100vw" eager={i === 0} className={`h-[min(122vw,56svh)] w-full ${i === 0 ? "gable-card" : ""}`} />, "w-[88%] shrink-0 snap-center px-1 first:pl-3 last:pr-3 xs:w-[84%]"))}
        </div>
        <div className="mx-5 mt-3 flex items-center gap-3" aria-hidden>
          <span className="relative h-[2px] flex-1 bg-dip-deep/50">
            <span className="absolute top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-sindoor transition-[left] duration-300" style={{ width: `${100 / tiles.length}%`, left: `${(slide * 100) / tiles.length}%` }} />
          </span>
          <span className="tnum text-[0.88rem] text-lac-soft">{Math.min(slide + 1, tiles.length)} of {tiles.length}</span>
        </div>
      </div>
      {mismatch && <p className="px-5 pt-3 text-[0.95rem] text-lac-soft lg:px-0">Photographed in {shownColor}. You&apos;ve picked {color}.</p>}

      <Dialog open={zoom !== null} onClose={() => setZoom(null)} title={`${p.title}, enlarged`} side="top" hideHeader className="!h-dvh">
        {zoom !== null && photos[zoom] && (
          <div className="relative flex h-dvh items-center justify-center bg-mist">
            <div className="h-full w-full overflow-auto">
              <Img src={photos[zoom].url} alt={photos[zoom].alt || p.title} label={p.title} sizes="100vw" eager className="mx-auto min-h-full w-full max-w-none object-contain lg:h-[190%] lg:w-auto" />
            </div>
            <button type="button" onClick={() => setZoom(null)} aria-label="Close" className="absolute right-4 top-4 grid size-12 place-items-center rounded-md bg-khadi text-kohl"><CloseIcon /></button>
            {photos.length > 1 && (
              <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-md bg-khadi p-1 text-kohl">
                <button type="button" aria-label="Previous photo" className="grid size-11 place-items-center" onClick={() => setZoom((zoom - 1 + photos.length) % photos.length)}><ArrowIcon className="rotate-180" /></button>
                <span className="tnum px-1">{zoom + 1} of {photos.length}</span>
                <button type="button" aria-label="Next photo" className="grid size-11 place-items-center" onClick={() => setZoom((zoom + 1) % photos.length)}><ArrowIcon /></button>
              </div>
            )}
          </div>
        )}
      </Dialog>
    </div>
  );
}
