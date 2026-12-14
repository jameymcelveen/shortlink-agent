#!/usr/bin/env node
// Renders the page art listed in apps/web/src/app/pages/iso-art/page-art.ts
// into PNGs that are safe to commit: one per entry and look (day, night), at
// twice the size the pages show them. It also renders every icon the slide
// deck (apps/web/src/app/pages/slides/slides.deck.ts) names, larger, into
// public/slide-art. The Envato SVG files never enter the repo.
//
// Usage: npm run icons:render-pages
//   ISO_ICON_DIR  where the packs live (default ~/dev/assets/images/iso),
//                 laid out as <pack>/shadow/<id>.svg or <pack>/flat/<id>.svg
//                 (see docs/iso-icons.md)
//
// Needs Node 22.6 or later (it loads .ts files with type stripping) and
// Playwright with Chromium. Playwright is not a dependency of this repo; run
// it where it is installed.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  iconPngName,
  iconSourcePaths,
  recolorIcon,
} from '../../libs/showcase/metro-map/src/lib/icon-art.ts';
import { PAGE_ART } from '../../apps/web/src/app/pages/iso-art/page-art.ts';
import { deckArt, SLIDE_COLORS } from '../../apps/web/src/app/pages/slides/slides.deck.ts';

const PAGE_PX = 192;
const SLIDE_PX = 256;
const THEMES = ['day', 'night'];
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const source = process.env.ISO_ICON_DIR ?? join(homedir(), 'dev/assets/images/iso');
const targets = [
  { dir: join(root, 'apps/web/public/page-art'), px: PAGE_PX, wanted: new Map() },
  { dir: join(root, 'apps/web/public/slide-art'), px: SLIDE_PX, wanted: new Map() },
];

if (!existsSync(source)) {
  console.error(`No icon packs at ${source}. Set ISO_ICON_DIR to the folder that holds the packs.`);
  process.exit(1);
}

for (const art of Object.values(PAGE_ART)) {
  targets[0].wanted.set(`${art.icon} ${art.color}`, art);
}
for (const art of deckArt()) {
  const color = SLIDE_COLORS[art.color];
  targets[1].wanted.set(`${art.id} ${color}`, { icon: art.id, color });
}

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch();
const dataUrl = (svg) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;

let missing = 0;
let total = 0;
for (const { dir, px, wanted } of targets) {
  const page = await browser.newPage({ viewport: { width: px, height: px } });
  mkdirSync(dir, { recursive: true });
  for (const { icon, color } of wanted.values()) {
    total++;
    const file = iconSourcePaths(icon)
      .map((path) => join(source, path))
      .find((path) => existsSync(path));
    if (!file) {
      console.error(`miss  ${icon}: no SVG for it under ${source}`);
      missing++;
      continue;
    }
    const svg = readFileSync(file, 'utf8');
    for (const theme of THEMES) {
      await page.setContent(
        `<style>html,body{margin:0;background:transparent}</style>` +
          `<img id="i" width="${px}" height="${px}" src="${dataUrl(recolorIcon(svg, color, theme))}">`,
      );
      await page.waitForFunction(() => document.getElementById('i').complete);
      const png = await page.locator('#i').screenshot({ omitBackground: true });
      writeFileSync(join(dir, iconPngName(icon, color, theme)), png);
      console.log(`png   ${iconPngName(icon, color, theme)}`);
    }
  }
  await page.close();
}
await browser.close();
console.log(`\n${total - missing} of ${total} icons rendered to ${targets.map((t) => t.dir).join(' and ')}`);
process.exit(missing ? 1 : 0);
