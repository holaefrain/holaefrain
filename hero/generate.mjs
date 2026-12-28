import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const THEMES = {
  dark: { card: '#080808', edge: '#333333', ink: '#ffffff', muted: '#b0b0b0', accent: '#ff3b3b', levels: ['#1c1c1c', '#4d1013', '#94181e', '#ee2a2f', '#ffffff'] },
  light: { card: '#ffffff', edge: '#d4d4d4', ink: '#0a0a0a', muted: '#555555', accent: '#c8102e', levels: ['#ececec', '#f6bcbf', '#e9696f', '#c8102e', '#0a0a0a'] },
};

export const SANS = "-apple-system,'Segoe UI',Helvetica,Arial,sans-serif";
export const SERIF = "Georgia,'Times New Roman',serif";

const LAYOUTS = {
  wide: {
    width: 1200, height: 600, gridTop: 278, fade: 110,
    lines: [
      { y: 80, size: 24, color: 'muted', text: "Hi, I'm Efrain Cuessy" },
      { y: 140, size: 46, color: 'ink', serif: true, text: 'Full-Stack Software Engineer, Music lover first' },
      { y: 194, size: 36, color: 'accent', serif: true, italic: true, text: 'I build software for music' },
      { y: 238, size: 24, color: 'muted', text: "A drum synth, a vinyl manager and a dance collective's site" },
    ],
  },
  phone: {
    width: 640, height: 640, gridTop: 318, fade: 60,
    lines: [
      { y: 70, size: 28, color: 'muted', text: "Hi, I'm Efrain Cuessy" },
      { y: 128, size: 42, color: 'ink', serif: true, text: 'Full-Stack Software Engineer,' },
      { y: 178, size: 42, color: 'ink', serif: true, text: 'Music lover first' },
      { y: 234, size: 36, color: 'accent', serif: true, italic: true, text: 'I build software for music' },
    ],
  },
};

const MARGIN = 48;
const PITCH = 45;
const SQUARE = 39;
const DRIFT_SECONDS = 60;
const TWINKLES = [3.7, 4.9, 6.1, 7.3];

const textLine = (colors, { y, size, color, text, serif, italic }) =>
  `<text x="${MARGIN}" y="${y}" font-size="${size}" fill="${colors[color]}"${serif ? ` font-family="${SERIF}"` : ''}${italic ? ' font-style="italic"' : ''}>${text}</text>`;

// Timing depends only on a square's week and day, so both copies twinkle together and the loop has no seam.
function twinkle(week, day) {
  const mix = (week * 7 + day) * 2654435761 % 4294967296;
  const speed = mix % TWINKLES.length;
  const delay = -((mix >>> 8) % 73) / 10;
  return { speed, delay };
}

function square(layout, level, week, day, copy, weekCount) {
  const at = `x="${(week + copy * weekCount) * PITCH + 3}" y="${layout.gridTop + day * PITCH}"`;
  if (level === 0) return `<rect class="off" ${at}/>`;
  const { speed, delay } = twinkle(week, day);
  return `<rect class="on l${level} t${speed}" ${at} style="animation-delay:${delay}s"/>`;
}

function stream(layout, weeks) {
  const copies = [0, 1].map((copy) =>
    weeks.map((days, week) => [...days].map((level, day) => square(layout, Number(level), week, day, copy, weeks.length)).join('')).join(''));
  return `<g class="stream">${copies.join('')}</g>`;
}

const fadeStops = (color) => `<stop stop-color="${color}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/>`;

export function renderHero(theme, layoutName, weeks) {
  const colors = THEMES[theme];
  const layout = LAYOUTS[layoutName];
  const { width, height, gridTop, fade, lines } = layout;

  const css = [
    `rect.on,rect.off{width:${SQUARE}px;height:${SQUARE}px;rx:5px}`,
    `.off{fill:${colors.levels[0]}}`,
    ...[1, 2, 3, 4].map((level) => `.l${level}{fill:${colors.levels[level]}}`),
    ...TWINKLES.map((seconds, i) => `.t${i}{animation:twinkle ${seconds}s ease-in-out infinite}`),
    `.stream{animation:drift ${DRIFT_SECONDS}s linear infinite}`,
    `@keyframes drift{to{transform:translateX(-${weeks.length * PITCH}px)}}`,
    '@keyframes twinkle{0%,100%{opacity:1}50%{opacity:.25}}',
    '@media (prefers-reduced-motion:reduce){*{animation:none!important}}',
  ].join('');

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" font-family="${SANS}">`,
    `<style>${css}</style>`,
    `<defs><clipPath id="card"><rect width="${width}" height="${height}" rx="18"/></clipPath>`,
    `<linearGradient id="left">${fadeStops(colors.card)}</linearGradient><linearGradient id="right" x1="1" x2="0">${fadeStops(colors.card)}</linearGradient></defs>`,
    `<g clip-path="url(#card)"><rect width="${width}" height="${height}" fill="${colors.card}"/>`,
    stream(layout, weeks),
    `<rect y="${gridTop}" width="${fade}" height="${7 * PITCH}" fill="url(#left)"/><rect x="${width - fade}" y="${gridTop}" width="${fade}" height="${7 * PITCH}" fill="url(#right)"/></g>`,
    ...lines.map((line) => textLine(colors, line)),
    `<rect x=".5" y=".5" width="${width - 1}" height="${height - 1}" rx="18" fill="none" stroke="${colors.edge}"/>`,
    '</svg>',
    '',
  ].join('\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { weeks } = JSON.parse(readFileSync(new URL('./contributions.json', import.meta.url)));
  for (const theme of Object.keys(THEMES)) {
    for (const layout of Object.keys(LAYOUTS)) writeFileSync(new URL(`../assets/hero-${layout}-${theme}.svg`, import.meta.url), renderHero(theme, layout, weeks));
  }
}
