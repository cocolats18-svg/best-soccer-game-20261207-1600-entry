// Harbour Lights Cup — the hand-in program (Node 22, standard
// library only). It copies this repository's game/ and screenshots/
// beside itself into the output directory (or $MAKEFUN_OUTPUT_DIR
// outside the grader) and writes /output/dossier.json with the
// vendored make.fun library. The dossier must match what the
// scorer rebuilds, byte for byte, so this program adds nothing
// of its own to the output beyond those three things.
//
// Run locally before submitting:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this bounty: only text_max_bytes shapes the
// dossier's bytes; the rest refuse an entry the scorer would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(name: string): void {
  const from = join(repoRoot, name);
  const to = join(outputDir, name);
  if (!existsSync(from)) return;
  // Clear any stale output first so a second run never carries
  // files a removed screenshot or game file left behind.
  rmSync(to, { recursive: true, force: true });
  mkdirSync(to, { recursive: true });
  cpSync(from, to, { recursive: true });
}

mkdirSync(outputDir, { recursive: true });
copyTree('game');
copyTree('screenshots');

try {
  writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  // buildDossier stops at the first refusal, so list every refusal
  // this entry has before giving up — the local run is where the
  // maker reads them, since the grader only keeps the output.
  const problems = collectRefusals(outputDir, caps);
  const lines = problems.length > 0
    ? problems.map((p) => `  ${p}`)
    : [`  ${error.message}`];
  console.error(
    [
      'main.ts: no dossier.json written: buildDossier refuses this entry:',
      ...lines,
      `(buildDossier stopped at the first it met: ${error.message})`,
    ].join('\n'),
  );
  process.exitCode = 1;
}

// ---- refusal check: a second, independent walk over the output ----

// Every refusal buildDossier would make of `dir` under `caps`, one
// line each. It reads only directory listings, file sizes, and the
// first bytes of each screenshot — never the game source itself.
function collectRefusals(dir: string, caps: DossierCaps): string[] {
  const found: string[] = [];
  const fmt = (n: number): string => n.toLocaleString('en-US');

  const gameDir = join(dir, 'game');
  let gameStat;
  try {
    gameStat = lstatSync(gameDir);
  } catch {
    gameStat = null;
  }
  if (!gameStat || !gameStat.isDirectory()) {
    found.push('dossier: game/ is missing or not a directory');
  } else {
    let entries = 0;
    let totalBytes = 0;
    let indexHtmlBytes: number | null = null;
    const walk = (rel: string): void => {
      const here = rel === '' ? gameDir : join(gameDir, rel);
      let listing;
      try {
        listing = readdirSync(here, { withFileTypes: true });
      } catch {
        found.push(`dossier: game/${rel === '' ? '' : `${rel}/`} cannot be read`);
        return;
      }
      for (const entry of listing) {
        const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
        if (Buffer.byteLength(path) > (caps.game_path_max_bytes ?? 1000)) {
          found.push(`dossier cap: game/${path} is a path of ${fmt(Buffer.byteLength(path))} bytes (max ${fmt(caps.game_path_max_bytes ?? 1000)})`);
        }
        entries++;
        const full = join(gameDir, path);
        const st = lstatSync(full);
        if (st.isDirectory()) walk(path);
        else if (st.isFile()) {
          totalBytes += st.size;
          if (path === 'index.html') indexHtmlBytes = st.size;
        } else {
          found.push(`dossier: game/${path} is a symbolic link or special file`);
        }
      }
    };
    walk('');
    if (entries > (caps.game_max_files ?? Infinity)) {
      found.push(`dossier cap: game/ has ${fmt(entries)} files and directories (max ${fmt(caps.game_max_files ?? 0)})`);
    }
    if (totalBytes > (caps.game_max_bytes ?? Infinity)) {
      found.push(`dossier cap: game/ files come to ${fmt(totalBytes)} bytes (max ${fmt(caps.game_max_bytes ?? 0)})`);
    }
    if (indexHtmlBytes === null) found.push('dossier: game/index.html is missing');
    else if (indexHtmlBytes > 1024 * 1024) {
      found.push(`dossier cap: game/index.html is ${fmt(indexHtmlBytes)} bytes (max 1,048,576)`);
    }
  }

  const shotsDir = join(dir, 'screenshots');
  let shotsStat;
  try {
    shotsStat = lstatSync(shotsDir);
  } catch {
    shotsStat = null;
  }
  if (!shotsStat || !shotsStat.isDirectory()) {
    found.push('dossier: screenshots/ is missing or not a directory');
  } else {
    const names = readdirSync(shotsDir)
      .filter((n) => !n.startsWith('.'))
      .sort();
    if (names.length === 0) found.push('dossier: screenshots/ holds no image');
    if (names.length > (caps.screenshots?.max ?? 4)) {
      found.push(`dossier cap: screenshots/ has ${names.length} files (max ${caps.screenshots?.max ?? 4})`);
    }
    for (const name of names) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        found.push(`dossier: screenshots/${name} has a name outside letters, digits and . _ -`);
      }
      const full = join(shotsDir, name);
      const size = lstatSync(full).size;
      if (size > (caps.screenshots?.max_bytes ?? 262144)) {
        found.push(`dossier cap: screenshots/${name} is ${fmt(size)} bytes (max ${fmt(caps.screenshots?.max_bytes ?? 262144)})`);
      }
      const head = readFileSync(full).subarray(0, 3);
      const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e;
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) {
        found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
      }
    }
  }
  return found;
}
