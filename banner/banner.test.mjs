import { test } from 'node:test';
import assert from 'node:assert/strict';
import { valueAt, pitchNodes, ampNodes, kickWave } from './envelope.mjs';
import { renderBanner } from './generate.mjs';

const near = (actual, expected, tolerance) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not within ${tolerance} of ${expected}`);

test('default pitch starts at 150 Hz, lands on 50 Hz and holds', () => {
  assert.equal(valueAt(pitchNodes(0), 0), 150);
  near(valueAt(pitchNodes(0), 0.3), 50, 1e-6);
  near(valueAt(pitchNodes(0), 0.45), 50, 1e-6);
});

test('default pitch is a straight line between its nodes', () => {
  near(valueAt(pitchNodes(0), 0.15), 100, 1e-3);
});

test('bending the pitch makes it drop sooner without moving its ends', () => {
  assert.ok(valueAt(pitchNodes(1), 0.05) < valueAt(pitchNodes(0), 0.05));
  near(valueAt(pitchNodes(1), 0), 150, 1e-6);
  near(valueAt(pitchNodes(1), 0.3), 50, 1e-6);
});

test('amp peaks at 2 ms and has faded by 0.4 s', () => {
  near(valueAt(ampNodes(), 0.002), 1, 1e-6);
  near(valueAt(ampNodes(), 0.4), 0.00001, 1e-6);
});

test('kick wave has the requested points per cycle, in time order', () => {
  const wave = kickWave(0, 38, 14);
  assert.equal(wave.length, 38 * 14 + 1);
  assert.equal(wave[0].time, 0);
  assert.ok(wave.every((point, i) => i === 0 || point.time > wave[i - 1].time));
});

test('kick wave stays in range and has faded by 0.4 s', () => {
  for (const bend of [0, 0.5, 1]) {
    for (const { time, value } of kickWave(bend, 38, 14)) {
      assert.ok(Math.abs(value) <= 1);
      if (time > 0.4) assert.ok(Math.abs(value) < 0.001);
    }
  }
});

test('default kick completes the 30 cycles its pitch envelope adds up to in 0.3 s', () => {
  near(kickWave(0, 38, 14)[30 * 14].time, 0.3, 1e-3);
});

test('bending the pitch stretches the kick, so each cycle ends later', () => {
  const straight = kickWave(0, 38, 14);
  const bent = kickWave(1, 38, 14);
  for (const cycle of [5, 15, 25]) assert.ok(bent[cycle * 14].time > straight[cycle * 14].time);
});

const themeColors = {
  dark: ['#00ffff', '#ffa500', '#ffffff'],
  light: ['#007a8a', '#b35c00', '#1f2328'],
};

for (const [theme, colors] of Object.entries(themeColors)) {
  test(`${theme} banner uses only its own colors`, () => {
    const used = new Set(renderBanner(theme).match(/#[0-9a-f]{6}/gi));
    assert.deepEqual([...used].sort(), [...colors].sort());
  });

  test(`${theme} banner has no text, background or invalid coordinates`, () => {
    const svg = renderBanner(theme);
    assert.match(svg, /viewBox="0 0 1200 300"/);
    assert.doesNotMatch(svg.replace(/<clipPath.*?<\/clipPath>/gs, ''), /<text|<rect|NaN|undefined/);
  });

  test(`${theme} banner lines keep their thickness at any width`, () => {
    const svg = renderBanner(theme);
    assert.equal(svg.match(/<path/g).length, svg.match(/vector-effect="non-scaling-stroke"/g).length);
  });

  test(`${theme} banner plays once and is finished by 4 s`, () => {
    const animations = renderBanner(theme).match(/<animate [^>]*>/g);
    assert.ok(animations.length > 0);
    for (const animation of animations) {
      assert.match(animation, /begin="0s"/);
      assert.match(animation, /fill="freeze"/);
      assert.doesNotMatch(animation, /repeat/);
      assert.ok(Number(animation.match(/dur="([\d.]+)s"/)[1]) <= 4);
    }
  });

  test(`${theme} banner shapes match point for point and end on the still version`, () => {
    const shapes = [...renderBanner(theme).matchAll(/<path d="([^"]+)"[^>]*><animate attributeName="d"[^>]*values="([^"]+)" keyTimes="([^"]+)"/g)];
    assert.ok(shapes.length > 0);
    for (const [, still, values, keyTimes] of shapes) {
      const frames = values.split(';');
      assert.ok(frames.length >= 12);
      assert.equal(keyTimes.split(';').length, frames.length);
      assert.equal(new Set(frames.map((frame) => frame.split('L').length)).size, 1);
      assert.equal(frames.at(-1), still);
    }
  });

  test(`${theme} banner is under 150 KB`, () => {
    assert.ok(Buffer.byteLength(renderBanner(theme)) < 150 * 1024);
  });

  test(`${theme} banner swaps to a still version for reduced motion`, () => {
    const svg = renderBanner(theme);
    assert.match(svg, /<style>\.still\{display:none\}@media \(prefers-reduced-motion:reduce\)\{\.still\{display:inline\}\.moving\{display:none\}\}<\/style>/);
    const [, moving] = svg.match(/<g class="moving"[^>]*>(.*?)<\/g>/s);
    const [, still] = svg.match(/<g class="still" clip-path="url\(#edge\)">(.*?)<\/g>/s);
    assert.match(svg, /<clipPath id="edge"><rect width="1187" height="300"\/><\/clipPath>/);
    assert.doesNotMatch(still, /<animate/);
    assert.equal(still, moving.replace(/<animate [^>]*>/g, ''));
  });
}
