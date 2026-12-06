// Everything the profile says. Edit here, then run `npm run build` in tools/.

export const PALETTES = {
  // Each list is one period of the ribbon's gradient; first and last match so it tiles.
  hero: {
    dark: ['#1b1f3a', '#6d7bff', '#f4f1ff', '#b48cff', '#20243f', '#e8f3ff', '#ff9e7a', '#1b1f3a'],
    light: ['#cfc8ff', '#7c6cff', '#ffffff', '#c7a6ff', '#a3b0ff', '#ffffff', '#ffb497', '#cfc8ff'],
  },
  cyan: {
    dark: ['#0c2530', '#2bd4ff', '#effcff', '#4f8bff', '#0d1f33', '#d9fbff', '#7cffd4', '#0c2530'],
    light: ['#bde9f5', '#1fb8e6', '#ffffff', '#5c8dff', '#a7e3f2', '#ffffff', '#5fe3bd', '#bde9f5'],
  },
  amber: {
    dark: ['#2a140a', '#ff8a3d', '#fff3e8', '#ff5e5e', '#2a120c', '#ffe2c4', '#ffd166', '#2a140a'],
    light: ['#ffd9bf', '#ff7a2e', '#ffffff', '#ff6b6b', '#ffcfae', '#ffffff', '#ffc94d', '#ffd9bf'],
  },
  blue: {
    dark: ['#0b1838', '#3b82f6', '#eef4ff', '#22d3ee', '#0a1530', '#dbe8ff', '#818cf8', '#0b1838'],
    light: ['#c4d8ff', '#3b82f6', '#ffffff', '#22c3e6', '#b5cdfb', '#ffffff', '#8b94f8', '#c4d8ff'],
  },
  mint: {
    dark: ['#06261d', '#34d399', '#ecfff7', '#a3e635', '#072018', '#d1fae5', '#2dd4bf', '#06261d'],
    light: ['#bff0db', '#1fc28a', '#ffffff', '#9bd636', '#b3ead2', '#ffffff', '#27c6b0', '#bff0db'],
  },
  gold: {
    dark: ['#1d1a08', '#e9c46a', '#fffbea', '#2a9d8f', '#13201c', '#f6efd0', '#8ecae6', '#1d1a08'],
    light: ['#f3e5b5', '#d9a92e', '#ffffff', '#2a9d8f', '#e9dcae', '#ffffff', '#7fbfe0', '#f3e5b5'],
  },
};

export const HERO = {
  name: 'AcnoLite',
  status: 'student dev · Aix-en-Provence',
  tagline: 'Building the next social network.',
  topics: 'TOOLS · COMPILERS · PHOTOGRAPHY',
  now: { label: 'NOW BUILDING', note: 'codename redacted' },
};

export const SECTIONS = [
  { id: 'shipped', index: '01', title: 'Shipped', note: 'Built it, still running it.', palette: 'cyan' },
  { id: 'student', index: '02', title: 'Student work', note: 'With BetterIUTInfoAix · BUT Info, Aix-Marseille', palette: 'mint' },
  { id: 'contrib', index: '03', title: 'Contributions', note: 'Patches to projects I use.', palette: 'gold' },
];

export const FEATURES = [
  {
    id: 'dll-update-tracker',
    href: 'https://github.com/AcnoLite/dll-update-tracker',
    extra: [
      { label: 'Repository', href: 'https://github.com/AcnoLite/dll-update-tracker' },
      { label: 'Live tracker', href: 'https://acnolite.github.io/dll-update-tracker/' },
    ],
    section: 'shipped',
    palette: 'cyan',
    chips: ['SHIPPED', 'PYTHON', 'GITHUB ACTIONS'],
    name: 'dll-update-tracker',
    lines: [
      'Tracks the DLL versions of graphics, audio and tooling SDKs',
      '(upscaling, frame gen, ray tracing…) and publishes them',
      'as a table and a website, updated by itself every week.',
    ],
    stats: [
      { value: '40+', label: 'SDKS TRACKED' },
      { value: '50+', label: 'DLL VERSIONS' },
      { value: '7d', label: 'UPDATE CYCLE' },
    ],
  },
  {
    id: 'totk-pc-recomp',
    href: 'https://github.com/valentderah/totk-pc-recomp',
    extra: [
      { label: 'Project', href: 'https://github.com/valentderah/totk-pc-recomp' },
      { label: 'My merged PR', href: 'https://github.com/valentderah/totk-pc-recomp/pull/1701' },
    ],
    section: 'contrib',
    palette: 'gold',
    chips: ['CONTRIBUTION', 'C · C++', 'MERGED'],
    name: 'totk-pc-recomp',
    lines: [
      'Static recompilation of Tears of the Kingdom to native',
      'x86-64 for Windows and Linux, with a Vulkan renderer.',
      'My PR: an extraction copied to another OS is kept as is.',
    ],
    stats: [
      { value: '8k+', label: 'STARS UPSTREAM' },
      { value: '1', label: 'MERGED PR' },
    ],
  },
];

export const CARDS = [
  {
    id: 'algocompiler',
    href: 'https://github.com/BetterIUTInfoAix/AlgoCompiler',
    palette: 'amber',
    chips: ['CONTRIBUTOR', 'RUST'],
    name: 'AlgoCompiler',
    lines: ['Runs the “paper algorithm” language taught at IUT Aix,', 'or translates it into another language. With a web playground.'],
    commits: '12',
  },
  {
    id: 'betteralgopapier',
    href: 'https://github.com/BetterIUTInfoAix/BetterAlgoPapier',
    palette: 'blue',
    chips: ['MAIN CONTRIBUTOR', 'JS'],
    name: 'BetterAlgoPapier',
    lines: ['VS Code / VSCodium extension for paper algorithms:', 'syntax highlighting, snippets and autocomplete.'],
    commits: '22',
  },
  {
    id: 'wiki-betteralgopapier',
    href: 'https://github.com/BetterIUTInfoAix/Wiki-BetterAlgoPapier',
    palette: 'mint',
    chips: ['MAIN CONTRIBUTOR', 'TS'],
    name: 'AlgoPapier Wiki',
    lines: ['The reference wiki for paper algorithms at IUT Aix,', 'written by students, for students.'],
    commits: '18',
  },
];

export const CARD_LINKS = [
  { label: 'AlgoCompiler playground', href: 'https://betteriutinfoaix.github.io/AlgoCompiler/' },
  { label: 'The wiki', href: 'https://betteriutinfoaix.github.io/Wiki-BetterAlgoPapier/' },
  { label: 'BetterIUTInfoAix', href: 'https://github.com/BetterIUTInfoAix' },
];

export const FOOTER = 'Tech can be chill too.';

export const LINKS = [
  { id: 'instagram', title: 'Instagram', sub: '@acnoliteti · photography', icon: 'camera', palette: 'hero', href: 'https://www.instagram.com/acnoliteti/' },
  { id: 'betteriutinfoaix', title: 'BetterIUTInfoAix', sub: 'student dev group', icon: 'group', palette: 'mint', href: 'https://github.com/BetterIUTInfoAix' },
];
