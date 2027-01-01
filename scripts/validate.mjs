// Checks the content in assets/js/data.js and every internal link in the built pages.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { HARMONY, LEVEL, MOOD, cleanSettings, parseHex, visionTypes } from '../assets/js/color.js';
import { HARMONIES, LEVELS, MOODS, STARTERS, VISION_TYPES } from '../assets/js/data.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const errors = [];
const need = (ok, message) => ok || errors.push(message);
const same = (items, keys, what) =>
  need(
    items
      .map((i) => i.id)
      .sort()
      .join() === [...keys].sort().join(),
    `${what}: data.js and color.js must list the same ids`,
  );

same(HARMONIES, Object.keys(HARMONY), 'Harmonies');
same(MOODS, Object.keys(MOOD), 'Companion settings');
same(LEVELS, Object.keys(LEVEL), 'Contrast levels');
same(VISION_TYPES, visionTypes, 'Color vision types');
need(new Set(STARTERS.map((s) => s.slug)).size === STARTERS.length, 'Starter slugs must be unique');
for (const s of STARTERS) {
  need(/^[a-z0-9-]+$/.test(s.slug), `${s.slug}: use lowercase letters, numbers and hyphens`);
  need(parseHex(s.settings.base), `${s.slug}: base must be a hex color`);
  need(
    JSON.stringify(cleanSettings(s.settings)) === JSON.stringify(s.settings),
    `${s.slug}: unknown or missing setting`,
  );
  need(s.name && s.about && s.fits, `${s.slug}: needs a name, about and fits`);
}

const files = [
  'index.html',
  'guide.html',
  ...['starters', 'harmonies'].flatMap((d) => readdirSync(join(ROOT, d)).map((f) => `${d}/${f}`)),
];
const text = new Map(files.map((f) => [f, readFileSync(join(ROOT, f), 'utf8')]));
const titles = new Map();
for (const [file, html] of text) {
  const title = html.match(/<title>(.*?)<\/title>/)[1];
  need(!titles.has(title), `${file}: same title as ${titles.get(title)}`);
  titles.set(title, file);
  const description = html.match(/<meta name="description" content="(.*?)"/)[1];
  need(description.length <= 175, `${file}: description is ${description.length} characters`);
  for (const [, json] of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g))
    JSON.parse(json);
  for (const [, href] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (/^(https?:|mailto:)/.test(href)) continue;
    const [path, hash] = href.replace(/\?[^#]*/, '').split('#');
    let target = path ? normalize(join(dirname(file), path)) : file;
    if (target === '.' || target === './') target = 'index.html';
    if (target.endsWith('/')) target = join(target, 'index.html');
    need(existsSync(join(ROOT, target)), `${file}: broken link ${href}`);
    if (hash) {
      const ids = target === 'index.html' ? [`v-${hash}`, hash] : [hash];
      need(
        ids.some((id) => text.get(target)?.includes(`id="${id}"`)),
        `${file}: no section for ${href}`,
      );
    }
  }
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(
  `${STARTERS.length} starters, ${HARMONIES.length} harmonies and ${files.length} pages are valid.`,
);
