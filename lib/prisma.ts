import { PrismaClient } from "@prisma/client";

/*
  Prisma client accessor — graceful by design.

  The public journey never depends on a database. Persistence, dashboards, and
  admin activate the moment `DATABASE_URL` points at a MongoDB instance
  (e.g. MongoDB Atlas); without it, `getDb()` returns null and every caller
  degrades to a no-op / empty state instead of crashing.
*/

const globalForPrisma = globalThis as unknown as {
  __weqayaPrisma?: PrismaClient | null;
};

export function getDb(): PrismaClient | null {
  if (globalForPrisma.__weqayaPrisma !== undefined) {
    return globalForPrisma.__weqayaPrisma;
  }

  const url = process.env.DATABASE_URL?.trim();
  let client: PrismaClient | null = null;

  if (url) {
    try {
      client = new PrismaClient();
    } catch {
      client = null;
    }
  }

  globalForPrisma.__weqayaPrisma = client;
  return client;
}

/** Convenience for code paths that require the DB and handle null themselves. */
export function requireDb(): PrismaClient {
  const db = getDb();
  if (!db) throw new Error("DATABASE_NOT_CONFIGURED");
  return db;
}
