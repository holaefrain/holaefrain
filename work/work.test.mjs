import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STEPS, QUOTE, renderWork } from './generate.mjs';
import { THEMES } from '../hero/generate.mjs';

test('README describes every step in the image text', () => {
  const alt = readFileSync(new URL('../README.md', import.meta.url), 'utf8').match(/work-phone-light\.svg"[^>]*alt="([^"]+)"/)[1];
  for (const text of [QUOTE.join(' '), ...STEPS.flatMap(({ title, body }) => [title, body])]) assert.ok(alt.includes(text), text);
});

for (const theme of ['dark', 'light']) {
  for (const layout of ['wide', 'phone']) {
    const svg = renderWork(theme, layout);
    const copy = (kind) => [...svg.matchAll(new RegExp(`<text class="${kind}"[^>]*>(.*?)</text>`, 'g'))].map(([, text]) => text.replace(/<[^>]+>/g, '')).join(' ');

    test(`${theme} ${layout} strip shows the whole quote and every step`, () => {
      assert.equal(copy('quote'), QUOTE.join(' '));
      assert.equal(copy('body'), STEPS.map(({ body }) => body).join(' '));
      for (const { title } of STEPS) assert.ok(svg.includes(`>${title}<`), title);
    });

    test(`${theme} ${layout} strip lights sixteen pads once each per loop`, () => {
      const delays = [...svg.matchAll(/<rect class="pad"[^>]*animation-delay:([\d.]+)s/g)].map(([, delay]) => Number(delay));
      assert.equal(delays.length, 16);
      assert.ok(delays.every((delay, i) => i === 0 || delay > delays[i - 1]));
      assert.ok(delays.at(-1) < Number(svg.match(/animation:pad ([\d.]+)s/)[1]));
    });

    test(`${theme} ${layout} strip keeps pads and body text inside the boxes`, () => {
      const right = (kind) => Math.max(...[...svg.matchAll(new RegExp(`<rect class="${kind}" x="([\\d.]+)" y="[\\d.]+" width="([\\d.]+)"`, 'g'))].map(([, x, width]) => Number(x) + Number(width)));
      assert.ok(Math.abs(right('pad') - right('tile')) < 1);
      const boxes = [...svg.matchAll(/<rect class="tile" x="([\d.]+)" y="([\d.]+)" width="[\d.]+" height="([\d.]+)"/g)].map(([, x, y, height]) => [Number(x), Number(y), Number(y) + Number(height)]);
      for (const [, x, y] of svg.matchAll(/<text class="body" x="([\d.]+)" y="([\d.]+)"/g)) assert.ok(boxes.some(([left, top, bottom]) => x - left === 22 && y > top && bottom - y >= 20), `${x},${y}`);
    });

    test(`${theme} ${layout} strip is valid, on palette and still for reduced motion`, () => {
      const { card, edge, ink, muted, accent, levels } = THEMES[theme];
      for (const color of svg.match(/#[0-9a-f]{6}/g)) assert.ok([card, edge, ink, muted, accent, levels[0]].includes(color), color);
      assert.doesNotMatch(svg, /NaN|undefined/);
      assert.match(svg, /@media \(prefers-reduced-motion:reduce\)\{\*\{animation:none!important\}\}/);
    });
  }
}
