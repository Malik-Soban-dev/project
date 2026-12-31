import Link from "next/link";
import { Gable } from "@/components/brand/Gable";
import type { CategoryWithCount } from "@/lib/catalog";
import type { StoreMode, StoreSettings } from "@/lib/store-config";

export function Footer({ s, categories, mode, cards }: { s: StoreSettings; categories: CategoryWithCount[]; mode: StoreMode; cards: boolean }) {
  const big = mode === "house" || mode === "edit";
  const a = "inline-flex min-h-10 items-center hover:underline hover:underline-offset-4";
  return (
    <footer className="on-lac overflow-hidden bg-lac-deep text-dip">
      <div className="mx-auto max-w-[96rem] px-5 pt-16 sm:px-8 lg:px-10 lg:pt-24">
        <div className="grid grid-cols-2 gap-x-8 gap-y-10 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
          <div className="col-span-2 max-w-md lg:col-span-1">
            <p className="wide text-2xl text-khadi">Shelter is a thing you can put on in the morning.</p>
            <p className="mt-4">
              {s.returnsDays} days to return anything. {s.codEnabled ? (cards ? "Pay by card, or in cash when it arrives." : "Pay in cash when it arrives.") : "Card payments are encrypted end to end."}
            </p>
          </div>
          {big && (
            <nav aria-label="Rooms">
              <h2 className="mb-2 font-semibold text-khadi">Shop</h2>
              <ul>
                <li><Link className={a} href="/shop">Everything</Link></li>
                {categories.slice(0, 7).map((c) => <li key={c.slug}><Link className={a} href={`/shop/${c.slug}`}>{c.name}</Link></li>)}
              </ul>
            </nav>
          )}
          <nav aria-label="Help">
            <h2 className="mb-2 font-semibold text-khadi">Help</h2>
            <ul>
              <li><Link className={a} href="/track">Track an order</Link></li>
              <li><Link className={a} href="/help#delivery">Delivery</Link></li>
              <li><Link className={a} href="/help#returns">Returns</Link></li>
              <li><Link className={a} href="/size-guide">Size guide</Link></li>
              <li><Link className={a} href="/help#ask">Ask us something</Link></li>
              {s.whatsapp && <li><a className={a} href={`https://wa.me/${s.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer">WhatsApp</a></li>}
            </ul>
          </nav>
          <nav aria-label="About">
            <h2 className="mb-2 font-semibold text-khadi">AASRA</h2>
            <ul>
              <li><Link className={a} href="/story">Our story</Link></li>
              <li><Link className={a} href="/saved">Saved pieces</Link></li>
              <li><Link className={a} href="/privacy">Privacy</Link></li>
              <li><Link className={a} href="/terms">Terms</Link></li>
              {s.instagram && <li><a className={a} href={`https://instagram.com/${s.instagram.replace(/^@/, "")}`} target="_blank" rel="noreferrer">Instagram</a></li>}
              {s.contactEmail && <li><a className={`${a} break-all`} href={`mailto:${s.contactEmail}`}>{s.contactEmail}</a></li>}
            </ul>
          </nav>
        </div>
        <p className="mt-14 text-[0.92rem]">© {new Date().getFullYear()} {s.storeName} Fashion. Prices in {s.currency}.</p>
      </div>
      {/* The name as a long, low house along the ground. */}
      <Gable lines={["AASRA"]} width={1440} wall={190} roof={130} weight={0.15} className="mt-8 block w-full text-lac-mid" />
    </footer>
  );
}
