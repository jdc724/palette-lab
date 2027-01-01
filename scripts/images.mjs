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
  await page.waitForTimeout(1800);
  await page.screenshot({ path: `${img}${name}.png` });
};
await shot('', 'screenshot-palette');
await shot('#contrast', 'screenshot-contrast');
await shot('#vision', 'screenshot-vision');

// social card: the real first view, without the controls
await page.goto('about:blank');
await page.setViewportSize({ width: 1200, height: 630 });
await page.goto(url);
await page.evaluate(() => {
  const words = document.createElement('div');
  words.innerHTML =
    '<p style="font:100px/.95 var(--display);letter-spacing:-.04em">Palette Lab</p><p style="font-size:33px;line-height:1.25;margin-top:26px">Color everyone can read</p>';
  const wheel = document.getElementById('wheel');
  wheel.style.cssText = 'width:640px;max-width:none';
  document.body.className = 'deep';
  document.body.replaceChildren(words, wheel);
  document.body.style.cssText =
    'display:grid;grid-template-columns:1fr 640px;align-items:center;height:630px;padding:0 0 0 56px;overflow:hidden';
});
await page.waitForTimeout(1800);
await page.screenshot({ path: `${img}social-card.png` });

await page.setViewportSize({ width: 180, height: 180 });
const icon = readFileSync(new URL('../assets/img/favicon.svg', import.meta.url), 'utf8');
await page.setContent(`<style>body{margin:0}svg{display:block;width:180px}</style>${icon}`);
await page.screenshot({ path: `${img}apple-touch-icon.png` });
await browser.close();
server.close();
