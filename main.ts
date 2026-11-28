// Standalone builder for the Brasil em Números entry.
// It packages the static site and its screenshots, then asks the vendored library
// to produce the canonical dossier the make.fun scorer reads.

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const projectRoot = fileURLToPath(new URL('.', import.meta.url));

// Accept `--out PATH` / `--out=PATH`, then fall back to the environment, then ./out.
function destination(argv) {
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--out') {
      if (!argv[i + 1]) throw new Error('--out needs a directory path');
      return argv[i + 1];
    }
    if (arg.startsWith('--out=')) return arg.slice('--out='.length);
  }
  return process.env.MAKEFUN_OUTPUT_DIR || './out';
}

export function build(outDir) {
  const target = resolve(outDir);
  if (target === resolve(projectRoot)) throw new Error('Output directory must differ from the project root');

  mkdirSync(target, { recursive: true });

  // Copy cleanly so a rebuild never keeps files from an older submission.
  for (const folder of ['app', 'screenshots']) {
    const from = join(projectRoot, folder);
    const to = join(target, folder);
    rmSync(to, { recursive: true, force: true });
    mkdirSync(to, { recursive: true });
    if (existsSync(from)) cpSync(from, to, { recursive: true });
  }
  const caps = {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  };
  writeFileSync(join(target, 'dossier.json'), buildDossier(target, caps));
  return target;
}

if (import.meta.url === new URL(`file://${resolve(process.argv[1])}`).href) {
  const out = build(destination(process.argv.slice(2)));
  console.log(`Built submission in ${out}: static app and screenshots copied, dossier.json written.`);
}
