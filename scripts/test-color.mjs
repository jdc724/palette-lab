// Color engine tests: known values, then the promises checked on hundreds of base colors.
import assert from 'node:assert/strict';
import {
  DISTINCT,
  HARMONY,
  LEVEL,
  MOOD,
  closestPair,
  cleanSettings,
  contrast,
  generate,
  hexToLch,
  lchToHex,
  nearest,
  pairs,
  parseHex,
  ratioText,
  readableOn,
  scale,
  visionTypes,
} from '../assets/js/color.js';
import { deepTheme } from '../assets/js/theme.js';
import { FORMATS } from '../assets/js/export.js';

// known values
assert.equal(contrast('#000000', '#ffffff'), 21);
assert.equal(ratioText(contrast('#767676', '#ffffff')), '4.54:1');
assert.equal(ratioText(4.4999), '4.49:1', 'ratios round down');
const red = hexToLch('#ff0000');
assert.ok(
  Math.abs(red.l - 0.628) < 0.001 && Math.abs(red.c - 0.2577) < 0.001 && Math.abs(red.h - 29.23) < 0.05,
);
assert.equal(parseHex(' 0B7 '), '#00bb77');
assert.equal(parseHex('#12345'), null);
assert.equal(
  nearest('#777777', () => false),
  null,
);
assert.equal(
  cleanSettings({ base: '<script>', harmony: 'constructor' }).harmony,
  'split',
  'bad links fall back',
);

// repeatable random numbers, so a failure can be reproduced
let seed = 20270101;
const random = () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};
const bases = ['#000000', '#ffffff', '#808080', '#777777', '#ffff00', '#0000ff', '#00ff00', '#ff00ff'];
while (bases.length < 120)
  bases.push(
    `#${Math.floor(random() * 2 ** 24)
      .toString(16)
      .padStart(6, '0')}`,
  );

let count = 0;
let checked = 0;
for (const base of bases) {
  assert.equal(lchToHex(hexToLch(base)), base, `${base} survives a round trip`);
  assert.ok(contrast(readableOn(base), base) >= 4.5, `${base} has a readable label color`);
  assert.equal(new Set(scale(base)).size, 11, `${base} has eleven different steps`);
  for (const harmony of Object.keys(HARMONY))
    for (const mood of Object.keys(MOOD))
      for (const level of Object.keys(LEVEL)) {
        const p = generate({ base, harmony, mood, level });
        const label = `${base} ${harmony} ${mood} ${level}`;
        count++;
        assert.equal(p.colors[0].hex, base, `${label}: the base color is kept`);
        for (const mode of ['light', 'dark'])
          for (const pair of pairs(p, mode)) {
            checked++;
            assert.ok(pair.passes, `${label} ${mode}: ${pair.use} is ${ratioText(pair.ratio)}`);
          }
        const d = deepTheme(p);
        for (const [name, front, back, needs] of [
          ['text', d.ink, d.bg, 7],
          ['text on fields', d.ink, d.soft, 7],
          ['muted text', d.mut, d.bg, 7],
          ['borders', d.edge, d.bg, 3],
          ['button label', d.onFill, d.fill, 4.5],
        ])
          assert.ok(contrast(front, back) >= needs, `${label}: site ${name} on the deep areas`);
        for (const type of visionTypes)
          assert.ok(
            closestPair(
              p.colors.map((c) => c.hex),
              type,
            ).difference >=
              DISTINCT - 0.001,
            `${label}: two colors look alike (${type})`,
          );
      }
}

// exports
const sample = generate({});
for (const f of FORMATS)
  assert.ok(
    f.make(sample).includes(f.id === 'tailwind' ? '--color-primary-500' : sample.settings.base),
    f.name,
  );
const tokens = JSON.parse(FORMATS.find((f) => f.id === 'tokens').make(sample));
assert.equal(tokens.palette.primary.$value.hex, sample.settings.base);

console.log(`${count} palettes keep their promises across ${checked} contrast pairs.`);
