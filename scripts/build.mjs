// Writes every generated file from assets/js/data.js and the color engine:
//   starters/*.html, harmonies/*.html, guide.html, sitemap.xml, 404.html, and the marked blocks in index.html.
// Run "npm run build" after editing. "npm run build -- --check" fails if output is out of date.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { HARMONY, cleanSettings, generate, pairs, ratioText, readableOn } from '../assets/js/color.js';
import { glyph, poster } from '../assets/js/art.js';
import { HARMONIES, LEVELS, MOODS, STARTERS } from '../assets/js/data.js';
import { FORMATS } from '../assets/js/export.js';
import { siteTheme } from '../assets/js/theme.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const {
  site: SITE,
  updated: UPDATED,
  googleSiteVerification: GOOGLE,
  connect: CONNECT,
  repository,
} = JSON.parse(readFileSync(join(ROOT, 'site.json'), 'utf8'));
const checking = process.argv.includes('--check');
const NAME = 'Palette Lab';

const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const title = (s) => s[0].toUpperCase() + s.slice(1);
const list = (items, render) => items.map(render).join('\n');
const nameOf = (items, id) => items.find((i) => i.id === id).name;
const labLink = (s) => esc(`../?${new URLSearchParams({ ...s, base: s.base.slice(1) })}#palette`);
const jsonLd = (data) =>
  `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...data }).replace(/</g, '\\u003c')}</script>`;

// Browsers keep files for a while. A version in the address makes each update arrive all at once.
const versioned = (path) =>
  `${path}?v=${createHash('sha256')
    .update(readFileSync(join(ROOT, path), 'utf8').replace(/\r\n/g, '\n'))
    .digest('hex')
    .slice(0, 8)}`;
const appScripts = () => {
  const imports = Object.fromEntries(
    ['art', 'color', 'data', 'export', 'theme', 'wheel'].map((name) => [
      `./assets/js/${name}.js`,
      `./${versioned(`assets/js/${name}.js`)}`,
    ]),
  );
  return `<link rel="stylesheet" href="${versioned('assets/css/app.css')}">
<script type="importmap">${JSON.stringify({ imports })}</script>
<script type="module" src="${versioned('assets/js/app.js')}"></script>`;
};

// Each page wears a palette: its own if it has one, otherwise the default.
const wear = (p) =>
  `<style>:root{${Object.entries(siteTheme(p))
    .map(([name, value]) => `${name}:${value}`)
    .join(';')}}</style>`;
const DEFAULT = generate({});

/* ---------- shared pieces ---------- */
function seo({ title, description, path, base, data, palette = DEFAULT }) {
  return `<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${SITE}${path}">
<meta name="theme-color" content="${siteTheme(palette)['--deep']}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${NAME}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${SITE}${path}">
<meta property="og:image" content="${SITE}assets/img/social-card.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="A color wheel beside the words Palette Lab">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${base}assets/img/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${base}assets/img/apple-touch-icon.png">
${wear(palette)}
${jsonLd(data)}`;
}

const browse = (base) => `<div class="browse deep"><div>
<nav aria-labelledby="browse-s"><h2 id="browse-s">Starter palettes</h2><ul>
${list(STARTERS, (s) => `<li><a href="${base}starters/${s.slug}.html">${esc(s.name)}</a></li>`)}
</ul></nav>
<nav aria-labelledby="browse-h"><h2 id="browse-h">Color harmonies</h2><ul>
${list(HARMONIES, (h) => `<li><a href="${base}harmonies/${h.slug}.html">${esc(h.name)}</a></li>`)}
</ul></nav>
</div></div>`;

// Floating invitation. It stays hidden unless connect.js runs, so it can always be closed.
const connect = (base) =>
  CONNECT
    ? `
<aside class="connect" id="connect" aria-label="Connect with ${esc(CONNECT.name)}" hidden>
<img src="${base}${CONNECT.photo}" alt="${esc(CONNECT.name)}" width="72" height="72">
<div><p><strong>${esc(CONNECT.message)}</strong></p>
<p>${esc(CONNECT.invitation)}</p>
<a href="${esc(CONNECT.url)}" target="_blank" rel="noopener"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-7 7-7s7 3 7 7M19 8v6M16 11h6"/></svg>${esc(CONNECT.button)}<span class="vh"> with ${esc(CONNECT.name)} on LinkedIn (opens in a new tab)</span></a></div>
<button type="button" id="connect-close"><span class="vh">Close this message</span><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="m3 3 10 10M13 3 3 13"/></svg></button>
</aside>
<script src="${base}${versioned('assets/js/connect.js')}" defer></script>`
    : '';

const footer = (base) => `<footer class="deep">
<p>Contrast follows WCAG 2.1. Passing these checks is one part of an accessible design, so test the finished page too. <a href="${base}guide.html">How Palette Lab works</a></p>
<p>Your palettes stay in this browser and are yours to use for anything. Nothing is sent anywhere.</p>
<p>Updated <time datetime="${UPDATED}">${new Date(UPDATED + 'T12:00:00Z').toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'UTC' })}</time>.</p>
<nav aria-label="Footer"><ul><li><a href="${base || './'}">Open the lab</a></li><li><a href="${repository}">Source code on GitHub</a></li><li><a href="${repository}/issues/new/choose">Report a problem</a></li></ul></nav>
</footer>${connect(base)}`;

function page({
  title,
  description,
  path,
  heading,
  lead,
  cta,
  main,
  crumbs,
  type = 'WebPage',
  section,
  palette,
  art = poster(palette ?? DEFAULT, 5, 4),
}) {
  const base = path.includes('/') ? '../' : '';
  const trail = [['Home', '', base || './'], ...crumbs];
  const data = {
    '@graph': [
      {
        '@type': type,
        name: heading,
        description,
        url: SITE + path,
        inLanguage: 'en',
        dateModified: UPDATED,
        isPartOf: { '@type': 'WebSite', name: NAME, url: SITE },
        license: 'https://creativecommons.org/licenses/by/4.0/',
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: trail.map(([name, to], i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name,
          item: SITE + to,
        })),
      },
    ],
  };
  const current = (s) => (s === section ? ` aria-current="${path.endsWith('/') ? 'page' : 'true'}"` : '');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
${seo({ title, description, path, base, data, palette })}
<link rel="stylesheet" href="${base}${versioned('assets/css/app.css')}">
<link rel="stylesheet" href="${base}${versioned('assets/css/pages.css')}">
</head>
<body>
<a class="skip" href="#main">Skip to main content</a>
<header class="deep">
<a class="brand" href="${base || './'}">${NAME}</a>
<nav aria-label="Main"><ul><li><a href="${base || './'}">Lab</a></li><li><a href="${base}starters/"${current('starters')}>Starters</a></li><li><a href="${base}harmonies/"${current('harmonies')}>Harmonies</a></li><li><a href="${base}guide.html"${section === 'guide' ? ' aria-current="page"' : ''}>Guide</a></li></ul></nav>
</header>
<main id="main" tabindex="-1">
<div class="hero deep split">
<div><nav class="crumbs" aria-label="Breadcrumb"><ol>${trail.map(([name, , href], i) => (i === trail.length - 1 ? `<li aria-current="page">${esc(name)}</li>` : `<li><a href="${href}">${esc(name)}</a></li>`)).join('')}</ol></nav>
<h1>${esc(heading)}</h1>
<p>${esc(lead)}</p>
${cta}</div>
${art}
</div>
<div class="doc">
${main}
</div>
</main>
${browse(base)}
${footer(base)}
</body>
</html>
`;
}

/* ---------- palette pieces ---------- */
const swatches = (p) => `<ul class="bands">
${list(p.colors, (c) => `<li style="background:${c.hex};color:${readableOn(c.hex)}"><span class="role">${title(c.role)}</span><span class="name">${title(c.name)}</span><code>${c.hex}</code></li>`)}
</ul>`;
const pairTable = (p, mode) =>
  `<div class="scroll" tabindex="0" role="region" aria-label="Contrast in the ${mode} theme"><table><thead><tr><th scope="col">Use</th><th scope="col">Colors</th><th scope="col">Ratio</th><th scope="col">Needs</th></tr></thead><tbody>
${list(pairs(p, mode), (r) => `<tr><th scope="row">${r.use}</th><td><code>${r.front}</code> on <code>${r.back}</code></td><td>${ratioText(r.ratio)}</td><td>${r.needs}:1</td></tr>`)}
</tbody></table></div>`;

/* ---------- pages ---------- */
const out = new Map();

for (const s of STARTERS) {
  const p = generate(s.settings);
  const harmony = HARMONIES.find((h) => h.id === s.settings.harmony);
  out.set(
    `starters/${s.slug}.html`,
    page({
      title: `${s.name}: Accessible Color Palette`,
      description: `An accessible ${harmony.name.toLowerCase()} color palette with ${p.colors.map((c) => c.hex).join(', ')}, checked contrast pairs and CSS for light and dark themes.`,
      path: `starters/${s.slug}.html`,
      section: 'starters',
      palette: p,
      heading: `${s.name} palette`,
      lead: s.about,
      crumbs: [
        ['Starters', 'starters/', './'],
        [s.name, `starters/${s.slug}.html`],
      ],
      cta: `<a class="cta" href="${labLink(s.settings)}">Open in the lab</a>`,
      main: `<h2>Colors</h2>
${swatches(p)}
<p>Harmony: <a href="../harmonies/${harmony.slug}.html">${harmony.name}</a>. Companion colors: ${nameOf(MOODS, s.settings.mood).toLowerCase()}. Contrast level: ${nameOf(LEVELS, s.settings.level)}.</p>
<p>Good for: ${esc(s.fits)}.</p>
<h2>Contrast, light theme</h2>
${pairTable(p, 'light')}
<h2>CSS variables</h2>
<pre tabindex="0" role="region" aria-label="CSS variables for the ${esc(s.name)} palette"><code>${esc(FORMATS.find((f) => f.id === 'css').make(p))}</code></pre>`,
    }),
  );
}
for (const h of HARMONIES) {
  const made = ['#0b7285', '#b3261e', '#5f3dc4'].map((base) =>
    generate({ base, harmony: h.id, mood: 'matched', level: 'aa' }),
  );
  const starters = STARTERS.filter((s) => s.settings.harmony === h.id);
  const turns = HARMONY[h.id].offsets.map((o) => (o + 360) % 360);
  out.set(
    `harmonies/${h.slug}.html`,
    page({
      title: `${h.name} Color Palettes: How and When to Use Them`,
      description: `${h.summary} See example ${h.name.toLowerCase()} palettes, when they work and how to make one that passes WCAG.`,
      path: `harmonies/${h.slug}.html`,
      section: 'harmonies',
      palette: generate({ ...STARTERS.find((s) => s.settings.harmony === h.id)?.settings, harmony: h.id }),
      heading: `${h.name} color palettes`,
      lead: h.summary,
      crumbs: [
        ['Harmonies', 'harmonies/', './'],
        [h.name, `harmonies/${h.slug}.html`],
      ],
      cta: `<a class="cta" href="${labLink(cleanSettings({ harmony: h.id }))}">Make one in the lab</a>`,
      main: `<h2>When it works</h2>
<p>${esc(h.use)}</p>
<h2>What to watch for</h2>
<p>${esc(h.care)}</p>
<h2>How it is built</h2>
<p>${h.id === 'monochromatic' ? 'All three colors share the base hue. The second and third are less vivid, and each has its own lightness.' : `The hues sit at ${new Intl.ListFormat('en').format(turns.map(String))} degrees from the base on the OKLCH color wheel. OKLCH spaces colors by how different they look, so its opposites differ from those on a paint wheel.`}</p>
<h2>Examples</h2>
${list(made, (p) => `<h3>Starting from ${p.colors[0].name}</h3>\n${swatches(p)}`)}
${starters.length ? `<h2>Starter palettes</h2>\n<ul>\n${list(starters, (s) => `<li><a href="../starters/${s.slug}.html">${esc(s.name)}</a></li>`)}\n</ul>` : ''}`,
    }),
  );
}
out.set(
  'starters/index.html',
  page({
    title: 'Accessible Color Palettes to Start From',
    description: `${STARTERS.length} accessible color palettes for health departments, clinics, maps, alerts, events and more, each with checked contrast and CSS.`,
    path: 'starters/',
    section: 'starters',
    heading: 'Starter palettes',
    lead: `${STARTERS.length} palettes with their contrast already checked. Open any of them in the lab to change it.`,
    crumbs: [['Starters', 'starters/']],
    cta: '<a class="cta" href="../">Open the lab</a>',
    type: 'CollectionPage',
    main: `<ul class="gallery">
${list(STARTERS, (s) => `<li>${poster(generate(s.settings), 4, 3)}<h2><a href="${s.slug}.html">${esc(s.name)}</a></h2><p>${esc(s.fits)}</p></li>`)}
</ul>`,
  }),
);
out.set(
  'harmonies/index.html',
  page({
    title: 'Color Harmonies Explained, With Examples',
    description: `${HARMONIES.length} color harmonies compared: complementary, analogous, split complementary, triadic, square and monochromatic.`,
    path: 'harmonies/',
    section: 'harmonies',
    heading: 'Color harmonies',
    lead: 'A harmony is a rule for choosing colors that belong together, based on where they sit on the color wheel.',
    crumbs: [['Harmonies', 'harmonies/']],
    cta: '<a class="cta" href="../">Open the lab</a>',
    type: 'CollectionPage',
    main: `<ul class="gallery">
${list(HARMONIES, (h) => `<li><div class="disc deep">${glyph(HARMONY[h.id].offsets, HARMONY[h.id].strength)}</div><h2><a href="${h.slug}.html">${esc(h.name)}</a></h2><p>${esc(h.summary)}</p></li>`)}
</ul>`,
  }),
);
out.set(
  'guide.html',
  page({
    title: 'How Palette Lab Makes Accessible Color Palettes',
    description:
      'How Palette Lab chooses colors, which WCAG 2.1 contrast ratios it meets, how it handles color vision differences, and what you still need to check.',
    path: 'guide.html',
    section: 'guide',
    heading: 'How Palette Lab works',
    lead: 'You choose one color. The lab finds companions, then adjusts shades until every listed pair is readable.',
    crumbs: [['Guide', 'guide.html']],
    cta: '<a class="cta" href="./">Open the lab</a>',
    main: `<h2>Your color stays exactly as you entered it</h2>
<p>The base color is never changed. If it is too light or too dark for a job, the lab makes a separate version for that job by moving lightness as little as it can. That is why a bright yellow keeps its swatch but gets a darker shade for text.</p>
<h2>Contrast</h2>
<p>Contrast is a ratio from 1:1 (identical) to 21:1 (black on white). The lab uses these limits from WCAG 2.1:</p>
<ul>
<li>Body text: 4.5:1 at level AA, 7:1 at level AAA</li>
<li>Large text, at least 24px or 18.66px bold: 3:1 at level AA, 4.5:1 at level AAA</li>
<li>Borders of form controls, icons and chart marks: 3:1 at level AA</li>
</ul>
<p>Read the rules for <a href="https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum.html">text contrast</a> and <a href="https://www.w3.org/WAI/WCAG21/Understanding/non-text-contrast.html">non-text contrast</a> at the W3C.</p>
<h2>Color vision</h2>
<p>Companions are chosen so that every pair of palette colors stays clearly different in typical vision, in simulations of protanopia, deuteranopia and tritanopia, and in grayscale. Most of that difference comes from lightness, which survives a black and white printer.</p>
<p>The simulations use a <a href="https://doi.org/10.1109/TVCG.2009.113">published model by Machado, Oliveira and Fernandes</a>. They are estimates of an average experience, not any one person’s view.</p>
<h2>What you still need to check</h2>
<ul>
<li><strong>Color alone.</strong> Never let color be the only signal. Add a label, icon or pattern. <a href="https://www.w3.org/WAI/WCAG21/Understanding/use-of-color.html">WCAG explains why</a>.</li>
<li><strong>Other pairs.</strong> Only the listed pairs are promised. Put any other combination through the <a href="./#contrast">contrast checker</a>.</li>
<li><strong>Text over photos and gradients.</strong> The lab can’t see these. Test the weakest spot.</li>
<li><strong>Print.</strong> Inks can’t match every screen color. Ask for a proof before a large run.</li>
</ul>
<h2>Under the hood</h2>
<p>Colors are built in <a href="https://bottosson.github.io/posts/oklab/">OKLCH</a>, a color space where equal steps look roughly equal. Ratios are calculated from the final hex codes, after rounding, so the number you see is the number you get.</p>`,
  }),
);

/* ---------- home page blocks ---------- */
const HOME = {
  title: 'Palette Lab: Accessible Color Palette Generator',
  description:
    'Generate harmonious color palettes that pass WCAG contrast and stay distinct for color-blind readers. Free, private, with CSS, Tailwind and design token export.',
};
const fill = (html, name, content) => {
  const mark = new RegExp(`(<!-- ${name}:start -->)[\\s\\S]*?(<!-- ${name}:end -->)`);
  if (!mark.test(html)) throw new Error(`index.html is missing the ${name} markers`);
  return html.replace(mark, (_, a, b) => `${a}\n${content}\n${b}`);
};
let home = readFileSync(join(ROOT, 'index.html'), 'utf8');
home = fill(
  home,
  'seo',
  seo({
    ...HOME,
    path: '',
    base: '',
    data: {
      '@graph': [
        { '@type': 'WebSite', name: NAME, url: SITE, inLanguage: 'en' },
        {
          '@type': 'WebApplication',
          name: NAME,
          url: SITE,
          description: HOME.description,
          applicationCategory: 'DesignApplication',
          operatingSystem: 'Any',
          browserRequirements: 'Requires JavaScript',
          isAccessibleForFree: true,
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
          image: `${SITE}assets/img/social-card.png`,
          dateModified: UPDATED,
        },
      ],
    },
  }) +
    (GOOGLE ? `\n<meta name="google-site-verification" content="${esc(GOOGLE)}">` : '') +
    `\n${appScripts()}`,
);
home = fill(home, 'browse', browse(''));
home = fill(home, 'footer', footer(''));
out.set('index.html', home);

/* ---------- 404 and sitemap ---------- */
out.set(
  '404.html',
  `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Page not found | ${NAME}</title>
${wear(DEFAULT)}
<meta name="robots" content="noindex">
<link rel="icon" href="${SITE}assets/img/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${SITE}${versioned('assets/css/app.css')}">
<link rel="stylesheet" href="${SITE}${versioned('assets/css/pages.css')}">
</head>
<body>
<main>
<div class="hero deep"><h1>Page not found</h1><p>The page may have moved. You can make a new palette in the lab.</p><a class="cta" href="${SITE}">Open the lab</a></div>
</main>
</body>
</html>
`,
);
const paths = [...out.keys()]
  .filter((p) => p !== '404.html')
  .map((p) => p.replace(/index\.html$/, ''))
  .sort();
out.set(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${list(paths, (p) => `<url><loc>${SITE}${p}</loc><lastmod>${UPDATED}</lastmod></url>`)}
</urlset>
`,
);

/* ---------- write or compare ---------- */
const stale = [];
for (const [path, raw] of out) {
  const text = path.endsWith('.html') && !path.startsWith('starters/') ? raw.replace(/\n{2,}/g, '\n') : raw;
  const file = join(ROOT, path);
  if (existsSync(file) && readFileSync(file, 'utf8') === text) continue;
  stale.push(path);
  if (!checking) {
    mkdirSync(join(file, '..'), { recursive: true });
    writeFileSync(file, text);
  }
}
for (const dir of ['starters', 'harmonies']) {
  for (const f of existsSync(join(ROOT, dir)) ? readdirSync(join(ROOT, dir)) : [])
    if (!out.has(`${dir}/${f}`)) stale.push(`${dir}/${f} (no longer generated: delete it)`);
}
if (checking && stale.length) {
  console.error(`Out of date. Run "npm run build" and commit:\n  ${stale.join('\n  ')}`);
  process.exit(1);
}
console.log(
  checking ? `${out.size} generated files are up to date.` : `Wrote ${stale.length} of ${out.size} files.`,
);
