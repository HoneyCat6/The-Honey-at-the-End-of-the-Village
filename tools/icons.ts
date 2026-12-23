// Draws the install icons from public/icon.svg. Run it with `node tools/icons.ts` after changing the drawing.
import { readFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const drawing = await readFile('public/icon.svg', 'utf8');
const browser = await chromium.launch();
for (const size of [180, 192, 512]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>body{margin:0}svg{display:block;width:100vw;height:100vh}</style>${drawing}`);
  await page.screenshot({ path: `public/icon-${size}.png` });
}
await browser.close();
