// Generative poster art. The same palette always makes the same picture.
const T = 100;

function randomFrom(text) {
  let s = 2166136261;
  for (const ch of text) s = Math.imul(s ^ ch.charCodeAt(0), 16777619);
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const quarter = (r, fill) => `<path d="M0 0H${r}A${r} ${r} 0 0 1 0 ${r}Z" fill="${fill}"/>`;
const SHAPES = [
  (a) => quarter(T, a),
  (a, b) => quarter(T, a) + quarter(66, b) + quarter(33, a),
  (a) =>
    `<path d="M0 50A50 50 0 0 1 100 50Z" fill="${a}"/><path d="M0 100A50 50 0 0 1 100 100Z" fill="${a}"/>`,
  (a, b) => `<circle cx="50" cy="50" r="50" fill="${a}"/><circle cx="50" cy="50" r="20" fill="${b}"/>`,
  (a) => `<path d="M0 0A100 100 0 0 1 100 100A100 100 0 0 1 0 0Z" fill="${a}"/>`,
  (a) => `<path d="M0 0H100L0 100Z" fill="${a}"/>`,
  (a) =>
    [0, 1, 2, 3]
      .flatMap((x) =>
        [0, 1, 2, 3].map(
          (y) => `<circle cx="${x * 25 + 12.5}" cy="${y * 25 + 12.5}" r="${4 + y * 2.4}" fill="${a}"/>`,
        ),
      )
      .join(''),
  (a) => `<path d="M0 0H50A50 50 0 0 1 50 100H0Z" fill="${a}"/>`,
];

/** Returns an SVG of cols by rows tiles. It is decoration, so it is hidden from assistive technology. */
export function poster(p, cols, rows, { slice = true } = {}) {
  const random = randomFrom(Object.values(p.settings).join());
  const pick = (list) => list[Math.floor(random() * list.length)];
  const keys = p.colors.map((c) => c.hex);
  const inks = [...keys, keys[0], p.light.text, p.light.roles.at(-1).soft, p.light.bg];
  let last = -1;
  let tiles = '';
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const back = pick(inks);
      const rest = inks.filter((i) => i !== back);
      const front = pick(rest);
      const extra = pick(rest.filter((i) => i !== front));
      let shape = Math.floor(random() * SHAPES.length);
      if (shape === last) shape = (shape + 3) % SHAPES.length;
      last = shape;
      const turn = Math.floor(random() * 4) * 90;
      tiles += `<g transform="translate(${x * T} ${y * T})"><path d="M0 0h100.5v100.5H0z" fill="${back}"/><g transform="rotate(${turn} 50 50)">${SHAPES[shape](front, extra)}</g></g>`;
    }
  return `<svg class="art" viewBox="0 0 ${cols * T} ${rows * T}" preserveAspectRatio="xMidYMid ${slice ? 'slice' : 'meet'}" aria-hidden="true" focusable="false">${tiles}</svg>`;
}

/** A small ring of dots that shows where a harmony's hues sit. */
export function glyph(offsets, strength = []) {
  const mono = strength.length > 0;
  const dots = Array.from({ length: 12 }, (_, i) => {
    const on = offsets.some((o) => (o + 360) % 360 === i * 30);
    const a = ((i * 30 - 90) * Math.PI) / 180;
    return `<circle cx="${(20 + 15 * Math.cos(a)).toFixed(1)}" cy="${(20 + 15 * Math.sin(a)).toFixed(1)}" r="${on ? 4.6 : 1.3}"/>`;
  }).join('');
  const inner = mono ? '<circle cx="20" cy="14.5" r="3"/><circle cx="20" cy="22" r="2"/>' : '';
  return `<svg class="glyph" viewBox="0 0 40 40" aria-hidden="true" focusable="false" fill="currentColor">${dots}${inner}</svg>`;
}
