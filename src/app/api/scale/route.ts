import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { demoState, SCALE_COOKIE } from "@/lib/catalog";
import { cookieOptions, fail, int, readJson, UserError } from "@/lib/http";

export async function POST(req: Request) {
  try {
    const n = Math.max(0, int((await readJson(req)).n));
    const { demo } = await demoState();
    if (!demo && !(await isAdmin())) throw new UserError("Sign in to preview other sizes.", undefined, 401);
    const res = NextResponse.json({ ok: true, n });
    res.cookies.set(SCALE_COOKIE, n ? String(n) : "", cookieOptions(req, n ? 60 * 60 * 24 : 0));
    return res;
  } catch (e) {
    return fail(e);
  }
}
