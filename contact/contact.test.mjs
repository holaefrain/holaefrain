import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HALVES, INVITE, renderContact } from './generate.mjs';
import { THEMES } from '../hero/generate.mjs';

const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');

test('README links each half of the card, with no whitespace that would split them', () => {
  const [email, linkedin] = HALVES;
  const line = readme.split('\n').find((text) => text.includes(`contact-phone-light-${email.name}.svg`));
  assert.match(line, new RegExp(`^<a href="${email.href}"><picture>.*</picture></a><a href="${linkedin.href}"><picture>.*</picture></a>$`));
  assert.doesNotMatch(line, />\s+</);
  assert.equal(line.match(/width="50%"/g).length, 2);
});

test('README repeats both links as text', () => {
  for (const { href } of HALVES) assert.ok(readme.includes(`](${href})`), href);
});

for (const theme of ['dark', 'light']) {
  for (const layout of ['wide', 'phone']) {
    const svg = renderContact(theme, layout, 'email');
    const other = renderContact(theme, layout, 'linkedin');
    const [, , , halfWidth] = svg.match(/viewBox="(\d+) (\d+) (\d+) /).map(Number);

    test(`${theme} ${layout} contact halves are the same drawing, cut down the middle`, () => {
      const body = (text) => text.slice(text.indexOf('<style>'));
      assert.equal(body(svg), body(other));
      assert.match(svg, /viewBox="0 0 /);
      assert.ok(other.includes(`viewBox="${halfWidth} 0 ${halfWidth} `));
    });

    test(`${theme} ${layout} contact card shows the heading, invitation and both buttons`, () => {
      for (const text of ['Get in touch', INVITE, ...HALVES.map(({ label }) => label[layout])]) assert.ok(svg.includes(`>${text}</text>`), text);
    });

    test(`${theme} ${layout} contact buttons each stay in their own half`, () => {
      const buttons = [...svg.matchAll(/class="button" x="([\d.]+)" y="[\d.]+" width="([\d.]+)"/g)].map(([, x, width]) => [Number(x), Number(x) + Number(width)]);
      assert.equal(buttons.length, 2);
      assert.ok(buttons[0][1] < halfWidth && buttons[1][0] > halfWidth && buttons[1][1] < halfWidth * 2);
    });

    test(`${theme} ${layout} contact rings stay right of the cut, so the halves cannot fall out of step`, () => {
      const x = Number(svg.match(/translate\(([\d.]+) /)[1]);
      assert.ok(x - Number(svg.match(/class="ring" r="([\d.]+)"/)[1]) > halfWidth);
    });

    test(`${theme} ${layout} contact rings are evenly spaced, so the loop has no gap`, () => {
      const loop = Number(svg.match(/animation:ring ([\d.]+)s/)[1]);
      const delays = [...svg.matchAll(/class="ring"[^>]*animation-delay:(-?[\d.]+)s/g)].map(([, delay]) => Number(delay));
      assert.ok(delays.length > 1);
      delays.forEach((delay, i) => assert.ok(Math.abs(delay + i * loop / delays.length) < 0.01, `${delay}`));
    });

    test(`${theme} ${layout} contact rings never reach the text`, () => {
      const [, x, y] = svg.match(/translate\(([\d.]+) ([\d.]+)\)/).map(Number);
      const reach = Number(svg.match(/class="ring" r="([\d.]+)"/)[1]);
      for (const [, left, baseline, size, text] of svg.matchAll(/<text class="copy" x="([\d.]+)" y="([\d.]+)" font-size="(\d+)"[^>]*>([^<]*)</g)) {
        const right = Number(left) + text.length * size * 0.5;
        const gap = Math.hypot(Math.max(0, x - right), Math.max(0, y - baseline));
        assert.ok(gap > reach, `${text}: ${gap} <= ${reach}`);
      }
    });

    test(`${theme} ${layout} contact card is valid, on palette and still for reduced motion`, () => {
      const { card, edge, ink, muted, accent, levels } = THEMES[theme];
      for (const color of svg.match(/#[0-9a-f]{6}/g)) assert.ok([card, edge, ink, muted, accent, levels[0]].includes(color), color);
      assert.doesNotMatch(svg, /NaN|undefined/);
      assert.match(svg, /@media \(prefers-reduced-motion:reduce\)\{\*\{animation:none!important\}\}/);
    });
  }
}
