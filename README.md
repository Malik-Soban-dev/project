# AASRA

A clothing store built for dropshipping: Next.js (App Router), PostgreSQL and Drizzle.

## First steps

1. Open `/admin` and choose your password. The first person there becomes the owner.
2. Set your currency, delivery times and contact details under **Settings**.
3. Add pieces one by one, or import a Shopify-format CSV under **Pieces → Import a file**.
4. Press **Remove the demo** on the overview page.

The database sets itself up on first start. After changing `src/db/schema.ts`, run `npx drizzle-kit push`.

## Environment

| Variable | Needed | What it does |
| --- | --- | --- |
| `DATABASE_URL` | yes | PostgreSQL connection |
| `NEXT_PUBLIC_SITE_URL` | for launch | Your address, used in share links, the sitemap and emails |
| `STRIPE_SECRET_KEY` | optional | Turns on card payments |
| `STRIPE_WEBHOOK_SECRET` | with Stripe | Confirms payments even if the shopper closes the tab. Point the webhook at `/api/webhooks/stripe` |
| `RESEND_API_KEY`, `EMAIL_FROM` | optional | Turns on order emails |

## Where things live

- `src/lib/gable.ts`: the lettering engine that draws any word in the logo's style
- `src/lib/pricing.ts`: the one place totals are worked out, for the bag, checkout and orders
- `src/lib/catalog.ts`: listing, filters, search and the shop's size-aware modes
- `src/lib/seed-data.ts`: the demo catalogue

## Preview without PostgreSQL

If `DATABASE_URL` is not set, `src/db/index.ts` falls back to an embedded
PGlite database (PostgreSQL compiled to WebAssembly) persisted in
`.aasra-db/`. That is for local previews only — set `DATABASE_URL` for any
real deployment and the shop uses PostgreSQL as before.

The zip this import came from had no font files and no demo photos. The
missing fonts were restored from their npm packages into `src/fonts/`
(Mona Sans, Noto Nastaliq Urdu, Noto Sans Devanagari), and missing product
photos fall back to drawn AASRA lettering until real photos are uploaded.
