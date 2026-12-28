import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { renderBanner } from '../banner/generate.mjs';
import { THEMES, SANS, SERIF } from '../hero/generate.mjs';

const MARGIN = 48;
const LOOP_SECONDS = 9;
const BEND_SECONDS = 3.5;
const HOLD_UNTIL = 0.82;

const LAYOUTS = {
  wide: { width: 1200, title: 44, titleY: 92, body: 22, leading: 33, bodyY: 146, chars: 52, art: { x: 668, y: 48, width: 484, height: 304 } },
  phone: { width: 640, title: 46, titleY: 86, body: 27, leading: 39, bodyY: 142, chars: 41, art: { x: 48, width: 544, height: 320 } },
};

export const PROJECTS = {
  doof: {
    title: 'DOOF',
    copy: 'A kick drum synth plugin (VST3 and standalone) built in C++ with JUCE. You draw the pitch and volume curves instead of picking samples. Edits reach the audio thread through a single atomic pointer swap, so it never waits on a lock.',
    tech: 'C++ · JUCE · CMake',
    art: kickArt,
  },
  cr8: {
    title: 'CR8',
    copy: "A desktop vinyl manager for DJs and collectors, built with Electron and Node. It searches Discogs, finds each track's BPM and key, and prints crate labels. When a track isn't listed on Beatport, it works out tempo and key from the audio itself.",
    tech: 'JavaScript · Electron · Node',
    art: recordArt,
  },
  clubcuessy: {
    title: 'CLUBCUESSY',
    copy: 'The site for my dance music collective in Provo, Utah. Hand-written HTML, CSS and JavaScript on a Node and Express server, with event pages, a poster archive, articles, and ticket sales through Stripe.',
    tech: 'JavaScript · Express · Stripe',
    art: siteArt,
  },
};

export function wrap(text, limit) {
  const lines = [''];
  for (const word of text.split(' ')) {
    const joined = lines.at(-1) ? `${lines.at(-1)} ${word}` : word;
    if (joined.length <= limit) lines[lines.length - 1] = joined;
    else lines.push(word);
  }
  return lines;
}

// Turns the banner's play-once bend into a loop: bend, hold, then ease back to the first shape.
function loopBend(tag) {
  const frames = tag.match(/values="([^"]+)"/)[1].split(';');
  const times = tag.match(/keyTimes="([^"]+)"/)[1].split(';').map((time) => +(Number(time) * BEND_SECONDS / LOOP_SECONDS).toFixed(4));
  return `<animate attributeName="d" dur="${LOOP_SECONDS}s" repeatCount="indefinite" values="${[...frames, frames.at(-1), frames[0]].join(';')}" keyTimes="${[...times, HOLD_UNTIL, 1].join(';')}"/>`;
}

function kickArt({ x, y, width, height }, colors, theme) {
  const drawing = renderBanner(theme).replace(/<animate attributeName="d"[^>]*>/g, loopBend);
  return drawing.replace('<svg xmlns="http://www.w3.org/2000/svg"', `<svg x="${x}" y="${y}" width="${width}" height="${height}" preserveAspectRatio="none"`);
}

function recordArt({ x, y, width, height }, colors) {
  const radius = height / 2;
  const cx = x + radius;
  const cy = y + radius;
  const grooves = [0.92, 0.84, 0.76, 0.68, 0.6, 0.52].map((part) => `<circle cx="${cx}" cy="${cy}" r="${(radius * part).toFixed(1)}" fill="none" stroke="#303030" stroke-width="1.5"/>`).join('');
  const shine = (from) => `<path d="M${cx} ${cy}L${cx + radius * 0.94 * Math.cos(from)} ${cy + radius * 0.94 * Math.sin(from)}A${radius * 0.94} ${radius * 0.94} 0 0 1 ${cx + radius * 0.94 * Math.cos(from + 0.4)} ${cy + radius * 0.94 * Math.sin(from + 0.4)}Z" fill="#fff" fill-opacity=".09"/>`;
  const tag = { width: 236, height: 112 };
  const tagX = x + width - tag.width;
  const tagY = y + height - tag.height - 14;
  const row = (dy, size, weight, text) => `<text x="${tagX + 18}" y="${tagY + dy}" font-size="${size}" font-weight="${weight}" fill="#0a0a0a">${text}</text>`;

  return [
    `<circle cx="${cx}" cy="${cy}" r="${radius}" fill="#0a0a0a" stroke="${colors.edge}"/>${grooves}${shine(-1)}${shine(-1 + Math.PI)}`,
    `<g class="spin" style="transform-origin:${cx}px ${cy}px"><circle cx="${cx}" cy="${cy}" r="${radius * 0.4}" fill="#d4141c"/>`,
    `<text x="${cx}" y="${cy - radius * 0.17}" font-size="24" font-weight="700" text-anchor="middle" fill="#fff">CR8</text>`,
    `<text x="${cx}" y="${cy + radius * 0.27}" font-size="15" text-anchor="middle" fill="#fff">SIDE A</text></g>`,
    `<circle cx="${cx}" cy="${cy}" r="6" fill="#ffffff"/>`,
    `<g transform="rotate(-4 ${tagX + tag.width / 2} ${tagY + tag.height / 2})"><rect x="${tagX}" y="${tagY}" width="${tag.width}" height="${tag.height}" rx="6" fill="#fff" stroke="#c8c8c8"/>`,
    row(36, 22, 700, 'Side A'), row(68, 19, 400, 'A1. First track'), row(92, 16, 400, '124 BPM · 8A · 6:12'),
    '</g>',
  ].join('');
}

function siteArt({ x, y, width, height }, colors) {
  const photo = readFileSync(new URL('../assets/clubcuessy.jpg', import.meta.url)).toString('base64');
  const imageWidth = width * 2.2;
  const imageHeight = imageWidth * 720 / 1280;
  return [
    `<clipPath id="frame"><rect x="${x}" y="${y}" width="${width}" height="${height}" rx="10"/></clipPath>`,
    `<style>@keyframes scroll{0%,12%{transform:none}48%,62%{transform:translateY(${(height - imageHeight).toFixed(1)}px)}98%,100%{transform:none}}</style>`,
    `<g clip-path="url(#frame)"><image class="scroll" x="${(x + (width - imageWidth) / 2).toFixed(1)}" y="${y}" width="${imageWidth.toFixed(1)}" height="${imageHeight.toFixed(1)}" href="data:image/jpeg;base64,${photo}"/></g>`,
    `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="10" fill="none" stroke="${colors.edge}"/>`,
  ].join('');
}

export function renderCard(name, theme, layoutName) {
  const { title, copy, tech, art } = PROJECTS[name];
  const colors = THEMES[theme];
  const layout = LAYOUTS[layoutName];
  const { width, body, leading, bodyY } = layout;
  const lines = wrap(copy, layout.chars);
  const techY = bodyY + lines.length * leading + 14;
  const artBox = { ...layout.art, y: layout.art.y ?? techY + 36 };
  const height = Math.max(artBox.y + artBox.height, techY) + MARGIN;

  const css = [
    '.spin{animation:spin 8s linear infinite}',
    '@keyframes spin{to{transform:rotate(360deg)}}',
    '.scroll{animation:scroll 18s ease-in-out infinite}',
    '@media (prefers-reduced-motion:reduce){*{animation:none!important}}',
  ].join('');

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" font-family="${SANS}">`,
    `<style>${css}</style>`,
    `<rect x=".5" y=".5" width="${width - 1}" height="${height - 1}" rx="18" fill="${colors.card}" stroke="${colors.edge}"/>`,
    `<text x="${MARGIN}" y="${layout.titleY}" font-size="${layout.title}" font-family="${SERIF}" fill="${colors.ink}">${title}</text>`,
    ...lines.map((line, i) => `<text class="copy" x="${MARGIN}" y="${bodyY + i * leading}" font-size="${body}" fill="${colors.muted}">${line}</text>`),
    `<text x="${MARGIN}" y="${techY}" font-size="${body}" font-weight="600" fill="${colors.accent}">${tech}</text>`,
    art(artBox, colors, theme),
    '</svg>',
    '',
  ].join('\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const name of Object.keys(PROJECTS)) {
    for (const theme of Object.keys(THEMES)) {
      for (const layout of Object.keys(LAYOUTS)) writeFileSync(new URL(`../assets/${name}-${layout}-${theme}.svg`, import.meta.url), renderCard(name, theme, layout));
    }
  }
}
