import { after, NextResponse } from "next/server";
import { emailOrder } from "@/lib/email";
import { email, fail, int, rateLimit, readJson, str, UserError } from "@/lib/http";
import { cancelOrder, cleanLines, createOrder } from "@/lib/orders";
import { cardPaymentsEnabled, getSettings } from "@/lib/settings";
import { startCardPayment } from "@/lib/stripe";

export async function POST(req: Request) {
  try {
    rateLimit(req, "checkout", 12);
    const b = await readJson(req);
    const s = await getSettings();
    const need = (key: string, message: string, max = 160) => {
      const v = str(b[key], max);
      if (!v) throw new UserError(message, key);
      return v;
    };
    const address = email(b.email);
    const name = need("name", "Add the name for the parcel.");
    const phone = need("phone", "Add a phone number. The courier may call before delivery.", 40);
    if (phone.replace(/\D/g, "").length < 6) throw new UserError("That phone number looks too short.", "phone");
    const payment = b.payment === "card" ? "card" : "cod";
    if (payment === "card" && !cardPaymentsEnabled()) throw new UserError("Card payment isn't available right now. Choose pay on delivery.", "payment");
    if (payment === "cod" && !s.codEnabled) throw new UserError("Pay on delivery isn't available right now. Choose card.", "payment");
    const method = b.method === "express" && s.expressEnabled ? "express" : "standard";

    const lines = cleanLines(b.lines);
    const order = await createOrder({
      lines,
      email: address,
      phone,
      name,
      address1: need("address1", "Add the street address."),
      address2: str(b.address2, 160),
      city: need("city", "Add the town or city."),
      region: str(b.region, 80),
      postcode: str(b.postcode, 20),
      country: need("country", "Add the country."),
      method,
      payment,
      code: str(b.code, 40),
      note: str(b.note, 500),
      giftNote: str(b.giftNote, 300),
      checkoutToken: str(b.checkoutToken, 80),
      expectedTotal: int(b.expectedTotal),
    });

    const origin = process.env.NEXT_PUBLIC_SITE_URL || req.headers.get("origin") || new URL(req.url).origin;
    if (payment === "card") {
      try {
        const pieces = lines.reduce((a, l) => a + l.qty, 0);
        return NextResponse.json({ ok: true, redirect: await startCardPayment(order, pieces, origin) });
      } catch (e) {
        console.error(e);
        await cancelOrder(order.id, "Card payment could not be started");
        throw new UserError("We couldn't open the card payment page. You haven't been charged. Try again or choose pay on delivery.", "payment", 502);
      }
    }
    after(() => emailOrder(order.id, "placed", origin));
    return NextResponse.json({ ok: true, token: order.token, number: order.number });
  } catch (e) {
    return fail(e);
  }
}
