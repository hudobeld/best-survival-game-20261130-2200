// Emberfall Hollow — make.fun hand-in program.
//
// Copies game/ and screenshots/ from this repository into the output
// directory (MAKEFUN_OUTPUT_DIR, or /output in the grader) and writes
// dossier.json there with buildDossier from vendor/makefun-game.ts.
// The copy is deterministic: entries are walked in sorted order, stale
// output game/ and screenshots/ directories are removed first, and no
// timestamps or randomness enter the output bytes.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTreeSorted(from: string, to: string): void {
  mkdirSync(to, { recursive: true });
  const names = readdirSync(from).sort();
  for (const name of names) {
    const src = join(from, name);
    const dst = join(to, name);
    if (statSync(src).isDirectory()) {
      copyTreeSorted(src, dst);
    } else {
      cpSync(src, dst);
    }
  }
}

function handIn(name: string): void {
  const src = join(repoRoot, name);
  const dst = join(outputDir, name);
  if (!existsSync(src)) {
    throw new Error(`missing ${name}/ in repository`);
  }
  // Remove any stale copy so the output holds exactly this run's files.
  rmSync(dst, { recursive: true, force: true });
  copyTreeSorted(src, dst);
}

mkdirSync(outputDir, { recursive: true });
handIn('game');
handIn('screenshots');

// Fail loudly here rather than handing in an entry the gate would refuse:
// the game needs its entry page and at least one screenshot.
if (!existsSync(join(outputDir, 'game', 'index.html'))) {
  throw new Error('game/index.html missing from output');
}
if (readdirSync(join(outputDir, 'screenshots')).length === 0) {
  throw new Error('screenshots/ is empty');
}

const dossier = buildDossier(outputDir, CAPS);
writeFileSync(join(outputDir, 'dossier.json'), dossier);
