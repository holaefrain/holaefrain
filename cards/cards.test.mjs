import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROJECTS, renderCard, wrap } from './generate.mjs';

test('wrapping keeps every word and respects the limit', () => {
  const text = 'You draw the pitch and volume curves instead of picking samples.';
  const lines = wrap(text, 20);
  assert.equal(lines.join(' '), text);
  assert.ok(lines.every((line) => line.length <= 20));
});

for (const name of Object.keys(PROJECTS)) {
  for (const theme of ['dark', 'light']) {
    for (const layout of ['wide', 'phone']) {
      const svg = renderCard(name, theme, layout);
      const words = [...svg.matchAll(/<text class="copy"[^>]*>([^<]*)</g)].map(([, text]) => text).join(' ');

      test(`${name} ${theme} ${layout} card shows its full description`, () => {
        assert.equal(words, PROJECTS[name].copy);
      });

      test(`${name} ${theme} ${layout} card is self-contained and valid`, () => {
        assert.doesNotMatch(svg, /NaN|undefined/);
        for (const [, href] of svg.matchAll(/href="([^"]{0,30})/g)) assert.match(href, /^data:image\/jpeg;base64,/);
        const ids = [...svg.matchAll(/ id="([^"]+)"/g)].map(([, id]) => id);
        assert.equal(new Set(ids).size, ids.length);
      });

      test(`${name} ${theme} ${layout} card holds still for reduced motion and is under 220 KB`, () => {
        assert.match(svg, /@media \(prefers-reduced-motion:reduce\)\{\*\{animation:none!important\}\}/);
        assert.ok(Buffer.byteLength(svg) < 220 * 1024);
      });
    }
  }
}

test('the DOOF card keeps reshaping its kick, starting and ending on the same curve', () => {
  const loops = [...renderCard('doof', 'dark', 'wide').matchAll(/<animate attributeName="d"[^>]*>/g)].map(([tag]) => tag);
  assert.ok(loops.length > 0);
  for (const tag of loops) {
    const frames = tag.match(/values="([^"]+)"/)[1].split(';');
    const times = tag.match(/keyTimes="([^"]+)"/)[1].split(';').map(Number);
    assert.match(tag, /repeatCount="indefinite"/);
    assert.equal(frames[0], frames.at(-1));
    assert.equal(times.length, frames.length);
    assert.equal(times[0], 0);
    assert.equal(times.at(-1), 1);
    assert.ok(times.every((time, i) => i === 0 || time >= times[i - 1]));
  }
});
