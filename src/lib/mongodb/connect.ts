import "server-only";
import mongoose from "mongoose";
import { env } from "@/config/env";

/**
 * Serverless-safe connection reuse. On Vercel each warm function instance keeps
 * one pooled connection on globalThis instead of opening one per request.
 */
type Cache = { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null };

const globalForMongo = globalThis as unknown as { __vcomMongo?: Cache };
const cache: Cache = globalForMongo.__vcomMongo ?? { conn: null, promise: null };
globalForMongo.__vcomMongo = cache;

// Unknown filter paths are dropped. NoSQL-operator injection is prevented at the
// edge of every route: all user input is parsed by strict Zod schemas into
// primitive strings/numbers, so a client can never smuggle an object such as
// {"$ne": null} into a query. See docs/SECURITY.md §NoSQL injection.
mongoose.set("strictQuery", true);

export async function connectDB(): Promise<typeof mongoose> {
  if (cache.conn) return cache.conn;
  if (!cache.promise) {
    const { MONGODB_URI, MONGODB_DB_NAME } = env();
    cache.promise = mongoose.connect(MONGODB_URI, {
      dbName: MONGODB_DB_NAME,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 8_000,
      // Mongoose calls createIndex() for every schema index when a model is first
      // used. createIndex is idempotent and ADDITIVE (it never drops anything), so
      // a fresh database gets its unique/TTL indexes without a manual step. On
      // large production datasets, prefer `npm run db:indexes` and set this false.
      autoIndex: true,
    });
  }
  try {
    cache.conn = await cache.promise;
  } catch (err) {
    cache.promise = null;
    throw err;
  }
  return cache.conn;
}
