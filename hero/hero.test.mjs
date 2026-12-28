import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderHero } from './generate.mjs';

const { weeks } = JSON.parse(readFileSync(new URL('./contributions.json', import.meta.url)));
const squaresIn = (svg) => [...svg.matchAll(/<rect class="([^"]+)" x="([\d.]+)" y="([\d.]+)"([^>]*)>/g)].map(([, kind, x, y, rest]) => ({ kind, x: Number(x), y: Number(y), rest }));

test('contribution data is 27 whole weeks of levels, with no counts', () => {
  assert.equal(weeks.length, 27);
  for (const week of weeks) assert.match(week, /^[0-4]{7}$/);
});

for (const theme of ['dark', 'light']) {
  for (const layout of ['wide', 'phone']) {
    const svg = renderHero(theme, layout, weeks);
    const squares = squaresIn(svg);
    const loop = Number(svg.match(/translateX\(-([\d.]+)px\)/)[1]);
    const width = Number(svg.match(/viewBox="0 0 (\d+) /)[1]);

    test(`${theme} ${layout} hero loops onto an identical copy, twinkle included`, () => {
      const half = squares.length / 2;
      assert.equal(half, 27 * 7);
      for (let i = 0; i < half; i++) assert.deepEqual(squares[i + half], { ...squares[i], x: squares[i].x + loop });
    });

    test(`${theme} ${layout} hero never shows the end of the stream`, () => {
      assert.ok(loop >= width, 'one copy must cover the whole card');
    });

    test(`${theme} ${layout} hero drifts at a constant speed forever`, () => {
      assert.match(svg, /\.stream\{animation:drift \d+s linear infinite\}/);
    });

    test(`${theme} ${layout} hero twinkles only on days with contributions`, () => {
      const active = weeks.join('').replace(/0/g, '').length;
      assert.equal(squares.filter(({ kind }) => kind.startsWith('on')).length, active * 2);
    });

    test(`${theme} ${layout} hero shows no contribution count`, () => {
      const words = [...svg.matchAll(/<text[^>]*>([^<]*)</g)].map(([, text]) => text).join(' ');
      assert.doesNotMatch(words, /\d|contribution/i);
    });

    test(`${theme} ${layout} hero holds still for reduced motion and is under 60 KB`, () => {
      assert.match(svg, /@media \(prefers-reduced-motion:reduce\)\{\*\{animation:none!important\}\}/);
      assert.doesNotMatch(svg, /NaN|undefined/);
      assert.ok(Buffer.byteLength(svg) < 60 * 1024);
    });
  }
}
