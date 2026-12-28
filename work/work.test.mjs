import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STEPS, QUOTE, renderWork } from './generate.mjs';
import { THEMES } from '../hero/generate.mjs';

for (const theme of ['dark', 'light']) {
  for (const layout of ['wide', 'phone']) {
    const svg = renderWork(theme, layout);
    const copy = (kind) => [...svg.matchAll(new RegExp(`<text class="${kind}"[^>]*>(.*?)</text>`, 'g'))].map(([, text]) => text.replace(/<[^>]+>/g, '')).join(' ');

    test(`${theme} ${layout} strip shows the whole quote and every step`, () => {
      assert.equal(copy('quote'), QUOTE.join(' '));
      assert.equal(copy('body'), STEPS.map(({ body }) => body).join(' '));
      for (const { title, project } of STEPS) assert.ok(svg.includes(`>${title}<`) && svg.includes(`>${project}<`));
    });

    test(`${theme} ${layout} strip lights twelve pads once each per loop`, () => {
      const delays = [...svg.matchAll(/<rect class="pad"[^>]*animation-delay:([\d.]+)s/g)].map(([, delay]) => Number(delay));
      assert.equal(delays.length, 12);
      assert.ok(delays.every((delay, i) => i === 0 || delay > delays[i - 1]));
      assert.ok(delays.at(-1) < Number(svg.match(/animation:pad ([\d.]+)s/)[1]));
    });

    test(`${theme} ${layout} strip keeps pads inside the boxes and text clear of the project name`, () => {
      const right = (kind) => Math.max(...[...svg.matchAll(new RegExp(`<rect class="${kind}" x="([\\d.]+)" y="[\\d.]+" width="([\\d.]+)"`, 'g'))].map(([, x, width]) => Number(x) + Number(width)));
      assert.ok(Math.abs(right('pad') - right('tile')) < 1);
      for (const [, lastLine, size, name] of svg.matchAll(/<text class="body"[^>]*y="([\d.]+)" font-size="(\d+)"[^>]*>[^<]*<\/text><text x="[\d.]+" y="([\d.]+)"/g)) assert.ok(name - lastLine >= size * 1.4, `${name - lastLine}`);
    });

    test(`${theme} ${layout} strip is valid, on palette and still for reduced motion`, () => {
      const { card, edge, ink, muted, accent, levels } = THEMES[theme];
      for (const color of svg.match(/#[0-9a-f]{6}/g)) assert.ok([card, edge, ink, muted, accent, levels[0]].includes(color), color);
      assert.doesNotMatch(svg, /NaN|undefined/);
      assert.match(svg, /@media \(prefers-reduced-motion:reduce\)\{\*\{animation:none!important\}\}/);
    });
  }
}
