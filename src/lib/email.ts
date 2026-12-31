import { dateRange } from "./delivery";
import { money } from "./money";
import { getOrder } from "./orders";
import { getSettings } from "./settings";

/** Order emails switch on once RESEND_API_KEY and EMAIL_FROM are set. Without them the order page does the job. */
export const emailEnabled = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

async function send(to: string, subject: string, html: string, key: string, replyTo?: string) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json", "Idempotency-Key": key },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [to], subject, html, ...(replyTo ? { reply_to: replyTo } : {}) }),
  });
  if (!res.ok) throw new Error(`Email failed: ${res.status} ${(await res.text()).slice(0, 300)}`);
}

const layout = (title: string, body: string, button?: { href: string; label: string }) => `<!doctype html>
<html><body style="margin:0;background:#e8eef2;font-family:Helvetica,Arial,sans-serif;color:#33060f">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" style="max-width:560px" cellpadding="0" cellspacing="0">
<tr><td style="background:#4a0c1e;color:#bdcdd9;padding:26px 30px;font-size:26px;font-weight:bold;letter-spacing:2px">AASRA</td></tr>
<tr><td style="background:#f6f9fa;padding:30px;font-size:16px;line-height:1.55">
<h1 style="margin:0 0 14px;font-size:26px;line-height:1.15">${title}</h1>${body}
${button ? `<p style="margin:26px 0 0"><a href="${button.href}" style="display:inline-block;background:#4a0c1e;color:#f4ede0;text-decoration:none;font-weight:bold;padding:15px 26px;border-radius:6px">${button.label}</a></p>` : ""}
</td></tr></table></td></tr></table></body></html>`;

export type OrderMail = "placed" | "shipped" | "delivered" | "cancelled";

/** Never throws: a mail problem must not undo an order. */
export async function emailOrder(orderId: number, kind: OrderMail, origin: string) {
  if (!emailEnabled()) return;
  try {
    const [o, s] = await Promise.all([getOrder({ id: orderId }), getSettings()]);
    if (!o) return;
    const site = process.env.NEXT_PUBLIC_SITE_URL || origin;
    const link = `${site}/order/${o.token}`;
    const m = (c: number) => money(c, o.currency);
    const first = esc(o.name.split(" ")[0]);
    const list = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:18px 0;border-top:1px solid #bdcdd9">${o.items
      .map((i) => `<tr><td style="padding:10px 0;border-bottom:1px solid #bdcdd9">${i.qty} &times; ${esc(i.title)}<br><span style="color:#6f3846">${esc([i.color, i.size].filter(Boolean).join(", "))}</span></td><td align="right" style="padding:10px 0;border-bottom:1px solid #bdcdd9">${m(i.unitCents * i.qty)}</td></tr>`)
      .join("")}<tr><td style="padding:12px 0;font-weight:bold">${o.paymentMethod === "cod" ? "To pay at the door" : "Total"}</td><td align="right" style="padding:12px 0;font-weight:bold">${m(o.totalCents)}</td></tr></table>`;
    const eta = o.etaFrom && o.etaTo ? dateRange(o.etaFrom, o.etaTo) : "";

    const mail = {
      placed: { subject: `We have your order, ${o.number}`, title: `Thank you, ${first}. We've got it from here.`, body: `<p style="margin:0">Your order is <strong>${o.number}</strong>${eta ? ` and should reach you between <strong>${eta}</strong>` : ""}.</p>${list}<p style="margin:0">You have ${s.returnsDays} days to return anything after it arrives.</p>`, label: "Follow your order" },
      shipped: { subject: `${o.number} is on its way`, title: "Your parcel has left us", body: `<p style="margin:0">Order <strong>${o.number}</strong> is on its way${o.carrier ? ` with ${esc(o.carrier)}` : ""}${o.trackingNumber ? `. Tracking number: <strong>${esc(o.trackingNumber)}</strong>` : ""}.${o.paymentMethod === "cod" ? ` Please have ${m(o.totalCents)} ready for the courier.` : ""}</p>`, label: "Track it" },
      delivered: { subject: `${o.number} has arrived`, title: "Home at last", body: `<p style="margin:0">We hope it fits. If it doesn't, you have ${s.returnsDays} days to send it back. If it does, a short review helps the next person choose.</p>`, label: "Open your order" },
      cancelled: { subject: `${o.number} was cancelled`, title: "This order was cancelled", body: `<p style="margin:0">Order <strong>${o.number}</strong> won't be sent.${o.paymentStatus === "paid" ? " We'll refund you the way you paid." : " You haven't been charged."}</p>`, label: "See the order" },
    }[kind];
    await send(o.email, mail.subject, layout(mail.title, mail.body, { href: link, label: mail.label }), `${o.number}-${kind}`, s.contactEmail || undefined);
    if (kind === "placed" && s.contactEmail) {
      const cost = o.items.reduce((a, i) => a + i.costCents * i.qty, 0);
      await send(s.contactEmail, `New order ${o.number}, ${m(o.totalCents)}`, layout(`${esc(o.name)} just ordered`, `${list}<p style="margin:0">You keep ${m(o.totalCents - o.shippingCents - o.feeCents - cost)} after stock.</p>`, { href: `${site}/admin/orders/${o.id}`, label: "Order it from the supplier" }), `${o.number}-owner`);
    }
  } catch (e) {
    console.error(e);
  }
}
