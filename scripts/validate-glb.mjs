// Checks a GLB against its model spec (docs/ASSET_PIPELINE.md, section 5).
// Run: node scripts/validate-glb.mjs <file.glb> <specId>
//   e.g. node scripts/validate-glb.mjs public/models/sample-terrace.glb sample-terrace-glb-v1
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createJiti } from "jiti";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const jiti = createJiti(import.meta.url, { alias: { "@": resolve(root, "src") } });
const [file, specId] = process.argv.slice(2);
if (!file || !specId) {
  console.error("Usage: node scripts/validate-glb.mjs <file.glb> <specId>");
  process.exit(2);
}
const { getModelSpec } = await jiti.import(resolve(root, "src/lib/data.ts"));
const { readGlb, validateGlb, GLB_LIMITS } = await jiti.import(resolve(root, "src/viewer/spec/glb.ts"));
const spec = await getModelSpec(specId);
if (!spec) {
  console.error(`Unknown spec "${specId}"`);
  process.exit(2);
}
const glb = readGlb(new Uint8Array(readFileSync(resolve(file))));
const errors = validateGlb(spec, glb);
console.log(`${file}: ${(glb.bytes / 1024).toFixed(1)} KB, ${glb.triangles} triangles, ${glb.nodeNames.length} nodes`);
if (glb.bytes > GLB_LIMITS.targetBytes) console.warn(`Warning: above the 8 MB size target`);
if (errors.length) {
  for (const e of errors) console.error(`  ✗ ${e}`);
  process.exit(1);
}
console.log("  ✓ all required nodes present, within budgets");
