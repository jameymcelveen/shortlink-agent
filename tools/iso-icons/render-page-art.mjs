#!/usr/bin/env node
// Renders the page art listed in apps/web/src/app/pages/iso-art/page-art.ts
// into PNGs that are safe to commit: one per entry and look (day, night), at
// twice the size the pages show them. The Envato SVG files never enter the
// repo.
//
// Usage: npm run icons:render-pages
//   ISO_ICON_DIR  where the packs live (default ~/dev/assets/images/iso),
//                 laid out as <pack>/shadow/<pack>-NN.svg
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
  iconSourcePath,
  recolorIcon,
} from '../../libs/showcase/metro-map/src/lib/icon-art.ts';
import { PAGE_ART } from '../../apps/web/src/app/pages/iso-art/page-art.ts';

const PX = 192;
const THEMES = ['day', 'night'];
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const source = process.env.ISO_ICON_DIR ?? join(homedir(), 'dev/assets/images/iso');
const target = join(root, 'apps/web/public/page-art');

if (!existsSync(source)) {
  console.error(`No icon packs at ${source}. Set ISO_ICON_DIR to the folder that holds the packs.`);
  process.exit(1);
}

const wanted = new Map();
for (const art of Object.values(PAGE_ART)) {
  wanted.set(`${art.icon} ${art.color}`, art);
}

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: PX, height: PX } });
mkdirSync(target, { recursive: true });

const dataUrl = (svg) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;

let missing = 0;
for (const { icon, color } of wanted.values()) {
  const file = join(source, iconSourcePath(icon));
  if (!existsSync(file)) {
    console.error(`miss  ${icon}: ${file} not found`);
    missing++;
    continue;
  }
  const svg = readFileSync(file, 'utf8');
  for (const theme of THEMES) {
    await page.setContent(
      `<style>html,body{margin:0;background:transparent}</style>` +
        `<img id="i" width="${PX}" height="${PX}" src="${dataUrl(recolorIcon(svg, color, theme))}">`,
    );
    await page.waitForFunction(() => document.getElementById('i').complete);
    const png = await page.locator('#i').screenshot({ omitBackground: true });
    writeFileSync(join(target, iconPngName(icon, color, theme)), png);
    console.log(`png   ${iconPngName(icon, color, theme)}`);
  }
}
await browser.close();
console.log(`\n${wanted.size - missing} of ${wanted.size} icons rendered to ${target}`);
process.exit(missing ? 1 : 0);
