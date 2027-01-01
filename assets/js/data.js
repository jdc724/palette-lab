// Written content: harmonies, color vision types and starter palettes.
// Run "npm run build" after editing. The generated pages come from this file.

export const HARMONIES = [
  {
    id: 'complementary',
    name: 'Complementary',
    slug: 'complementary',
    summary: 'Two colors from opposite sides of the wheel.',
    use: 'One color does most of the work and the other draws the eye to a single thing, such as the main button on a page.',
    care: 'Used in equal amounts, the two compete. Let one cover far more area than the other.',
  },
  {
    id: 'analogous',
    name: 'Analogous',
    slug: 'analogous',
    summary: 'Three neighbors on the wheel, 30 degrees apart.',
    use: 'Calm, related screens where nothing needs to shout: reading pages, backgrounds and brand systems built on one feeling.',
    care: 'Neighboring hues are easy to confuse, so Palette Lab separates them by lightness. Keep that gap if you adjust them.',
  },
  {
    id: 'split',
    name: 'Split complementary',
    slug: 'split-complementary',
    summary: 'A base color with the two hues on either side of its opposite.',
    use: 'Strong contrast with more variety than a plain complementary pair. A good first choice for websites and reports.',
    care: 'The two companions sit 60 degrees apart. Give them different jobs so readers don’t expect them to mean the same thing.',
  },
  {
    id: 'triadic',
    name: 'Triadic',
    slug: 'triadic',
    summary: 'Three hues spaced evenly around the wheel.',
    use: 'Lively work with three clear groups, such as a chart with three series or a campaign with three audiences.',
    care: 'Three strong colors at once can feel loud. The softer companion setting calms the second and third.',
  },
  {
    id: 'square',
    name: 'Square',
    slug: 'square',
    summary: 'Four hues, a quarter turn apart.',
    use: 'Categories: map layers, calendar types, or sections of a large document that each need their own color.',
    care: 'Four colors need labels or icons too. Don’t ask readers to remember what each one means.',
  },
  {
    id: 'monochromatic',
    name: 'Monochromatic',
    slug: 'monochromatic',
    summary: 'One hue at three strengths.',
    use: 'Quiet interfaces, printed forms and charts that show more or less of one thing.',
    care: 'Hue can’t tell the colors apart here, so lightness does all of it. Avoid placing the two closest shades side by side.',
  },
];

export const VISION_TYPES = [
  { id: 'typical', name: 'Typical color vision', about: 'The palette as designed.' },
  {
    id: 'protan',
    name: 'Protanopia',
    about: 'No working red cones. Reds look darker, and red and green are hard to tell apart.',
  },
  {
    id: 'deutan',
    name: 'Deuteranopia',
    about: 'No working green cones. Red and green are hard to tell apart.',
  },
  {
    id: 'tritan',
    name: 'Tritanopia',
    about: 'No working blue cones. Blue and green, and yellow and pink, can look alike.',
  },
  { id: 'gray', name: 'Grayscale', about: 'No hue at all, as on a black and white printout.' },
];

export const MOODS = [
  { id: 'softer', name: 'Softer' },
  { id: 'matched', name: 'Matched' },
  { id: 'bolder', name: 'Bolder' },
];
export const LEVELS = [
  { id: 'aa', name: 'AA, 4.5:1 text' },
  { id: 'aaa', name: 'AAA, 7:1 text' },
];

export const STARTERS = [
  {
    slug: 'health-department',
    name: 'Health department',
    settings: { base: '#0b5c4e', harmony: 'split', mood: 'matched', level: 'aa' },
    about:
      'A deep green that holds up in long documents and on signs, with two warmer companions for calls to action.',
    fits: 'County websites, annual reports and service directories',
  },
  {
    slug: 'community-clinic',
    name: 'Community clinic',
    settings: { base: '#2b6cb0', harmony: 'analogous', mood: 'matched', level: 'aaa' },
    about:
      'Neighboring blues at the stricter AAA contrast level, for readers who may be tired, unwell or on an old phone.',
    fits: 'Patient handouts, appointment pages and check-in screens',
  },
  {
    slug: 'public-alert',
    name: 'Public alert',
    settings: { base: '#b3261e', harmony: 'complementary', mood: 'matched', level: 'aaa' },
    about: 'One unmistakable red with a cool counterpart for everything that isn’t urgent.',
    fits: 'Recall notices, heat alerts and closure banners',
  },
  {
    slug: 'watershed',
    name: 'Watershed',
    settings: { base: '#1f6f8b', harmony: 'triadic', mood: 'softer', level: 'aa' },
    about: 'River blue with two muted companions, so maps stay readable under labels.',
    fits: 'Water quality maps, field guides and environmental reports',
  },
  {
    slug: 'four-layers',
    name: 'Four layers',
    settings: { base: '#3d5a98', harmony: 'square', mood: 'matched', level: 'aa' },
    about: 'Four categories that stay separate in every color vision simulation, including grayscale.',
    fits: 'Dashboards, map layers and shared calendars',
  },
  {
    slug: 'harvest-market',
    name: 'Harvest market',
    settings: { base: '#c2571a', harmony: 'analogous', mood: 'bolder', level: 'aa' },
    about: 'Squash, tomato and mustard. Warm throughout, with text shades dark enough for small print.',
    fits: 'Food programs, recipe cards and market flyers',
  },
  {
    slug: 'night-shift',
    name: 'Night shift',
    settings: { base: '#7c83db', harmony: 'split', mood: 'softer', level: 'aa' },
    about: 'A pale indigo that looks right on dark screens first and still works on white.',
    fits: 'On-call tools, control rooms and reading apps',
  },
  {
    slug: 'story-time',
    name: 'Story time',
    settings: { base: '#d6336c', harmony: 'triadic', mood: 'matched', level: 'aa' },
    about: 'Bright pink with two equally cheerful partners, each with a darker version for text.',
    fits: 'Library events, classrooms and family programs',
  },
  {
    slug: 'grant-report',
    name: 'Grant report',
    settings: { base: '#34495e', harmony: 'monochromatic', mood: 'matched', level: 'aaa' },
    about: 'One slate blue at three strengths. It photocopies well because lightness carries the meaning.',
    fits: 'Proposals, board packets and printed forms',
  },
  {
    slug: 'native-garden',
    name: 'Native garden',
    settings: { base: '#5c7c2f', harmony: 'complementary', mood: 'bolder', level: 'aa' },
    about: 'Leaf green with a flower-purple accent, a pairing that plants worked out first.',
    fits: 'Parks, garden clubs and seed catalogs',
  },
  {
    slug: 'evening-recital',
    name: 'Evening recital',
    settings: { base: '#5f3dc4', harmony: 'analogous', mood: 'softer', level: 'aa' },
    about: 'Violet between blue and magenta, toned down enough to sit behind a program listing.',
    fits: 'Concert programs, arts groups and event pages',
  },
  {
    slug: 'trail-signs',
    name: 'Trail signs',
    settings: { base: '#f2b705', harmony: 'split', mood: 'matched', level: 'aa' },
    about: 'A yellow far too light for text on white. See how its button and text versions are adjusted.',
    fits: 'Wayfinding, outdoor recreation and safety gear',
  },
];
