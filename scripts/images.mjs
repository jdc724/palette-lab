// Retakes the README screenshots, social card and touch icon: npm run images
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';

const server = await serve(0);
const url = `http://127.0.0.1:${server.address().port}/`;
const img = new URL('../assets/img/', import.meta.url).pathname;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' });
await page.addInitScript(() => localStorage.setItem('palette-lab-connect-closed', '1'));
const shot = async (path, name) => {
  await page.goto('about:blank');
  await page.goto(url + path);
  await page.evaluate('document.fonts.ready');
  await page.screenshot({ path: `${img}${name}.png` });
};
await shot('', 'screenshot-palette');
await shot('#contrast', 'screenshot-contrast');
await shot('#vision', 'screenshot-vision');

// social card: the real wheel beside the name
await page.goto('about:blank');
await page.goto(url);
await page.setViewportSize({ width: 1200, height: 630 });
await page.evaluate(() => {
  const wheel = document.getElementById('wheel');
  wheel.style.cssText = 'width:600px;max-width:none;margin:0';
  const words = document.createElement('div');
  words.innerHTML =
    '<p style="font-size:92px;font-weight:850;letter-spacing:-.045em;line-height:.95">Palette Lab</p><p style="font-size:34px;line-height:1.25;margin-top:24px">Harmonious color palettes that people can read</p>';
  document.body.replaceChildren(words, wheel);
  document.body.style.cssText =
    'display:grid;grid-template-columns:1fr 600px;align-items:center;gap:24px;height:630px;padding:0 15px 0 60px;background:#bdbdbd;overflow:hidden';
});
await page.screenshot({ path: `${img}social-card.png` });

await page.setViewportSize({ width: 180, height: 180 });
const icon = readFileSync(new URL('../assets/img/favicon.svg', import.meta.url), 'utf8');
await page.setContent(`<style>body{margin:0}svg{display:block;width:180px}</style>${icon}`);
await page.screenshot({ path: `${img}apple-touch-icon.png` });
await browser.close();
server.close();
