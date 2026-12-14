#!/usr/bin/env node
// Renders the iso icons the metro maps and the dev workflow use into small
// PNGs that are safe to commit: one per icon, color and look, at twice the
// size the page shows them. The Envato SVG files themselves never enter the repo.
//
// Usage: npm run icons:render
//   ISO_ICON_DIR  where the packs live (default ~/dev/assets/images/iso),
//                 laid out as <pack>/shadow/<id>.svg or <pack>/flat/<id>.svg
//                 (see docs/iso-icons.md)
//
// It also measures each icon's anchor (the center of its isometric
// footprint) and prints any that iso-icon-anchors.ts does not have yet.
//
// Needs Node 24 (it loads a .ts file directly) and Playwright with Chromium.
// Playwright is not a dependency of this repo; run it where it is installed.

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  iconPngName,
  iconSourcePaths,
  recolorIcon,
} from '../../libs/showcase/metro-map/src/lib/icon-art.ts';

const PX = 128;
const THEMES = ['night', 'day'];
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const source = process.env.ISO_ICON_DIR ?? join(homedir(), 'dev/assets/images/iso');
const target = join(root, 'apps/web/public/metro-icons');
const anchorsFile = readFileSync(
  join(root, 'libs/showcase/metro-map/src/lib/iso-icon-anchors.ts'),
  'utf8',
);

function findMapFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      return entry.name === 'node_modules' ? [] : findMapFiles(path);
    }
    return entry.name.endsWith('.map.json') || entry.name.endsWith('.workflow.json')
      ? [path]
      : [];
  });
}

// Every (icon, color) pair any map or workflow uses. A metro map station
// takes its home line's color; a workflow station names its own color.
const wanted = new Map();
for (const file of [...findMapFiles(join(root, 'apps')), ...findMapFiles(join(root, 'libs'))]) {
  const map = JSON.parse(readFileSync(file, 'utf8'));
  const colors = new Map((map.lines ?? []).map((l) => [l.id, l.color]));
  for (const s of map.stations ?? []) {
    const color = s.color ?? colors.get(s.line);
    if (s.icon && color) {
      wanted.set(`${s.icon} ${color}`, { id: s.icon, color });
    }
  }
}

if (!existsSync(source)) {
  console.error(`No icon packs at ${source}. Set ISO_ICON_DIR to the folder that holds the packs.`);
  process.exit(1);
}

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: PX, height: PX } });
mkdirSync(target, { recursive: true });

const dataUrl = (svg) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
async function show(svg) {
  await page.setContent(
    `<style>html,body{margin:0;background:transparent}</style>` +
      `<img id="i" width="${PX}" height="${PX}" src="${dataUrl(svg)}">`,
  );
  await page.waitForFunction(() => document.getElementById('i').complete);
}

let missing = 0;
const measured = new Map();
for (const { id, color } of wanted.values()) {
  const file = iconSourcePaths(id)
    .map((path) => join(source, path))
    .find((path) => existsSync(path));
  if (!file) {
    console.error(`miss  ${id}: no SVG for it under ${source}`);
    missing++;
    continue;
  }
  const svg = readFileSync(file, 'utf8');
  for (const theme of THEMES) {
    await show(recolorIcon(svg, color, theme));
    const png = await page.locator('#i').screenshot({ omitBackground: true });
    writeFileSync(join(target, iconPngName(id, color, theme)), png);
    console.log(`png   ${iconPngName(id, color, theme)}`);
  }
  if (!anchorsFile.includes(`'${id}'`) && !measured.has(id)) {
    // Measure without the shadow. Shadows are pattern fills, and their ids
    // vary per pack (New_Pattern_Swatch_N, p0), so drop every pattern fill.
    const patterns = [...svg.matchAll(/<pattern[^>]*\bid="([^"]+)"/g)].map((m) => m[1]);
    let bare = svg;
    for (const id of patterns) {
      bare = bare.split(`url(#${id})`).join('none');
    }
    await show(bare);
    const box = await page.evaluate((px) => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = px;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(document.getElementById('i'), 0, 0, px, px);
      const data = ctx.getImageData(0, 0, px, px).data;
      let l = px;
      let r = 0;
      let t = px;
      let b = 0;
      for (let y = 0; y < px; y++) {
        for (let x = 0; x < px; x++) {
          if (data[(y * px + x) * 4 + 3] > 8) {
            l = Math.min(l, x);
            r = Math.max(r, x + 1);
            t = Math.min(t, y);
            b = Math.max(b, y + 1);
          }
        }
      }
      return { l: l / px, r: r / px, t: t / px, b: b / px };
    }, PX);
    const round = (n) => Math.round(n * 1000) / 1000;
    measured.set(id, {
      cx: round((box.l + box.r) / 2),
      cy: round(box.b - 0.289 * (box.r - box.l)),
      l: round(box.l),
      r: round(box.r),
      t: round(box.t),
      b: round(box.b),
    });
  }
}
await browser.close();

for (const [id, a] of measured) {
  console.log(
    `\nAdd to iso-icon-anchors.ts:\n  '${id}': { cx: ${a.cx}, cy: ${a.cy}, bbox: { l: ${a.l}, r: ${a.r}, t: ${a.t}, b: ${a.b} } },`,
  );
}
console.log(`\n${wanted.size - missing} of ${wanted.size} icons rendered to ${target}`);
process.exit(missing ? 1 : 0);
