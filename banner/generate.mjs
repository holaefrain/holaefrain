import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { valueAt, pitchNodes, ampNodes, kickWave } from './envelope.mjs';

const THEMES = {
  dark: { pitch: '#00ffff', amp: '#ffa500', node: '#ffffff' },
  light: { pitch: '#007a8a', amp: '#b35c00', node: '#1f2328' },
};

const WIDTH = 1200;
const HEIGHT = 300;
const MARGIN = 14;
const SECONDS = 0.45;
const CURVE_TOP = 16;
const CURVE_BOTTOM = 176;
const WAVE_CENTER = 240;
const WAVE_HEIGHT = 50;
const PITCH_RANGE = [44, 150];
const PITCH_POINTS = 120;
const WAVE_CYCLES = 38;
const POINTS_PER_CYCLE = 14;

const REVEAL_SECONDS = 1.2;
const BEND_START = 1.5;
const BEND_END = 3.5;
const BEND_STEPS = 12;

const x = (time) => MARGIN + (time / SECONDS) * (WIDTH - 2 * MARGIN);
const curveY = (amount) => CURVE_BOTTOM - amount * (CURVE_BOTTOM - CURVE_TOP);

// DOOF draws pitch on a log scale and amp on a linear one.
const pitchY = (hz) => curveY(Math.log(hz / PITCH_RANGE[0]) / Math.log(PITCH_RANGE[1] / PITCH_RANGE[0]));

const pathData = (points) => 'M' + points.map(([px, py]) => `${px.toFixed(1)} ${py.toFixed(1)}`).join('L');

function pitchPath(bend) {
  const nodes = pitchNodes(bend);
  // Squaring the spacing puts more points at the start, where the curve is steepest.
  const times = Array.from({ length: PITCH_POINTS }, (_, i) => SECONDS * (i / (PITCH_POINTS - 1)) ** 2);
  return pathData(times.map((time) => [x(time), pitchY(valueAt(nodes, time))]));
}

function ampPath() {
  const points = ampNodes().map(({ time, value }) => [x(time), curveY(value)]);
  return pathData([...points, [x(SECONDS), curveY(0)]]);
}

const wavePath = (bend) =>
  pathData(kickWave(bend, WAVE_CYCLES, POINTS_PER_CYCLE).map(({ time, value }) => [x(time), WAVE_CENTER - value * WAVE_HEIGHT]));

const line = (d, color, width, { extra = '', animation = '' } = {}) =>
  `<path d="${d}" stroke="${color}" stroke-width="${width}" vector-effect="non-scaling-stroke"${extra}>${animation}</path>`;

// A near-zero-length line with round caps is a dot that keeps its size when the banner shrinks.
const dotPath = ([px, py]) => `M${px.toFixed(1)} ${py.toFixed(1)}h.01`;
const dot = (at, color, size) => line(dotPath(at), color, size);

const steps = Array.from({ length: BEND_STEPS + 1 }, (_, i) => i / BEND_STEPS);
const easeInOut = (t) => t * t * (3 - 2 * t);
const bends = [0, ...steps.map(easeInOut)];
const bendKeyTimes = [0, ...steps.map((t) => (BEND_START + t * (BEND_END - BEND_START)) / BEND_END)];

const animate = (attribute, values, keyTimes, seconds) =>
  `<animate attributeName="${attribute}" begin="0s" dur="${seconds}s" fill="freeze" values="${values.join(';')}" keyTimes="${keyTimes.map((t) => +t.toFixed(4)).join(';')}"/>`;

// The path itself holds the finished shape, so viewers that skip the animation still see it.
function bendingLine(shapeAt, color, width, extra) {
  const frames = bends.map(shapeAt);
  return line(frames.at(-1), color, width, { extra, animation: animate('d', frames, bendKeyTimes, BEND_END) });
}

const place = ([time, hz]) => [x(time), pitchY(hz)];
const pitchPoints = (bend) => {
  const [start, end] = pitchNodes(bend);
  return { start: place([start.time, start.value]), out: place(start.out), in: place(end.in), end: place([end.time, end.value]) };
};

function drawing(colors) {
  const { start, end } = pitchPoints(1);
  const faint = ' stroke-opacity=".5"';

  return [
    bendingLine(wavePath, colors.node, 1.5),
    line(ampPath(), colors.amp, 2),
    bendingLine(pitchPath, colors.pitch, 2.5),
    bendingLine((bend) => pathData([start, pitchPoints(bend).out]), colors.node, 1, faint),
    bendingLine((bend) => pathData([end, pitchPoints(bend).in]), colors.node, 1, faint),
    bendingLine((bend) => dotPath(pitchPoints(bend).out), colors.pitch, 7),
    bendingLine((bend) => dotPath(pitchPoints(bend).in), colors.pitch, 7),
    ...ampNodes().slice(1).map(({ time, value }) => dot([x(time), curveY(value)], colors.node, 7)),
    dot(start, colors.node, 7),
    dot(end, colors.node, 7),
  ].join('\n');
}

export function renderBanner(theme) {
  const moving = drawing(THEMES[theme]);
  const still = moving.replace(/<animate [^>]*>/g, '');
  const revealed = x(SECONDS) + 1;

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" fill="none" stroke-linecap="round" stroke-linejoin="round">`,
    '<style>.still{display:none}@media (prefers-reduced-motion:reduce){.still{display:inline}.moving{display:none}}</style>',
    `<clipPath id="reveal"><rect width="${revealed}" height="${HEIGHT}">${animate('width', [0, revealed], [0, 1], REVEAL_SECONDS)}</rect></clipPath>`,
    `<g class="moving" clip-path="url(#reveal)">${moving}</g>`,
    `<clipPath id="edge"><rect width="${revealed}" height="${HEIGHT}"/></clipPath>`,
    `<g class="still" clip-path="url(#edge)">${still}</g>`,
    '</svg>',
    '',
  ].join('\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const assets = new URL('../assets/', import.meta.url);
  mkdirSync(assets, { recursive: true });
  for (const theme of Object.keys(THEMES)) writeFileSync(new URL(`banner-${theme}.svg`, assets), renderBanner(theme));
}
