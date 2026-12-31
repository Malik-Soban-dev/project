import { cache } from "react";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { ready } from "./seed";
import { DEFAULT_SETTINGS, type StoreSettings } from "./store-config";

export const getSettings = cache(async (): Promise<StoreSettings> => {
  await ready();
  const [row] = await db.select().from(settings).where(eq(settings.key, "store"));
  return { ...DEFAULT_SETTINGS, ...((row?.value as Partial<StoreSettings>) ?? {}) };
});

export async function saveSettings(patch: Partial<StoreSettings>) {
  const current = await getSettings();
  const value = { ...current, ...patch };
  await db
    .insert(settings)
    .values({ key: "store", value })
    .onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: new Date() } });
  return value;
}

export const cardPaymentsEnabled = () => Boolean(process.env.STRIPE_SECRET_KEY);
