import fs from "node:fs";
import path from "node:path";

const root = process.cwd();

const inputPath = path.join(
  root,
  "data",
  "processed",
  "wuwa-source-data.json"
);

const outputPath = path.join(
  root,
  "data",
  "processed",
  "wuwa-weapons-import.json"
);

if (!fs.existsSync(inputPath)) {
  console.error(`Source file not found: ${inputPath}`);
  process.exit(1);
}

const source = JSON.parse(fs.readFileSync(inputPath, "utf8"));

if (!Array.isArray(source?.weapons?.records)) {
  console.error("Invalid source: weapons.records must be an array.");
  process.exit(1);
}

const typeByPrefix = {
  "2101": "Broadblade",
  "2102": "Sword",
  "2103": "Pistols",
  "2104": "Gauntlets",
  "2105": "Rectifier",
};

const seenIds = new Set();
const seenNames = new Set();
const duplicateIds = [];
const duplicateNames = [];
const unknownTypes = [];

const records = source.weapons.records.map((record) => {
  const id = String(record.id ?? "").trim();
  const name = String(record.name ?? "").trim();

  if (!id || !name) {
    throw new Error(
      `Invalid weapon record: id and name are required. Record: ${JSON.stringify(record)}`
    );
  }

  if (seenIds.has(id)) duplicateIds.push(id);
  if (seenNames.has(name.toLowerCase())) duplicateNames.push(name);

  seenIds.add(id);
  seenNames.add(name.toLowerCase());

  const prefix = id.slice(0, 4);
  const type = typeByPrefix[prefix] ?? "Unknown";

  if (type === "Unknown") {
    unknownTypes.push({ id, name, prefix });
  }

  return {
    id,
    name,
    type,
    typeClassification:
      type === "Unknown" ? "unknown" : "inferred-from-id-prefix",
    source: "yuhkix/wuwa-ids",
  };
});

const output = {
  generatedAt: new Date().toISOString(),
  source: "yuhkix/wuwa-ids",
  sourceFile: "data/processed/wuwa-source-data.json",
  count: records.length,
  duplicateIds: [...new Set(duplicateIds)],
  duplicateNames: [...new Set(duplicateNames)],
  unknownTypes,
  note:
    "Contains source IDs, names, and inferred weapon types only. Rarity, passive effects, and images have not been verified.",
  records,
};

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, `${JSON.stringify(output, null, 2)}\n`, "utf8");

console.log("========== WUWA WEAPON IMPORT ==========");
console.log(`Input records:       ${source.weapons.records.length}`);
console.log(`Output records:      ${records.length}`);
console.log(`Duplicate IDs:       ${output.duplicateIds.length}`);
console.log(`Duplicate names:     ${output.duplicateNames.length}`);
console.log(`Unknown weapon type: ${unknownTypes.length}`);
console.log(`Output: ${path.relative(root, outputPath)}`);

if (unknownTypes.length > 0) {
  console.log("\nWeapons with unknown types:");
  console.table(unknownTypes);
}

if (output.duplicateIds.length > 0) {
  console.log("\nDuplicate IDs:");
  console.log(output.duplicateIds.join(", "));
}

if (output.duplicateNames.length > 0) {
  console.log("\nDuplicate names:");
  console.log(output.duplicateNames.join(", "));
}
