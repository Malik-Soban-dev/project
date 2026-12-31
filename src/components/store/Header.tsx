"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowIcon, BagIcon, CloseIcon, HeartIcon, LockIcon, MenuIcon, SearchIcon } from "@/components/brand/icons";
import { LogoTag } from "@/components/brand/Logo";
import { RibbonKnot } from "@/components/brand/Ribbon";
import type { CategoryWithCount } from "@/lib/catalog";
import { DEPARTMENTS } from "@/lib/store-config";
import { Dialog } from "./Dialog";
import { useStore } from "./StoreProvider";

/** A damped pendulum. Scrolling and passing cursors set the tag moving, then it settles. */
function useSwing<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let angle = 0;
    let speed = 0;
    let frame = 0;
    let lastY = window.scrollY;
    const tick = () => {
      speed = (speed - angle * 0.03) * 0.965;
      angle += speed;
      el.style.rotate = `${angle.toFixed(2)}deg`;
      frame = Math.abs(angle) > 0.04 || Math.abs(speed) > 0.02 ? requestAnimationFrame(tick) : 0;
      if (!frame) el.style.rotate = "0deg";
    };
    const push = (f: number) => {
      speed = Math.max(-2.4, Math.min(2.4, speed + f));
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const onScroll = () => {
      const d = window.scrollY - lastY;
      lastY = window.scrollY;
      push(Math.max(-0.5, Math.min(0.5, d * 0.012)));
    };
    const onMove = (e: PointerEvent) => push(Math.max(-0.7, Math.min(0.7, e.movementX * 0.05)));
    push(1.5);
    window.addEventListener("scroll", onScroll, { passive: true });
    el.addEventListener("pointermove", onMove);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      el.removeEventListener("pointermove", onMove);
    };
  }, []);
  return ref;
}

function Announcements({ items }: { items: string[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (items.length < 2 || paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((n) => (n + 1) % items.length), 5200);
    return () => clearInterval(t);
  }, [items.length, paused]);
  if (!items.length) return null;
  return (
    <div
      className="relative z-50 flex h-9 items-center justify-center overflow-hidden bg-lac-deep px-4 text-[0.88rem] text-khadi"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <p key={i} className="rise-in truncate">
        {items[i % items.length]}
      </p>
    </div>
  );
}

export function Header({ categories, announcements }: { categories: CategoryWithCount[]; announcements: string[] }) {
  const { s, lines, saved, setBagOpen, setSearchOpen, ready } = useStore();
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [rooms, setRooms] = useState(false);
  const [menu, setMenu] = useState(false);
  const tag = useSwing<HTMLAnchorElement>();
  const nav = useRef<HTMLElement>(null);

  const home = pathname === "/";
  const over = home && !scrolled && !rooms;
  const pieces = lines.reduce((a, l) => a + l.qty, 0);
  const small = s.mode === "solo" || s.mode === "capsule";

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  useEffect(() => {
    setRooms(false);
    setMenu(false);
  }, [pathname]);

  useEffect(() => {
    if (!rooms) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && setRooms(false);
    const click = (e: MouseEvent) => !nav.current?.contains(e.target as Node) && setRooms(false);
    document.addEventListener("keydown", key);
    document.addEventListener("mousedown", click);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("mousedown", click);
    };
  }, [rooms]);

  const links =
    s.mode === "empty"
      ? [{ href: "/story", label: "Story" }]
      : small
        ? [
            { href: "/#pieces", label: s.mode === "solo" ? "The piece" : "The pieces" },
            { href: "/story", label: "Story" },
            { href: "/help", label: "Delivery and returns" },
          ]
        : [
            { href: "/shop?sort=new", label: "New in" },
            { href: "/story", label: "Story" },
          ];

  const icon = "grid size-11 place-items-center rounded-md transition-colors hover:bg-current/10";

  if (pathname.startsWith("/checkout")) {
    return (
      <header className="relative z-40 h-20 bg-mist">
        <div className="mx-auto flex h-full max-w-[80rem] items-center justify-between px-5 sm:px-8">
          <Link href="/shop" className="link inline-flex min-h-11 items-center gap-2 font-medium"><ArrowIcon width={18} className="rotate-180" /> <span className="hidden sm:inline">Keep shopping</span></Link>
          <span className="inline-flex items-center gap-2 text-[0.95rem]"><LockIcon width={18} /> Secure</span>
        </div>
        <Link href="/" ref={tag} aria-label="AASRA, home" className="absolute left-1/2 top-0 block w-[4.4rem] -translate-x-1/2 origin-top pt-3">
          <span aria-hidden className="rope absolute left-1/2 top-0 h-7 w-[6px] -translate-x-1/2" />
          <span className="relative block">
            <LogoTag className="relative w-full drop-shadow-[0_8px_14px_rgba(51,6,15,0.28)]" />
            <RibbonKnot className="pointer-events-none absolute left-1/2 top-[10%] z-10 h-auto w-[56%] -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_3px_5px_rgba(51,6,15,0.4)]" />
          </span>
        </Link>
      </header>
    );
  }

  return (
    <>
      <Announcements items={announcements} />
      <header
        ref={nav}
        className={`sticky top-0 z-40 h-16 transition-colors duration-300 ${over ? "bg-transparent" : "bg-mist shadow-[0_1px_0_var(--color-dip)]"}`}
      >
        <div className="mx-auto flex h-full max-w-[96rem] items-center justify-between px-3 sm:px-6 lg:px-10">
          <nav aria-label="Main" className="flex items-center text-lac lg:-ml-3">
            <button type="button" className={`${icon} lg:hidden`} aria-label="Open menu" onClick={() => setMenu(true)}>
              <MenuIcon />
            </button>
            <div className="hidden items-center lg:flex">
              {!small && s.mode !== "empty" && (
                <button
                  type="button"
                  aria-expanded={rooms}
                  onClick={() => setRooms((r) => !r)}
                  className="stretchy min-w-[4.6rem] px-3 py-2.5 text-left font-medium"
                >
                  Shop
                </button>
              )}
              {links.map((l) => (
                <Link key={l.href} href={l.href} className="stretchy px-3 py-2.5 font-medium">
                  {l.label}
                </Link>
              ))}
            </div>
          </nav>

          {/* Over the split hero the left ink sits on dip and these icons on
              lac; on the mist bar both sides take lac. Either way the icons
              are always in a house colour that contrasts with what's behind. */}
          <div className={`flex items-center sm:-mr-2 ${over ? "text-khadi" : "text-lac"}`}>
            {s.mode !== "solo" && s.mode !== "empty" && (
              <>
                <button type="button" className={`${icon} lg:flex lg:w-auto lg:gap-2 lg:px-3`} onClick={() => setSearchOpen(true)} aria-label="Search">
                  <SearchIcon />
                  <span className="hidden font-medium lg:inline">Search</span>
                </button>
                <Link href="/saved" className={`${icon} relative hidden sm:grid`} aria-label={`Saved pieces${ready && saved.length ? `, ${saved.length}` : ""}`}>
                  <HeartIcon filled={ready && saved.length > 0} />
                </Link>
              </>
            )}
            <button type="button" className={`${icon} relative`} onClick={() => setBagOpen(true)} aria-label={`Open bag, ${pieces} ${pieces === 1 ? "piece" : "pieces"}`}>
              <BagIcon />
              {ready && pieces > 0 && (
                <span key={pieces} className="tnum rise-in absolute right-0.5 top-0.5 grid h-[1.2rem] min-w-[1.2rem] place-items-center rounded-full bg-sindoor-deep px-1 text-[0.72rem] font-bold leading-none text-white">
                  {pieces}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* The logo hangs from the top of the window and tucks in once you start scrolling. */}
        <div className="pointer-events-none absolute left-1/2 top-0 z-10 -translate-x-1/2">
          <Link
            href="/"
            ref={tag}
            aria-label="AASRA, home"
            className={`pointer-events-auto relative block origin-top pt-3 transition-[width] duration-500 ease-hang ${
              scrolled ? "w-[2.95rem]" : home ? "w-[4.6rem] lg:w-[7.2rem]" : "w-[4.2rem] lg:w-[4.8rem]"
            }`}
          >
            <span aria-hidden className="rope absolute left-1/2 top-0 h-7 w-[5px] -translate-x-1/2 lg:w-[7px]" />
            <span className="relative block">
              <LogoTag className="relative w-full drop-shadow-[0_8px_14px_rgba(51,6,15,0.28)]" />
              <RibbonKnot className="pointer-events-none absolute left-1/2 top-[10%] z-10 h-auto w-[54%] -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_3px_5px_rgba(51,6,15,0.4)]" />
            </span>
          </Link>
        </div>

        {rooms && (
          <div className="fade-in absolute inset-x-0 top-full hidden max-h-[calc(100dvh-6.5rem)] overflow-y-auto bg-mist shadow-[0_24px_40px_-24px_rgba(51,6,15,0.4)] lg:block">
            <div className="mx-auto grid max-w-[96rem] grid-cols-[1fr_16rem] gap-12 px-10 pb-12 pt-10">
              <ul className={`grid gap-x-10 ${categories.length > 4 ? "grid-cols-2 xl:grid-cols-3" : "grid-cols-2"}`}>
                {categories.slice(0, 18).map((c) => (
                  <li key={c.slug}>
                    <Link href={`/shop/${c.slug}`} className="group flex items-baseline justify-between gap-3 border-b border-dip py-3.5">
                      <span className="stretchy text-[1.65rem] font-semibold leading-none tracking-[-0.02em]">{c.name}</span>
                      <span className="tnum text-lac-soft">{c.count}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <ul className="flex flex-col gap-1 text-[1.05rem]">
                <li><Link className="link inline-flex min-h-11 items-center gap-2 font-semibold" href="/shop">Everything, all {s.total.toLocaleString("en")} pieces <ArrowIcon width={17} /></Link></li>
                <li><Link className="link inline-flex min-h-11 items-center" href="/shop?sort=new">New in</Link></li>
                {DEPARTMENTS.map((d) => (
                  <li key={d.id}><Link className="link inline-flex min-h-11 items-center" href={`/shop?for=${d.id}`}>{d.label}</Link></li>
                ))}
                <li><Link className="link inline-flex min-h-11 items-center" href="/shop?sale=1&sort=saving">On sale</Link></li>
                <li><Link className="link inline-flex min-h-11 items-center" href="/size-guide">Find my size</Link></li>
              </ul>
            </div>
          </div>
        )}
      </header>

      <Dialog open={menu} onClose={() => setMenu(false)} title="Menu" side="left" hideHeader>
        <div className="flex items-center justify-between px-3 pt-2.5">
          <button type="button" onClick={() => setMenu(false)} aria-label="Close menu" className="grid size-11 place-items-center rounded-md">
            <CloseIcon />
          </button>
          <button
            type="button"
            className="grid size-11 place-items-center rounded-md"
            aria-label="Search"
            onClick={() => {
              setMenu(false);
              setSearchOpen(true);
            }}
          >
            <SearchIcon />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 pb-10 pt-3">
          {!small && s.mode !== "empty" && (
            <ul>
              <li>
                <Link href="/shop" className="flex items-baseline justify-between border-b border-dip py-3">
                  <span className="wide text-2xl">Shop everything</span>
                  <span className="tnum text-lac-soft">{s.total.toLocaleString("en")}</span>
                </Link>
              </li>
              {categories.slice(0, 14).map((c) => (
                <li key={c.slug}>
                  <Link href={`/shop/${c.slug}`} className="flex items-baseline justify-between border-b border-dip py-3">
                    <span className="semiwide text-xl font-medium">{c.name}</span>
                    <span className="tnum text-lac-soft">{c.count}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <ul className="mt-5 text-[1.08rem]">
            {!small && DEPARTMENTS.map((d) => <li key={d.id}><Link className="flex min-h-11 items-center" href={`/shop?for=${d.id}`}>{d.label}</Link></li>)}
            {!small && <li><Link className="flex min-h-11 items-center" href="/shop?sale=1&sort=saving">On sale</Link></li>}
            {links.map((l) => <li key={l.href}><Link className="flex min-h-11 items-center" href={l.href} onClick={() => setMenu(false)}>{l.label}</Link></li>)}
            <li><Link className="flex min-h-11 items-center" href="/saved">Saved pieces</Link></li>
            <li><Link className="flex min-h-11 items-center" href="/track">Track an order</Link></li>
            <li><Link className="flex min-h-11 items-center" href="/size-guide">Find my size</Link></li>
            <li><Link className="flex min-h-11 items-center" href="/help">Help</Link></li>
          </ul>
        </div>
      </Dialog>
    </>
  );
}
