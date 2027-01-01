# Palette Lab

[![Checks](https://github.com/jdc724/palette-lab/actions/workflows/checks.yml/badge.svg)](https://github.com/jdc724/palette-lab/actions/workflows/checks.yml)
[![Code: MIT](https://img.shields.io/badge/code-MIT-161616)](LICENSE)
[![Content: CC BY 4.0](https://img.shields.io/badge/content-CC%20BY%204.0-161616)](LICENSE-CONTENT)

Generate harmonious and accessible color palettes.

**[Open the lab](https://jdc724.github.io/palette-lab/)** · [Starter palettes](https://jdc724.github.io/palette-lab/starters/) · [Color harmonies](https://jdc724.github.io/palette-lab/harmonies/) · [Guide](https://jdc724.github.io/palette-lab/guide.html)

[![The lab wearing a teal palette: a large halftone color wheel with three linked colors, above wide bands of teal, dark pink and orange](assets/img/screenshot-palette.png)](https://jdc724.github.io/palette-lab/)

## What it does

- **Wears what it makes.** The whole site is repainted in your palette, so every page is a live test of it.
- **Starts from one color.** Type a hex code, drag the wheel or ask for a new palette. Your color is kept exactly as entered.
- **Finds companions.** Six harmonies: complementary, analogous, split complementary, triadic, square and monochromatic.
- **Solves contrast for you.** Buttons, links, borders and text are adjusted until every listed pair passes WCAG 2.1 AA or AAA, in light and dark themes.
- **Works for color-blind readers.** Palette colors stay distinct in simulations of protanopia, deuteranopia and tritanopia, and in grayscale.
- **Exports what you need.** CSS variables, a Tailwind CSS theme, design tokens, an SVG swatch sheet and a contrast report.
- **Stays private.** No accounts, analytics or outside requests. Saved palettes stay in the browser.

| Contrast | Color vision |
| --- | --- |
| ![The contrast checker showing a ratio, what it passes and the nearest color that reaches the next level](assets/img/screenshot-contrast.png) | ![The palette as seen with five types of color vision, each confirming that all colors stay apart](assets/img/screenshot-vision.png) |

## Use it

**As it is:** open the [live site](https://jdc724.github.io/palette-lab/). There is nothing to install.

**As your own:** fork this repository, then

1. put your site address in [`site.json`](site.json), and replace or remove the `connect` message there;
2. run `npm install` and `npm run build`, then commit;
3. turn on GitHub Pages for the `main` branch, or copy the files to any web server.

## How it works

Colors are built in [OKLCH](https://bottosson.github.io/posts/oklab/), where equal steps look roughly equal.

1. The harmony sets the hue of each companion.
2. A search picks the companions' lightness, so that every pair differs by at least 0.1 in OKLab in all five vision views.
3. For each job, such as button fill or link text, the engine moves lightness as little as possible until the final hex codes pass.

`npm test` repeats this for 4,320 palettes and checks more than 230,000 contrast pairs. Passing these checks doesn't make a whole design accessible: see [what you still need to check](https://jdc724.github.io/palette-lab/guide.html).

## Development

The site is plain HTML, CSS and JavaScript with no framework. A small Node script generates the starter, harmony and guide pages from the same engine as the lab.

```sh
npm install
npm start          # http://127.0.0.1:8080/
npm run build      # refresh generated pages
npm run validate   # content and internal links
npm test           # color engine, features and accessibility
npm run images     # retake the screenshots
```

```text
index.html               The app
assets/js/color.js       Color engine
assets/js/data.js        Harmonies, starters and other written content
assets/js/theme.js       Dresses the site in a palette
assets/js/wheel.js       Halftone color wheel
assets/js/art.js         Poster patterns made from a palette
assets/js/export.js      Export formats
assets/js/app.js         Controls and views
starters/, harmonies/    Generated pages
scripts/                 Build, checks and tests
site.json                Site address and last-updated date
```

## Accessibility

The target is WCAG 2.1 AA. Everything on the wheel can also be done with ordinary form controls and a keyboard. Every change is tested with [axe-core](https://github.com/dequelabs/axe-core) at desktop and phone widths, in light and dark themes. Automated tests can't find every barrier, so please [report any you meet](https://github.com/jdc724/palette-lab/issues/new/choose).

## License and credits

Code is under the [MIT License](LICENSE). Written content, meaning the text in `assets/js/data.js` and the generated pages, is under [CC BY 4.0](LICENSE-CONTENT). Palettes you make are yours.

OKLab is by Björn Ottosson. The color vision simulation uses the model by [Machado, Oliveira and Fernandes (2009)](https://doi.org/10.1109/TVCG.2009.113). [Schibsted Grotesk](assets/fonts/OFL-schibsted-grotesk.txt) and [Dela Gothic One](assets/fonts/OFL-dela-gothic-one.txt) are under the SIL Open Font License. The photo of John Corbin isn't covered by these licenses.
