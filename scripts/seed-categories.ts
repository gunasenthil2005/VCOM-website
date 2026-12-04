/**
 * Upserts the default categories. Idempotent and NON-destructive: existing
 * categories are updated in place, nothing is deleted.
 *   npm run db:seed   (reads .env.local via --env-file in the npm script runner or your shell)
 */
import mongoose from "mongoose";
import { DEFAULT_CATEGORIES } from "../src/config/categories";
import { Category } from "../src/models/content";

async function main() {
  const uri = process.env.MONGODB_URI;
  const dbName = process.env.MONGODB_DB_NAME;
  if (!uri || !dbName) throw new Error("Set MONGODB_URI and MONGODB_DB_NAME (e.g. `node --env-file=.env.local`).");
  await mongoose.connect(uri, { dbName });
  let i = 0;
  for (const c of DEFAULT_CATEGORIES) {
    await Category.updateOne(
      { slug: c.slug },
      { $set: { name: c.name, description: c.description, icon: c.icon, hue: c.hue, sensitive: "sensitive" in c ? c.sensitive : false, order: i++ } },
      { upsert: true },
    );
  }
  console.info(`Seeded ${DEFAULT_CATEGORIES.length} categories into ${dbName}.`);
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
