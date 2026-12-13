#!/usr/bin/env node
// Copies the licensed iso icons that the metro maps use into the web app's
// git-ignored icon folder, so `nx serve web` and a local build show them.
//
// The icons are Envato art. They are never committed. This script reads only
// the icon ids from the map files and copies those few SVGs from a local copy
// of the packs.
//
// Usage: npm run icons:sync
//   ISO_ICON_DIR  where the packs live (default ~/dev/assets/images/iso),
//                 laid out as <pack>/shadow/<pack>-NN.svg
//   ISO_ICON_OUT  where to copy them (default apps/web/public/iso-icons)

import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const source = process.env.ISO_ICON_DIR ?? join(homedir(), 'dev/assets/images/iso');
const target = resolve(root, process.env.ISO_ICON_OUT ?? 'apps/web/public/iso-icons');
const anchorsFile = join(root, 'libs/showcase/metro-map/src/lib/iso-icon-anchors.ts');
const ICON_ID = /^([a-z]+)-[a-z0-9-]+$/;

function findMapFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      return entry.name === 'node_modules' || entry.name === 'iso-icons' ? [] : findMapFiles(path);
    }
    return entry.name.endsWith('.map.json') ? [path] : [];
  });
}

const maps = [...findMapFiles(join(root, 'apps')), ...findMapFiles(join(root, 'libs'))];
const ids = new Set(
  maps.flatMap((file) =>
    (JSON.parse(readFileSync(file, 'utf8')).stations ?? []).map((s) => s.icon).filter(Boolean),
  ),
);
const anchors = readFileSync(anchorsFile, 'utf8');

if (!existsSync(source)) {
  console.error(`No icon packs at ${source}. Set ISO_ICON_DIR to the folder that holds the packs.`);
  process.exit(1);
}

let missing = 0;
for (const id of [...ids].sort()) {
  const match = ICON_ID.exec(id);
  if (!match) {
    console.error(`skip  ${id}: not an icon id such as security-46`);
    missing++;
    continue;
  }
  const relative = join(match[1], 'shadow', `${id}.svg`);
  const from = join(source, relative);
  if (!existsSync(from)) {
    console.error(`miss  ${id}: ${from} not found`);
    missing++;
    continue;
  }
  mkdirSync(dirname(join(target, relative)), { recursive: true });
  copyFileSync(from, join(target, relative));
  const note = anchors.includes(`'${id}'`) ? '' : '  (no measured anchor yet: add one to iso-icon-anchors.ts)';
  console.log(`copy  ${relative}${note}`);
}

console.log(`${ids.size - missing} of ${ids.size} icons copied to ${target}`);
process.exit(missing ? 1 : 0);
