// main.ts — hands Duskline Lake Angler in: copies game/ and screenshots/
// into the output directory and writes dossier.json with the kit library.
// Node 22 standard library only; MAKEFUN_OUTPUT_DIR overrides /output
// when running outside the grader.

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, "game"), join(outputDir, "game"), { recursive: true });
cpSync(join(repoRoot, "screenshots"), join(outputDir, "screenshots"), { recursive: true });

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outputDir, "dossier.json"), dossier);

for (const required of ["game/index.html", "dossier.json"]) {
  if (!existsSync(join(outputDir, required))) {
    throw new Error(`duskline-lake-angler: ${required} missing from ${outputDir} after copy`);
  }
}
console.log(`duskline-lake-angler: game, screenshots and dossier.json (${dossier.length} bytes) written to ${outputDir}`);
