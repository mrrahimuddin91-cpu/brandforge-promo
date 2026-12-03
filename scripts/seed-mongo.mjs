// Seed BrandForge products into MongoDB (v8.3.1).
// Usage (connection string NEVER goes in chat or in this file):
//   MONGODB_URI="mongodb+srv://USER:PASS@CLUSTER/brandforge" node scripts/seed-mongo.mjs
//   node scripts/seed-mongo.mjs --dry-run   (no DB needed: parses + prints what would be seeded)
// Reads workspace/your_files/brandforge-data-export/brandforge-products-mongo.jsonl
// (111 products, _id = slug) and enriches each doc with the tier pricing and
// extra fields (shortName, bestFor, colour, category) parsed from lib/data.ts,
// then upserts each one into brandforge.products, so re-running it is safe.
// Prints the final product count, then exits. Orders are NOT imported —
// they live only in the buyer's browser localStorage, not in this repo.
import { MongoClient } from "mongodb";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const dryRun = process.argv.includes("--dry-run");
const uri = process.env.MONGODB_URI ?? "";
if (!uri && !dryRun) {
  console.error("MONGODB_URI is not set. Set it in your shell and run again.");
  process.exit(1);
}

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(here, "..");
const file = join(repoRoot, "..", "your_files", "brandforge-data-export", "brandforge-products-mongo.jsonl");
const docs = readFileSync(file, "utf8")
  .split("\n")
  .map((line) => line.trim())
  .filter(Boolean)
  .map((line) => JSON.parse(line));

// --- Parse tier pricing + extra fields from lib/data.ts -----------------
// Product blocks start with `{\n  slug: "..."`; tiers are either inline
// `tiers: [{ qty: 25, price: 1.45 }, ...]` or multi-line. Bracket balance
// finds the end of the tiers array in either form.
const dataTs = readFileSync(join(repoRoot, "lib", "data.ts"), "utf8");
const blocks = dataTs.split(/(?=\{\s*\n\s*slug:)/);
const bySlug = new Map();
for (const block of blocks) {
  const slug = block.match(/slug:\s*"([^"]+)"/)?.[1];
  if (!slug || !block.includes("fromPrice:")) continue;
  const tiersStart = block.indexOf("tiers:");
  if (tiersStart === -1) continue;
  const arrStart = block.indexOf("[", tiersStart);
  let depth = 0;
  let arrEnd = -1;
  for (let i = arrStart; i < block.length; i++) {
    if (block[i] === "[") depth++;
    if (block[i] === "]") {
      depth--;
      if (depth === 0) {
        arrEnd = i;
        break;
      }
    }
  }
  if (arrEnd === -1) continue;
  const tiers = [...block.slice(arrStart, arrEnd + 1).matchAll(/\{\s*qty:\s*(\d+),\s*price:\s*([\d.]+)\s*\}/g)].map(
    ([, qty, price]) => ({ qty: Number(qty), price: Number(price) }),
  );
  const strField = (name) => block.match(new RegExp(`${name}:\\s*"([^"]*)"`))?.[1];
  const bestFor = block.match(/bestFor:\s*\[([^\]]*)\]/)?.[1];
  // Drop undefined fields (lanyards have no `category` in data.ts) so the
  // merge below never overwrites a value from the export file with undefined.
  const extra = Object.fromEntries(
    Object.entries({
      tiers,
      shortName: strField("shortName"),
      colour: strField("colour"),
      category: strField("category"),
      bestFor: bestFor ? [...bestFor.matchAll(/"([^"]*)"/g)].map(([, s]) => s) : undefined,
    }).filter(([, v]) => v !== undefined),
  );
  bySlug.set(slug, extra);
}

let missingTiers = 0;
const enriched = docs.map((doc) => {
  const extra = bySlug.get(doc._id);
  if (!extra?.tiers?.length) {
    missingTiers++;
    return doc;
  }
  return { ...doc, ...extra };
});

if (dryRun) {
  console.log(`Dry run: ${enriched.length} products from the export file.`);
  console.log(`  with tiers parsed from lib/data.ts: ${enriched.length - missingTiers}`);
  console.log(`  missing tiers: ${missingTiers}`);
  console.log("  sample:", JSON.stringify(enriched[0]));
  process.exit(0);
}

const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10000 });
try {
  await client.connect();
  const col = client.db("brandforge").collection("products");
  let upserted = 0;
  for (const doc of enriched) {
    const res = await col.updateOne({ _id: doc._id }, { $set: doc }, { upsert: true });
    if (res.upsertedCount > 0) upserted += 1;
  }
  const total = await col.countDocuments();
  console.log(`Seeded ${enriched.length} products (${upserted} new, ${missingTiers} without tiers). brandforge.products now holds ${total}.`);
} finally {
  await client.close();
}
