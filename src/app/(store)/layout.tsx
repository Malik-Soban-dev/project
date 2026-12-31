import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { BagDrawer } from "@/components/store/BagDrawer";
import { ExceptCheckout, ExitOffer, PageTracker, ScaleBar } from "@/components/store/Extras";
import { Footer } from "@/components/store/Footer";
import { Header } from "@/components/store/Header";
import { SearchOverlay } from "@/components/store/SearchOverlay";
import { StoreProvider } from "@/components/store/StoreProvider";
import { isAdmin } from "@/lib/auth";
import { demoState, getCategories, getStoreShape, SCALE_COOKIE } from "@/lib/catalog";
import { findDiscount } from "@/lib/orders";
import { cardPaymentsEnabled, getSettings } from "@/lib/settings";
import { fillTokens } from "@/lib/store-config";

export const dynamic = "force-dynamic";

export default async function StoreLayout({ children }: { children: ReactNode }) {
  const s = await getSettings();
  const [shape, categories, demo, admin, welcome, jar] = await Promise.all([
    getStoreShape(),
    getCategories(),
    demoState(),
    isAdmin(),
    s.welcomeCode ? findDiscount(s.welcomeCode).catch(() => null) : null,
    cookies(),
  ]);
  const cards = cardPaymentsEnabled();
  const announcements = s.announcements.map((t) => fillTokens(t, s)).filter((t): t is string => Boolean(t));
  const preview = demo.demo > 0 || admin;
  const scale = parseInt(jar.get(SCALE_COOKIE)?.value ?? "", 10) || 0;

  return (
    <StoreProvider info={{ ...s, ...shape, cards }}>
      <a href="#main" className="sr-only z-[100] rounded-md bg-khadi px-4 py-3 font-semibold focus:not-sr-only focus:fixed focus:left-3 focus:top-3">Skip to content</a>
      <div style={{ ["--top" as string]: `${(announcements.length ? 2.25 : 0) + (preview ? 2.5 : 0)}rem` }}>
        {preview && <ScaleBar current={scale} demo={demo.demo > 0} admin={admin} all={demo.total} />}
        <Header categories={categories} announcements={announcements} />
        <main id="main">{children}</main>
      </div>
      <ExceptCheckout><Footer s={s} categories={categories} mode={shape.mode} cards={cards} /></ExceptCheckout>
      <SearchOverlay categories={categories} />
      <BagDrawer />
      <ExitOffer percent={welcome?.kind === "percent" ? welcome.value : null} />
      <PageTracker />
    </StoreProvider>
  );
}
