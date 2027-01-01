// Turns a generated palette into files people can use elsewhere.
import { ROLES, STEPS, contrast, pairs, ratioText, readableOn, scale } from './color.js';

const neutrals = ['bg', 'surface', 'line', 'edge', 'text', 'muted'];
const variables = (theme) => [
  ...neutrals.map((n) => [n, theme[n]]),
  ...theme.roles.flatMap((r, i) => [
    [ROLES[i], r.fill],
    [`on-${ROLES[i]}`, r.onFill],
    [`${ROLES[i]}-text`, r.text],
    [`${ROLES[i]}-soft`, r.soft],
  ]),
];
const declare = (theme, indent) =>
  variables(theme)
    .map(([name, hex]) => `${indent}--${name}: ${hex};`)
    .join('\n');

const css = (p) => `/* Made with Palette Lab. Text pairs meet ${p.target}:1, controls meet 3:1 (WCAG 2.1). */
:root {
  color-scheme: light dark;
${declare(p.light, '  ')}
}

@media (prefers-color-scheme: dark) {
  :root {
${declare(p.dark, '    ')}
  }
}
`;

const tailwind = (p) => `/* Tailwind CSS 4. Paste after @import "tailwindcss"; */
@theme {
${p.colors
  .map((c) =>
    scale(c.hex)
      .map((hex, i) => `  --color-${c.role}-${STEPS[i]}: ${hex};`)
      .join('\n'),
  )
  .join('\n\n')}
}
`;

// Design Tokens Community Group format, 2025.10
const token = (hex) => ({
  $type: 'color',
  $value: {
    colorSpace: 'srgb',
    components: [1, 3, 5].map((i) => +(parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(4)),
    hex,
  },
});
const group = (entries) => Object.fromEntries(entries.map(([name, hex]) => [name, token(hex)]));
const tokens = (p) =>
  `${JSON.stringify(
    {
      palette: group(p.colors.map((c) => [c.role, c.hex])),
      light: group(variables(p.light)),
      dark: group(variables(p.dark)),
    },
    null,
    2,
  )}\n`;

const swatches = (p) => {
  const w = 240;
  const cells = p.colors
    .map((c, i) => {
      const ink = readableOn(c.hex);
      return `  <rect x="${i * w}" width="${w}" height="240" fill="${c.hex}"/>
  <text x="${i * w + 20}" y="190" fill="${ink}">${c.role}</text>
  <text x="${i * w + 20}" y="216" fill="${ink}">${c.hex}</text>`;
    })
    .join('\n');
  const names = p.colors.map((c) => `${c.role} ${c.hex}`).join(', ');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${p.colors.length * w} 240" role="img" aria-label="Palette: ${names}" font-family="sans-serif" font-size="18">
${cells}
</svg>
`;
};

const report = (p) =>
  [
    'Theme,Use,Front color,Back color,Contrast ratio,Needed,Result',
    ...['light', 'dark'].flatMap((mode) =>
      pairs(p, mode).map((r) =>
        [
          mode,
          r.use,
          r.front,
          r.back,
          ratioText(contrast(r.front, r.back)),
          `${r.needs}:1`,
          r.passes ? 'Pass' : 'Fail',
        ].join(','),
      ),
    ),
    '',
  ].join('\r\n');

export const FORMATS = [
  {
    id: 'css',
    name: 'CSS variables',
    file: 'palette.css',
    type: 'text/css',
    make: css,
    note: 'Light and dark themes, ready for any website.',
  },
  {
    id: 'tailwind',
    name: 'Tailwind CSS theme',
    file: 'palette-tailwind.css',
    type: 'text/css',
    make: tailwind,
    note: 'Eleven steps per color for Tailwind CSS 4. Check contrast when you pair steps yourself.',
  },
  {
    id: 'tokens',
    name: 'Design tokens (JSON)',
    file: 'palette.tokens.json',
    type: 'application/json',
    make: tokens,
    note: 'The Design Tokens Community Group format, for design tools and build pipelines.',
  },
  {
    id: 'svg',
    name: 'Swatch sheet (SVG)',
    file: 'palette.svg',
    type: 'image/svg+xml',
    make: swatches,
    note: 'An image to drop into slides, documents or drawing software.',
  },
  {
    id: 'csv',
    name: 'Contrast report (CSV)',
    file: 'palette-contrast.csv',
    type: 'text/csv',
    make: report,
    note: 'Every checked pair and its ratio, for accessibility records.',
  },
];
