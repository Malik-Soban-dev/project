import { and, desc, eq, gte, isNull } from "drizzle-orm";
import { AlertItem, MessageItem, ReviewItem, UnfinishedItem } from "@/components/admin/panels";
import { Panel, Title } from "@/components/admin/ui";
import { db } from "@/db";
import { checkouts, messages, products, reviews, stockAlerts, subscribers, variants } from "@/db/schema";
import { guard } from "@/lib/guard";
import { money } from "@/lib/money";
import { getSettings } from "@/lib/settings";

const when = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });

export default async function Inbox() {
  await guard();
  const s = await getSettings();
  const [msgs, revs, bags, alerts, subs] = await Promise.all([
    db.select().from(messages).orderBy(desc(messages.status), desc(messages.id)).limit(60),
    db.select({ r: reviews, product: products.title }).from(reviews).innerJoin(products, eq(products.id, reviews.productId)).where(eq(reviews.isSample, false)).orderBy(desc(reviews.status), desc(reviews.id)).limit(60),
    db.select().from(checkouts).where(and(isNull(checkouts.orderId), gte(checkouts.updatedAt, new Date(Date.now() - 45 * 86_400_000)))).orderBy(desc(checkouts.updatedAt)).limit(60),
    db.select({ a: stockAlerts, v: variants, title: products.title }).from(stockAlerts).innerJoin(variants, eq(variants.id, stockAlerts.variantId)).innerJoin(products, eq(products.id, variants.productId)).where(eq(stockAlerts.notified, false)),
    db.select().from(subscribers).orderBy(desc(subscribers.id)).limit(500),
  ]);
  const waiting = new Map<number, { ids: number[]; label: string; emails: string[]; back: boolean }>();
  for (const { a, v, title } of alerts) {
    const w = waiting.get(v.id) ?? { ids: [], label: `${title}, ${[v.color, v.size].filter(Boolean).join(", ")}`, emails: [], back: v.stock === null || v.stock > 0 };
    w.ids.push(a.id);
    w.emails.push(a.email);
    waiting.set(v.id, w);
  }
  return (
    <>
      <Title text="Questions, reviews and bags people left behind.">Inbox</Title>
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Questions">{msgs.length ? <ul className="divide-y divide-dip">{msgs.map((m) => <MessageItem key={m.id} m={{ ...m, when: when(m.createdAt) }} />)}</ul> : <p>No questions yet.</p>}</Panel>
        <div id="unfinished" className="scroll-mt-8"><Panel title="Unfinished checkouts" hint="They typed their email and stopped. The link opens checkout with their bag inside.">{bags.length ? <ul className="divide-y divide-dip">{bags.map((c) => <UnfinishedItem key={c.id} c={{ token: c.token, email: c.email, phone: c.phone, name: c.name, when: when(c.updatedAt), total: money(c.subtotalCents, s.currency), summary: c.lines.length > 1 ? `${c.lines[0].title} and ${c.lines.length - 1} more` : (c.lines[0]?.title ?? "a piece") }} />)}</ul> : <p>Nobody has left a bag at checkout.</p>}</Panel></div>
        <Panel title="Reviews" hint="Only real buyers can write one. New ones wait here for you.">{revs.length ? <ul className="divide-y divide-dip">{revs.map(({ r, product }) => <ReviewItem key={r.id} r={{ ...r, product }} />)}</ul> : <p>No reviews from customers yet.</p>}</Panel>
        <Panel title="Waiting for a size to come back">{waiting.size ? <ul className="divide-y divide-dip">{[...waiting.entries()].map(([id, a]) => <AlertItem key={id} a={a} />)}</ul> : <p>Nobody is waiting on a sold-out size.</p>}</Panel>
        <Panel title={`Mailing list, ${subs.length}`} hint="Take these to your email tool." className="xl:col-span-2">{subs.length ? <><a href="/api/admin-export?type=list" download className="btn btn-line btn-sm mb-3">Download as a sheet</a><textarea readOnly rows={5} aria-label="Subscriber emails" className="field" value={subs.map((x) => x.email).join(", ")} /></> : <p>Nobody has joined yet.</p>}</Panel>
      </div>
    </>
  );
}
