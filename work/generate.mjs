import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { THEMES, SANS, SERIF } from '../hero/generate.mjs';
import { wrap } from '../cards/generate.mjs';

export const QUOTE = ['Find the real problem first,', 'then solve it in small steps.'];

export const STEPS = [
  { title: 'Find the cause', body: 'Before I change anything, I reproduce the problem and trace it to where it starts.' },
  { title: 'Try the risky part', body: "When I'm unsure of an idea, I build a rough version, learn from it and throw it away." },
  { title: 'Take small steps', body: 'I split the work into pieces small enough to test one at a time.' },
  { title: 'Prove it works', body: 'I break the code on purpose to make sure the tests notice.' },
];

const MARGIN = 48;
const GAP = 24;
const PADS_PER_STEP = 4;
const LOOP_SECONDS = 8;
const PAD_HEIGHT = 26;

const LAYOUTS = {
  wide: { width: 1200, columns: 2, title: 44, titleY: 92, quote: 32, quoteY: 148, tilesY: 220, tileHeight: 142, heading: 30, body: 22, leading: 31, chars: 46 },
  phone: { width: 640, columns: 1, title: 46, titleY: 86, quote: 30, quoteY: 142, tilesY: 212, tileHeight: 182, heading: 32, body: 26, leading: 36, chars: 38 },
};

export function renderWork(theme, layoutName) {
  const colors = THEMES[theme];
  const layout = LAYOUTS[layoutName];
  const { width, columns, tilesY, tileHeight, leading } = layout;
  const inner = width - 2 * MARGIN;
  const tileWidth = (inner - (columns - 1) * GAP) / columns;
  const rows = STEPS.length / columns;
  const padsY = tilesY + rows * (tileHeight + GAP);
  const height = padsY + PAD_HEIGHT + MARGIN;
  const stepSeconds = LOOP_SECONDS / STEPS.length;
  const padCount = STEPS.length * PADS_PER_STEP;
  const padPitch = (inner + GAP) / padCount;

  const css = [
    `.tile{animation:tile ${LOOP_SECONDS}s linear infinite}`,
    `.pad{animation:pad ${LOOP_SECONDS}s linear infinite}`,
    `@keyframes tile{0%,23%{stroke:${colors.accent}}27%,97%{stroke:${colors.edge}}100%{stroke:${colors.accent}}}`,
    `@keyframes pad{0%,5%{fill:${colors.accent}}11%,100%{fill:${colors.levels[0]}}}`,
    '@media (prefers-reduced-motion:reduce){*{animation:none!important}}',
  ].join('');

  const tiles = STEPS.map(({ title, body }, i) => {
    const x = MARGIN + (i % columns) * (tileWidth + GAP);
    const y = tilesY + Math.floor(i / columns) * (tileHeight + GAP);
    const left = x + 22;
    const bodyY = y + 84;
    return [
      `<rect class="tile" x="${x}" y="${y}" width="${tileWidth}" height="${tileHeight}" rx="10" fill="none" stroke="${colors.edge}" stroke-width="2" style="animation-delay:${i * stepSeconds}s"/>`,
      `<text x="${left}" y="${y + 46}" font-size="${layout.heading}" font-family="${SERIF}" fill="${colors.ink}">${title}</text>`,
      ...wrap(body, layout.chars).map((line, n) => `<text class="body" x="${left}" y="${bodyY + n * leading}" font-size="${layout.body}" fill="${colors.muted}">${line}</text>`),
    ].join('');
  });

  const pads = Array.from({ length: padCount }, (_, i) =>
    `<rect class="pad" x="${(MARGIN + i * padPitch).toFixed(1)}" y="${padsY}" width="${(padPitch - GAP).toFixed(1)}" height="${PAD_HEIGHT}" rx="5" fill="${colors.levels[0]}" style="animation-delay:${(i * LOOP_SECONDS / padCount).toFixed(2)}s"/>`);

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" font-family="${SANS}">`,
    `<style>${css}</style>`,
    `<rect x=".5" y=".5" width="${width - 1}" height="${height - 1}" rx="18" fill="${colors.card}" stroke="${colors.edge}"/>`,
    `<text x="${MARGIN}" y="${layout.titleY}" font-size="${layout.title}" font-family="${SERIF}" fill="${colors.ink}">How I work</text>`,
    ...QUOTE.map((line, i) => `<text class="quote" x="${MARGIN}" y="${layout.quoteY + i * layout.quote * 1.25}" font-size="${layout.quote}" font-style="italic" font-family="${SERIF}" fill="${i ? colors.accent : colors.ink}">${line}</text>`),
    ...tiles,
    ...pads,
    '</svg>',
    '',
  ].join('\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const theme of Object.keys(THEMES)) {
    for (const layout of Object.keys(LAYOUTS)) writeFileSync(new URL(`../assets/work-${layout}-${theme}.svg`, import.meta.url), renderWork(theme, layout));
  }
}
