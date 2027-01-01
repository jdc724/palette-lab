// Browser tests: main features, keyboard use, page errors, sideways scrolling and axe accessibility rules.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { chromium } from 'playwright';
import { HARMONIES, STARTERS } from '../assets/js/data.js';
import { serve } from './serve.mjs';

const axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const server = await serve(0);
const url = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch();
const problems = [];

async function open(options) {
  const context = await browser.newContext({
    reducedMotion: 'reduce',
    permissions: ['clipboard-read', 'clipboard-write'],
    ...options,
  });
  const page = await context.newPage();
  page.on('pageerror', (e) => problems.push(`Script error: ${e.message}`));
  return page;
}
async function audit(page, label) {
  if (!(await page.evaluate('!!window.axe'))) await page.evaluate(axe);
  const found = await page.evaluate(
    `axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] }).then((r) => r.violations.map((v) => v.id + ': ' + v.nodes[0].html.slice(0, 160)))`,
  );
  problems.push(...found.map((f) => `${label}: ${f}`));
  if (await page.evaluate('document.documentElement.scrollWidth > innerWidth'))
    problems.push(`${label}: scrolls sideways`);
}
// Labels that spill out of their own box overlap their neighbors. Axe doesn't check for this.
async function checkLabels(page, label) {
  const spilled = await page.evaluate(() =>
    [...document.querySelectorAll('.chips span, .bands .name, .bands button, header nav a')]
      .filter((e) => e.scrollWidth > e.clientWidth + 1)
      .map((e) => e.textContent.trim()),
  );
  problems.push(...spilled.map((t) => `${label}: "${t}" doesn't fit`));
}
const go = async (page, view) => {
  await page.click(`header a[href="#${view}"]`);
  await page.waitForFunction((v) => document.activeElement.id === `h-${v}`, view);
};
const first = (page) => page.innerText('#colors li:first-child [data-label]');

try {
  // features
  const page = await open({ viewport: { width: 1300, height: 900 } });
  await page.goto(url);
  assert.ok(await page.isHidden('#connect'), 'the invitation leaves the first view clear');
  await page.evaluate(() => scrollTo(0, innerHeight));
  await page.waitForSelector('#connect:not([hidden])');
  await page.focus('#connect-close');
  await page.keyboard.press('Enter');
  assert.ok(await page.isHidden('#connect'), 'the invitation closes from the keyboard');

  await page.fill('#base', 'nope');
  await page.press('#base', 'Tab');
  assert.equal(await page.getAttribute('#base', 'aria-invalid'), 'true', 'a bad color is reported');
  assert.match(await page.innerText('#base-e'), /hex code/);
  await page.fill('#base', '#b3261e');
  await page.press('#base', 'Tab');
  assert.equal(await page.getAttribute('#base', 'aria-invalid'), null);
  assert.equal(await first(page), '#b3261e', 'a typed color is used exactly');
  await page.focus('input[name=harmony]:checked');
  while ((await page.getAttribute('input[name=harmony]:checked', 'value')) !== 'square')
    await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator('#colors li').count(), 4);
  assert.match(page.url(), /base=b3261e&harmony=square/, 'the address holds the palette');
  await page.reload();
  assert.equal(await first(page), '#b3261e', 'the address restores the palette');

  await page.click('#controls summary');
  await page.focus('#s-h');
  await page.keyboard.press('ArrowRight');
  assert.notEqual(await first(page), '#b3261e', 'the hue slider works from the keyboard');
  const worn = () => page.evaluate(() => getComputedStyle(document.body).getPropertyValue('--deep'));
  await page.click('#undo');
  assert.equal(await first(page), '#b3261e', 'undo goes back one step');
  const wheel = await page.locator('#wheel').boundingBox();
  await page.mouse.move(wheel.x + wheel.width * 0.5, wheel.y + wheel.height * 0.85);
  await page.mouse.down();
  await page.mouse.move(wheel.x + wheel.width * 0.2, wheel.y + wheel.height * 0.5, { steps: 4 });
  await page.mouse.up();
  const dragged = await first(page);
  const before = await worn();
  assert.notEqual(dragged, '#b3261e', 'dragging the wheel changes the base');
  await page.evaluate(() => (document.querySelector('#controls details').open = true));
  await page.check('#keep');
  await page.click('#shuffle');
  assert.equal(await first(page), dragged, 'the base can be kept');
  await page.uncheck('#keep');
  await page.click('#shuffle');
  assert.notEqual(await first(page), dragged, 'a new palette has a new base');
  assert.notEqual(await worn(), before, 'the page wears the new palette');

  await page.click('#colors li:first-child button');
  assert.equal(
    await page.evaluate('navigator.clipboard.readText()'),
    await page.inputValue('#base'),
    'hex codes copy',
  );
  await page.click('#save');
  await go(page, 'saved');
  assert.equal(await page.locator('#saved-list [data-open]').count(), 1);
  await page.fill('#n-0', 'My <b>palette</b>');
  await page.press('#n-0', 'Tab');
  await page.reload();
  assert.equal(await page.inputValue('#n-0'), 'My <b>palette</b>', 'saved palettes keep their names');
  await page.click('[data-remove]');
  assert.equal(await page.locator('#saved-list [data-open]').count(), 0);
  await page.click('#removed button');
  assert.equal(await page.locator('#saved-list [data-open]').count(), 1, 'removing can be undone');

  await go(page, 'contrast');
  assert.match(await page.innerText('#pairs-n'), /^(\d+) of \1 pairs pass/);
  await page.fill('#c-front', '#999');
  await page.fill('#c-back', '#fff');
  await page.press('#c-back', 'Tab');
  assert.match(await page.innerText('#c-out'), /2\.84:1/);
  await page.click('#c-use');
  assert.match(await page.innerText('#c-out'), /^4\.\d\d:1/, 'the suggested color passes');

  await go(page, 'export');
  const [file] = await Promise.all([page.waitForEvent('download'), page.click('#x-down')]);
  assert.match(readFileSync(await file.path(), 'utf8'), /--primary-text: #/);
  await page.goto(`${url}?base=%3Cscript%3E&harmony=nope#palette`);
  assert.equal(await page.locator('#colors li').count(), 3, 'a damaged link still opens');

  // accessibility
  const pages = [
    '',
    '?base=f2b705&harmony=square&mood=bolder&level=aaa',
    '#contrast',
    '#vision',
    '#export',
    '#saved',
    'guide.html',
    '404.html',
    'starters/',
    'harmonies/',
    ...STARTERS.map((s) => `starters/${s.slug}.html`),
    ...HARMONIES.map((h) => `harmonies/${h.slug}.html`),
  ];
  for (const [width, colorScheme] of [
    [1300, 'light'],
    [320, 'dark'],
  ]) {
    const view = await open({ viewport: { width, height: 800 }, colorScheme });
    await view.goto(url);
    await view.click('#save');
    for (const path of pages) {
      await view.goto('about:blank');
      await view.goto(url + path);
      await view.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)));
      await audit(view, `${path || 'home'} at ${width}px`);
      if (!path) {
        await view.fill('#base', 'x');
        await view.press('#base', 'Tab');
        await audit(view, `home with an error at ${width}px`);
      }
    }
  }
  const sizes = await open({});
  for (const width of [320, 375, 480, 640, 768, 1000, 1024, 1201, 1300, 1440, 1920]) {
    await sizes.setViewportSize({ width, height: 900 });
    for (const q of ['', '?base=5a2d52&harmony=square&mood=softer']) {
      await sizes.goto(url + q);
      await checkLabels(sizes, `home at ${width}px`);
    }
  }
  assert.deepEqual(problems, []);
  console.log(
    `Features work and ${pages.length} views have no automated accessibility violations at two widths.`,
  );
} finally {
  await browser.close();
  server.close();
}
