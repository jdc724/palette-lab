// Dresses the site in a palette. Every pair used here is solved for contrast, like the palette itself.
import { LEVEL, contrast, hexToLch, lchToHex, maxChroma, nearest } from './color.js';

/** Colors for the deep areas of the site: the stage, page headings and footer. */
export function deepTheme(p) {
  const base = p.colors[0].hex;
  const { c, h } = hexToLch(base);
  const shade = (l, limit) => lchToHex({ l, c: Math.min(c, limit, maxChroma(l, h)), h });
  const bg = shade(0.225, 0.075);
  const ink = shade(0.975, 0.02);
  const atLeast = (ratio) => (x) => contrast(x, bg) >= ratio;
  const fill = nearest(base, (x) => atLeast(LEVEL.aa)(x) && contrast(bg, x) >= LEVEL.aa);
  return {
    bg,
    ink,
    mut: nearest(shade(0.8, 0.05), atLeast(LEVEL.aaa)),
    line: shade(0.36, 0.07),
    edge: nearest(shade(0.62, 0.07), atLeast(3)),
    soft: shade(0.28, 0.08),
    fill,
    onFill: bg,
  };
}

/** CSS custom properties for the whole site. */
export function siteTheme(p) {
  const both = (key) => `light-dark(${p.light[key]}, ${p.dark[key]})`;
  const role = (key) => `light-dark(${p.light.roles[0][key]}, ${p.dark.roles[0][key]})`;
  const deep = deepTheme(p);
  return {
    '--bg': both('bg'),
    '--ink': both('text'),
    '--mut': both('muted'),
    '--line': both('line'),
    '--edge': both('edge'),
    '--soft': both('surface'),
    '--fill': role('fill'),
    '--on-fill': role('onFill'),
    '--deep': deep.bg,
    '--deep-ink': deep.ink,
    '--deep-mut': deep.mut,
    '--deep-line': deep.line,
    '--deep-edge': deep.edge,
    '--deep-soft': deep.soft,
    '--deep-fill': deep.fill,
  };
}
