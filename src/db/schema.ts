import { sql } from "drizzle-orm";
import {
  boolean,
  customType,
  index,
  integer,
  jsonb,
  pgTable,
  real,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export type ProductImage = { url: string; alt?: string; color?: string };
export type Highlight = { title: string; body: string };
export type CheckoutLine = {
  variantId: number;
  qty: number;
  title: string;
  color: string;
  size: string;
  image: string | null;
  unitCents: number;
};

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType: () => "bytea",
});

const created = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updated = () => timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: updated(),
});

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  tagline: text("tagline").notNull().default(""),
  image: text("image"),
  sort: integer("sort").notNull().default(0),
  isDemo: boolean("is_demo").notNull().default(false),
  createdAt: created(),
});

export const products = pgTable(
  "products",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    /** Short word(s) drawn in the AASRA lettering. Falls back to the title. */
    wordmark: text("wordmark").notNull().default(""),
    /** One-line pitch shown under the title. */
    hook: text("hook").notNull().default(""),
    description: text("description").notNull().default(""),
    categoryId: integer("category_id").references(() => categories.id, { onDelete: "set null" }),
    department: text("department").notNull().default("all"),
    priceCents: integer("price_cents").notNull(),
    compareAtCents: integer("compare_at_cents"),
    costCents: integer("cost_cents"),
    supplierName: text("supplier_name").notNull().default(""),
    supplierUrl: text("supplier_url").notNull().default(""),
    supplierSku: text("supplier_sku").notNull().default(""),
    status: text("status").notNull().default("draft"),
    featured: boolean("featured").notNull().default(false),
    isDemo: boolean("is_demo").notNull().default(false),
    isScaleTest: boolean("is_scale_test").notNull().default(false),
    tags: text("tags").array().notNull().default(sql`'{}'::text[]`),
    highlights: jsonb("highlights").$type<Highlight[]>().notNull().default([]),
    images: jsonb("images").$type<ProductImage[]>().notNull().default([]),
    material: text("material").notNull().default(""),
    care: text("care").notNull().default(""),
    /** How the piece runs: small | true | large */
    fit: text("fit").notNull().default("true"),
    fitNote: text("fit_note").notNull().default(""),
    handlingDays: integer("handling_days"),
    transitMinDays: integer("transit_min_days"),
    transitMaxDays: integer("transit_max_days"),
    soldCount: integer("sold_count").notNull().default(0),
    ratingAvg: real("rating_avg").notNull().default(0),
    ratingCount: integer("rating_count").notNull().default(0),
    createdAt: created(),
    updatedAt: updated(),
  },
  (t) => [
    index("products_status_created_idx").on(t.status, t.createdAt),
    index("products_category_idx").on(t.categoryId),
    index("products_price_idx").on(t.priceCents),
  ],
);

export const variants = pgTable(
  "variants",
  {
    id: serial("id").primaryKey(),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    color: text("color").notNull().default(""),
    colorHex: text("color_hex").notNull().default(""),
    colorFamily: text("color_family").notNull().default(""),
    size: text("size").notNull().default(""),
    sku: text("sku").notNull().default(""),
    priceCents: integer("price_cents"),
    /** null = supplier stock is not tracked, always available */
    stock: integer("stock"),
    sort: integer("sort").notNull().default(0),
  },
  (t) => [
    index("variants_product_idx").on(t.productId),
    index("variants_family_idx").on(t.colorFamily),
    index("variants_size_idx").on(t.size),
  ],
);

export const reviews = pgTable(
  "reviews",
  {
    id: serial("id").primaryKey(),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    orderId: integer("order_id"),
    name: text("name").notNull(),
    rating: integer("rating").notNull(),
    title: text("title").notNull().default(""),
    body: text("body").notNull(),
    size: text("size").notNull().default(""),
    fit: text("fit").notNull().default("true"),
    verified: boolean("verified").notNull().default(false),
    /** Placeholder copy that ships with the demo catalogue. Labelled in the UI. */
    isSample: boolean("is_sample").notNull().default(false),
    status: text("status").notNull().default("pending"),
    createdAt: created(),
  },
  (t) => [index("reviews_product_idx").on(t.productId, t.status)],
);

export const orders = pgTable(
  "orders",
  {
    id: serial("id").primaryKey(),
    number: text("number").notNull().unique(),
    token: text("token").notNull().unique(),
    email: text("email").notNull(),
    phone: text("phone").notNull().default(""),
    name: text("name").notNull(),
    address1: text("address1").notNull(),
    address2: text("address2").notNull().default(""),
    city: text("city").notNull(),
    region: text("region").notNull().default(""),
    postcode: text("postcode").notNull().default(""),
    country: text("country").notNull(),
    currency: text("currency").notNull(),
    subtotalCents: integer("subtotal_cents").notNull(),
    bundleCents: integer("bundle_cents").notNull().default(0),
    discountCents: integer("discount_cents").notNull().default(0),
    shippingCents: integer("shipping_cents").notNull().default(0),
    feeCents: integer("fee_cents").notNull().default(0),
    totalCents: integer("total_cents").notNull(),
    discountCode: text("discount_code"),
    shippingMethod: text("shipping_method").notNull().default("standard"),
    paymentMethod: text("payment_method").notNull().default("cod"),
    paymentStatus: text("payment_status").notNull().default("pending"),
    stripeSessionId: text("stripe_session_id"),
    status: text("status").notNull().default("placed"),
    carrier: text("carrier").notNull().default(""),
    trackingNumber: text("tracking_number").notNull().default(""),
    trackingUrl: text("tracking_url").notNull().default(""),
    note: text("note").notNull().default(""),
    giftNote: text("gift_note").notNull().default(""),
    adminNote: text("admin_note").notNull().default(""),
    etaFrom: timestamp("eta_from", { withTimezone: true }),
    etaTo: timestamp("eta_to", { withTimezone: true }),
    createdAt: created(),
    updatedAt: updated(),
  },
  (t) => [
    index("orders_created_idx").on(t.createdAt),
    index("orders_status_idx").on(t.status),
    index("orders_email_idx").on(t.email),
  ],
);

export const orderItems = pgTable(
  "order_items",
  {
    id: serial("id").primaryKey(),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: integer("product_id"),
    variantId: integer("variant_id"),
    title: text("title").notNull(),
    slug: text("slug").notNull().default(""),
    color: text("color").notNull().default(""),
    size: text("size").notNull().default(""),
    sku: text("sku").notNull().default(""),
    image: text("image"),
    unitCents: integer("unit_cents").notNull(),
    costCents: integer("cost_cents").notNull().default(0),
    qty: integer("qty").notNull(),
    supplierName: text("supplier_name").notNull().default(""),
    supplierUrl: text("supplier_url").notNull().default(""),
  },
  (t) => [index("order_items_order_idx").on(t.orderId)],
);

export const orderEvents = pgTable(
  "order_events",
  {
    id: serial("id").primaryKey(),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    status: text("status").notNull(),
    note: text("note").notNull().default(""),
    createdAt: created(),
  },
  (t) => [index("order_events_order_idx").on(t.orderId)],
);

export const discounts = pgTable("discounts", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  kind: text("kind").notNull().default("percent"),
  value: integer("value").notNull().default(0),
  minSubtotalCents: integer("min_subtotal_cents").notNull().default(0),
  firstOrderOnly: boolean("first_order_only").notNull().default(false),
  usageLimit: integer("usage_limit"),
  usedCount: integer("used_count").notNull().default(0),
  endsAt: timestamp("ends_at", { withTimezone: true }),
  active: boolean("active").notNull().default(true),
  createdAt: created(),
});

export const subscribers = pgTable("subscribers", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  source: text("source").notNull().default("footer"),
  createdAt: created(),
});

export const stockAlerts = pgTable(
  "stock_alerts",
  {
    id: serial("id").primaryKey(),
    variantId: integer("variant_id")
      .notNull()
      .references(() => variants.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    notified: boolean("notified").notNull().default(false),
    createdAt: created(),
  },
  (t) => [uniqueIndex("stock_alerts_unique").on(t.variantId, t.email)],
);

export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  productId: integer("product_id"),
  productTitle: text("product_title").notNull().default(""),
  name: text("name").notNull(),
  email: text("email").notNull(),
  body: text("body").notNull(),
  status: text("status").notNull().default("open"),
  createdAt: created(),
});

/** Bags that reached checkout. Completed ones point at their order. */
export const checkouts = pgTable("checkouts", {
  id: serial("id").primaryKey(),
  token: text("token").notNull().unique(),
  email: text("email").notNull(),
  phone: text("phone").notNull().default(""),
  name: text("name").notNull().default(""),
  lines: jsonb("lines").$type<CheckoutLine[]>().notNull().default([]),
  subtotalCents: integer("subtotal_cents").notNull().default(0),
  orderId: integer("order_id"),
  createdAt: created(),
  updatedAt: updated(),
});

export const events = pgTable(
  "events",
  {
    id: serial("id").primaryKey(),
    sessionId: text("session_id").notNull(),
    type: text("type").notNull(),
    productId: integer("product_id"),
    path: text("path").notNull().default(""),
    createdAt: created(),
  },
  (t) => [index("events_type_created_idx").on(t.type, t.createdAt)],
);

export const adminUsers = pgTable("admin_users", {
  id: serial("id").primaryKey(),
  passwordHash: text("password_hash").notNull(),
  createdAt: created(),
});

export const adminSessions = pgTable("admin_sessions", {
  id: serial("id").primaryKey(),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: created(),
});

export const media = pgTable("media", {
  id: text("id").primaryKey(),
  mime: text("mime").notNull(),
  bytes: bytea("bytes").notNull(),
  createdAt: created(),
});
