import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { and, count, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { adminSessions, adminUsers } from "@/db/schema";
import { UserError } from "./http";

export const ADMIN_COOKIE = "aasra_admin";
export const SESSION_SECONDS = 60 * 60 * 24 * 30;

const sha = (v: string) => createHash("sha256").update(v).digest("hex");

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

function verify(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const a = Buffer.from(hash, "hex");
  const b = scryptSync(password, salt, 64);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function adminExists(): Promise<boolean> {
  const [row] = await db.select({ n: count() }).from(adminUsers);
  return row.n > 0;
}

async function openSession(): Promise<string> {
  const token = randomBytes(32).toString("hex");
  await db
    .insert(adminSessions)
    .values({ tokenHash: sha(token), expiresAt: new Date(Date.now() + SESSION_SECONDS * 1000) });
  return token;
}

/** First visit to /admin sets the owner password. After that the door is closed. */
export async function claimStore(password: string): Promise<string> {
  if (password.length < 8) throw new UserError("Use at least 8 characters.", "password");
  if (await adminExists()) throw new UserError("This store already has an owner. Sign in instead.");
  await db.insert(adminUsers).values({ passwordHash: hashPassword(password) });
  return openSession();
}

export async function signIn(password: string): Promise<string> {
  const users = await db.select().from(adminUsers);
  if (!users.some((u) => verify(password, u.passwordHash))) {
    throw new UserError("That password isn't right.", "password", 401);
  }
  return openSession();
}

export async function changePassword(current: string, next: string) {
  if (next.length < 8) throw new UserError("Use at least 8 characters.", "next");
  const [user] = await db.select().from(adminUsers).limit(1);
  if (!user || !verify(current, user.passwordHash)) {
    throw new UserError("Your current password isn't right.", "current", 401);
  }
  await db.update(adminUsers).set({ passwordHash: hashPassword(next) }).where(eq(adminUsers.id, user.id));
}

export async function signOut() {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (token) await db.delete(adminSessions).where(eq(adminSessions.tokenHash, sha(token)));
}

export const isAdmin = cache(async (): Promise<boolean> => {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!token) return false;
  const [row] = await db
    .select({ id: adminSessions.id })
    .from(adminSessions)
    .where(and(eq(adminSessions.tokenHash, sha(token)), gt(adminSessions.expiresAt, new Date())));
  return Boolean(row);
});

export async function requireAdmin() {
  if (!(await isAdmin())) throw new UserError("Please sign in again.", undefined, 401);
}
