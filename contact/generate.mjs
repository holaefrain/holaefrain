import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { THEMES, SANS, SERIF } from '../hero/generate.mjs';

export const HALVES = [
  { name: 'email', href: 'mailto:efraincuessy@gmail.com', label: { wide: 'efraincuessy@gmail.com', phone: 'Email' } },
  { name: 'linkedin', href: 'https://www.linkedin.com/in/holaefrain/', label: { wide: 'linkedin.com/in/holaefrain', phone: 'LinkedIn' } },
];
export const INVITE = "Tell me what you're building.";

const MARGIN = 48;
const GAP = 24;
const LOOP_SECONDS = 4;
const RINGS = 4;

const LAYOUTS = {
  wide: { width: 1200, height: 340, title: 46, titleY: 102, invite: 34, inviteY: 160, button: { y: 232, height: 60, size: 26 }, speaker: { x: 1000, y: 130, cone: 84, reach: 300 } },
  phone: { width: 640, height: 420, title: 46, titleY: 86, invite: 34, inviteY: 142, button: { y: 304, height: 68, size: 30 }, speaker: { x: 480, y: 290, cone: 82, reach: 140 } },
};

export function renderContact(theme, layoutName, half) {
  const colors = THEMES[theme];
  const layout = LAYOUTS[layoutName];
  const { width, height, button } = layout;
  const halfWidth = width / 2;
  const buttonWidth = halfWidth - MARGIN - GAP / 2;
  const { x, y, cone, reach } = layout.speaker;
  const beat = LOOP_SECONDS / RINGS;

  const css = [
    `.ring{animation:ring ${LOOP_SECONDS}s linear infinite}`,
    `.cap{animation:cap ${beat}s ease-out infinite}`,
    `@keyframes ring{0%{transform:scale(${(cone / reach).toFixed(3)});opacity:1}100%{transform:scale(1);opacity:0}}`,
    '@keyframes cap{0%{transform:scale(1.18)}60%,100%{transform:scale(1)}}',
    '@media (prefers-reduced-motion:reduce){*{animation:none!important}}',
  ].join('');

  const rings = Array.from({ length: RINGS }, (_, i) =>
    `<circle class="ring" r="${reach}" fill="none" stroke="${colors.accent}" stroke-width="2.5" vector-effect="non-scaling-stroke" opacity="0" style="animation-delay:${-i * beat}s"/>`);

  const buttons = HALVES.map(({ label }, i) => {
    const x = i ? halfWidth + GAP / 2 : MARGIN;
    return [
      `<rect class="button" x="${x}" y="${button.y}" width="${buttonWidth}" height="${button.height}" rx="10" fill="${colors.card}" stroke="${colors.accent}" stroke-width="2"/>`,
      `<text x="${x + buttonWidth / 2}" y="${button.y + button.height / 2 + button.size * 0.35}" font-size="${button.size}" text-anchor="middle" fill="${colors.ink}">${label[layoutName]}</text>`,
    ].join('');
  });

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${half === 'linkedin' ? halfWidth : 0} 0 ${halfWidth} ${height}" width="${halfWidth}" height="${height}" font-family="${SANS}">`,
    `<style>${css}</style>`,
    `<clipPath id="card"><rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="17"/></clipPath>`,
    `<rect x=".5" y=".5" width="${width - 1}" height="${height - 1}" rx="18" fill="${colors.card}" stroke="${colors.edge}"/>`,
    `<g clip-path="url(#card)"><g transform="translate(${x} ${y})">`,
    ...rings,
    `<circle r="${cone}" fill="${colors.levels[0]}" stroke="${colors.edge}" stroke-width="3"/>`,
    `<circle r="${cone * 0.72}" fill="none" stroke="${colors.edge}" stroke-width="2"/>`,
    `<circle class="cap" r="${cone * 0.34}" fill="${colors.accent}"/>`,
    '</g></g>',
    `<text class="copy" x="${MARGIN}" y="${layout.titleY}" font-size="${layout.title}" font-family="${SERIF}" fill="${colors.ink}">Get in touch</text>`,
    `<text class="copy" x="${MARGIN}" y="${layout.inviteY}" font-size="${layout.invite}" font-style="italic" font-family="${SERIF}" fill="${colors.accent}">${INVITE}</text>`,
    ...buttons,
    '</svg>',
    '',
  ].join('\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const theme of Object.keys(THEMES)) {
    for (const layout of Object.keys(LAYOUTS)) {
      for (const { name } of HALVES) writeFileSync(new URL(`../assets/contact-${layout}-${theme}-${name}.svg`, import.meta.url), renderContact(theme, layout, name));
    }
  }
}
