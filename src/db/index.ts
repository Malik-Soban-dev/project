import { drizzle as drizzlePg, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { Pool } from "pg";

/**
 * Production behaviour is unchanged: when DATABASE_URL is set, the shop talks
 * to real PostgreSQL through a pg Pool.
 *
 * When DATABASE_URL is absent (local preview with no Postgres running), fall
 * back to an embedded PGlite instance — PostgreSQL compiled to WebAssembly —
 * persisted under `.aasra-db/`. That keeps the storefront, checkout and admin
 * working end-to-end for previews; its data is local-only demo data. Set
 * DATABASE_URL to switch back to a real database.
 */

const databaseUrl = process.env.DATABASE_URL;

type Db = NodePgDatabase<Record<string, never>>;

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
  __aasraPglite?: PGlite;
  __aasraPgliteDb?: Db;
  __aasraPglitePool?: Pool;
};

/** Minimal pg-Pool shaped shim over the single PGlite connection, for bootstrap/seed. */
function pglitePool(client: PGlite): Pool {
  const query = async (text: string, params?: unknown[]) => {
    await client.waitReady;
    // PGlite's query() is a prepared statement: one command only. The schema
    // bootstrap sends a whole multi-statement script, which pg accepts but
    // query() rejects — exec() runs those. Bootstrap/seed calls are
    // parameter-less, so they can safely go through exec().
    const multiStatement = /;\s*\S/.test(text);
    if (multiStatement && !params?.length) {
      const results = await client.exec(text);
      const last = results[results.length - 1];
      return { rows: last?.rows ?? [] };
    }
    const result = await client.query(text as never, params as never);
    return { rows: result.rows };
  };
  const shim = {
    connect: async () => ({
      query,
      release: () => undefined,
    }),
    query,
  };
  return shim as unknown as Pool;
}

function createPglite(): { db: Db; pool: Pool } {
  const client =
    globalForDb.__aasraPglite ??
    new PGlite({
      dataDir: ".aasra-db",
      extensions: { pg_trgm },
    });
  globalForDb.__aasraPglite = client;

  globalForDb.__aasraPglitePool ??= pglitePool(client);
  globalForDb.__aasraPgliteDb ??= drizzlePglite(client) as unknown as Db;
  return { db: globalForDb.__aasraPgliteDb, pool: globalForDb.__aasraPglitePool };
}

const local = databaseUrl ? null : createPglite();

export const pool: Pool =
  local?.pool ??
  (globalForDb.__arenaNextJsPostgresqlPool ??
    new Pool({
      connectionString: databaseUrl,
    }));

if (!local && process.env.NODE_ENV !== "production") {
  globalForDb.__arenaNextJsPostgresqlPool = pool;
}

export const db: Db = local?.db ?? drizzlePg(pool);
