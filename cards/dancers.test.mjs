import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DANCERS, FRAMES, LOOP_SECONDS, renderDancers, skeleton } from './dancers.mjs';
import { THEMES } from '../hero/generate.mjs';

const distance = ([x1, y1], [x2, y2]) => Math.hypot(x1 - x2, y1 - y2);
const frames = Array.from({ length: FRAMES }, (_, i) => i);

for (const dancer of DANCERS) {
  test(`${dancer.name} never stretches a limb`, () => {
    for (const frame of frames) {
      const { legs, arms } = skeleton(dancer, frame);
      for (const [limbs, upper, lower] of [[legs, 64, 62], [arms, 42, 40]]) {
        for (const { start, joint, end } of limbs) {
          // An arm swinging across the body looks shorter as it points at the viewer, but nothing may grow.
          assert.ok(distance(start, joint) <= upper + 0.01 && distance(joint, end) <= lower + 0.01, `frame ${frame}`);
          if (limbs === legs) assert.ok(Math.abs(distance(start, joint) - upper) < 0.01 && Math.abs(distance(joint, end) - lower) < 0.01, `leg, frame ${frame}`);
        }
      }
    }
  });

  test(`${dancer.name} keeps planted feet still`, () => {
    for (const foot of [0, 1]) {
      dancer.poses.forEach((pose, beat) => {
        const next = dancer.poses[(beat + 1) % dancer.poses.length];
        if (pose.feet[foot][1] || next.feet[foot][1] || pose.feet[foot][0] !== next.feet[foot][0]) return;
        const perBeat = FRAMES / dancer.poses.length;
        for (let i = 0; i <= perBeat; i++) assert.ok(distance(skeleton(dancer, beat * perBeat + i).legs[foot].end, [pose.feet[foot][0], -8]) < 1.5, `foot ${foot}, beat ${beat}, frame ${i}`);
      });
    }
  });

  test(`${dancer.name} moves on every beat and loops without a jump`, () => {
    const travel = frames.map((frame) => {
      const [now, next] = [skeleton(dancer, frame), skeleton(dancer, frame + 1)];
      return Math.max(...[now.arms, now.legs].flat().map(({ end }, i) => distance(end, [next.arms, next.legs].flat()[i].end)));
    });
    assert.ok(Math.max(...travel) > 5);
    assert.ok(travel.at(-1) <= Math.max(...travel.slice(0, -1)) + 0.01);
  });
}

for (const theme of ['dark', 'light']) {
  const svg = renderDancers({ x: 0, y: 0, width: 484, height: 304 }, THEMES[theme]);

  test(`${theme} dancers show exactly one frame at any moment`, () => {
    for (const group of svg.split('data-name=').slice(1).filter((part) => part.includes('<path'))) {
      const starts = [...group.matchAll(/animation-delay:(-?[\d.]+)s/g)].map(([, delay]) => (Number(delay) + LOOP_SECONDS) % LOOP_SECONDS);
      assert.equal(starts.length, FRAMES);
      const slots = starts.map((start) => Math.round(start / (LOOP_SECONDS / FRAMES)));
      assert.equal(new Set(slots).size, FRAMES);
    }
  });

  test(`${theme} dancers leave one still frame each when motion is off, and one is the accent colour`, () => {
    assert.equal(svg.match(/class="f k"/g).length, DANCERS.length);
    assert.match(svg, /\.f\.k\{visibility:visible\}/);
    assert.equal(svg.split(`stroke="${THEMES[theme].accent}"`).length - 1, 1);
  });

  test(`${theme} dancers are drawn the same way every time`, () => {
    assert.equal(renderDancers({ x: 0, y: 0, width: 484, height: 304 }, THEMES[theme]), svg);
  });
}
