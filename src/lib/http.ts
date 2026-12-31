import { NextResponse } from "next/server";

export class UserError extends Error {
  constructor(
    message: string,
    public field?: string,
    public status = 400,
  ) {
    super(message);
  }
}

export function fail(error: unknown) {
  if (error instanceof UserError) {
    return NextResponse.json({ ok: false, error: error.message, field: error.field }, { status: error.status });
  }
  console.error(error);
  return NextResponse.json(
    { ok: false, error: "Something went wrong on our side. Please try again." },
    { status: 500 },
  );
}

export async function readJson<T = Record<string, unknown>>(req: Request): Promise<T> {
  // A custom header can't be sent by a plain cross-site form, which keeps these endpoints first-party.
  if (req.headers.get("x-aasra") !== "1") throw new UserError("Bad request.", undefined, 403);
  try {
    return (await req.json()) as T;
  } catch {
    throw new UserError("Bad request.");
  }
}

export const str = (v: unknown, max = 500): string => (typeof v === "string" ? v.trim().slice(0, max) : "");

export const int = (v: unknown, fallback = 0): number => {
  const n = typeof v === "number" ? v : parseInt(String(v ?? ""), 10);
  return Number.isFinite(n) ? Math.trunc(n) : fallback;
};

export const intOrNull = (v: unknown): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = int(v, NaN);
  return Number.isNaN(n) ? null : n;
};

export function email(v: unknown): string {
  const e = str(v, 200).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)) {
    throw new UserError("That email doesn't look complete. Check for a missing @ or ending.", "email");
  }
  return e;
}

const hits = new Map<string, { n: number; reset: number }>();

export function rateLimit(req: Request, bucket: string, max: number, seconds = 60) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const key = `${bucket}:${ip}`;
  const now = Date.now();
  const hit = hits.get(key);
  if (!hit || hit.reset < now) {
    hits.set(key, { n: 1, reset: now + seconds * 1000 });
    if (hits.size > 5000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
    return;
  }
  hit.n++;
  if (hit.n > max) throw new UserError("Too many tries in a row. Wait a minute, then try again.", undefined, 429);
}

/** Works on plain http locally and inside an embedded https preview. */
export function cookieOptions(req: Request, maxAge: number) {
  const https =
    req.headers.get("x-forwarded-proto")?.includes("https") || req.headers.get("origin")?.startsWith("https:") || false;
  return https
    ? ({ httpOnly: true, path: "/", maxAge, secure: true, sameSite: "none", partitioned: true } as const)
    : ({ httpOnly: true, path: "/", maxAge, secure: false, sameSite: "lax" } as const);
}
