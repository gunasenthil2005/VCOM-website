/**
 * Creates every index defined in src/models (unique, compound, partial, TTL, text).
 * Uses createIndexes(), which ONLY ADDS indexes — it never drops indexes or
 * collections. (Mongoose syncIndexes() would drop unknown indexes, so it is
 * deliberately not used against shared databases.)
 *   node --env-file=.env.local --import tsx scripts/sync-indexes.ts
 */
import mongoose from "mongoose";
import "../src/models";

async function main() {
  const uri = process.env.MONGODB_URI;
  const dbName = process.env.MONGODB_DB_NAME;
  if (!uri || !dbName) throw new Error("Set MONGODB_URI and MONGODB_DB_NAME.");
  await mongoose.connect(uri, { dbName, autoIndex: false });
  for (const [name, model] of Object.entries(mongoose.models)) {
    await model.createCollection().catch(() => {});
    await model.createIndexes();
    console.info(`indexes ok: ${name} (${model.collection.collectionName})`);
  }
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
