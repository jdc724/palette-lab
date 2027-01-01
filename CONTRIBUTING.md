# Contributing

Bug reports, palettes and ideas are all useful. You don't need to write code: [open an issue](https://github.com/jdc724/palette-lab/issues/new/choose) and paste a palette link.

## Add a starter palette

Starters are in [`assets/js/data.js`](assets/js/data.js):

```js
{
  slug: 'health-department',          // page address, never change it once published
  name: 'Health department',
  settings: { base: '#0b5c4e', harmony: 'split', mood: 'matched', level: 'aa' },
  about: 'One sentence on what makes it work.',
  fits: 'Where to use it',
},
```

Copy the settings from a palette link. You don't list the other colors: the engine works them out.

## Change the color engine

[`assets/js/color.js`](assets/js/color.js) is shared by the browser, the build and the tests, so it must not touch the page. `npm test` checks its promises on thousands of palettes:

- the base color is never changed;
- every pair from `pairs()` meets its contrast target in both themes;
- every two palette colors differ by at least 0.1 in OKLab, in all five vision views.

## Build and test

You need [Node.js](https://nodejs.org/) 20 or later.

```sh
npm install
npx playwright install chromium   # once, for the browser tests
npm run build                     # refresh generated pages, after any change in assets/
npm run validate                  # content and internal links
npm test                          # color engine, features and accessibility
npm start                         # http://127.0.0.1:8080/
```

Don't edit files in `starters/` or `harmonies/`, `guide.html`, `sitemap.xml`, `404.html`, or the marked blocks in `index.html`. The build overwrites them. Change `scripts/build.mjs` instead, and update the date in `site.json` when content changes.

## Accessibility

Changes must meet WCAG 2.1 AA. The tests catch common failures, but please also try your change with only a keyboard, at 200% zoom, and with a screen reader if you can. The site wears the current palette, so never hard-code an interface color: use the custom properties from [`assets/js/theme.js`](assets/js/theme.js), which are solved for contrast.

## Licensing

By contributing, you agree that code is shared under the [MIT License](LICENSE) and written content under [CC BY 4.0](LICENSE-CONTENT).
