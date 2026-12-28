export const FRAMES = 24;
export const LOOP_SECONDS = 2;

const THIGH = 64;
const SHIN = 62;
const UPPER_ARM = 42;
const FOREARM = 40;
const TORSO = 74;

// Each pose lands on a beat. Feet are floor positions, hands are measured from the chest, y points down.
export const DANCERS = [
  {
    name: 'stepper', x: 64, scale: 0.94, legs: [14, 11, 18], hair: 'curls',
    poses: [
      { hip: [8, -128], lean: 0.16, head: 0.1, feet: [[-22, -58], [12, 0]], knees: [-1, 1], hands: [[-50, 44], [62, -34]], elbows: [1, 1] },
      { hip: [0, -118], lean: 0, head: -0.05, feet: [[-22, 0], [22, 0]], knees: [-1, 1], hands: [[-44, 48], [44, 48]], elbows: [1, -1] },
      { hip: [-8, -128], lean: -0.16, head: -0.1, feet: [[-12, 0], [22, -58]], knees: [-1, 1], hands: [[-62, -34], [50, 44]], elbows: [-1, -1] },
      { hip: [0, -118], lean: 0, head: 0.05, feet: [[-22, 0], [22, 0]], knees: [-1, 1], hands: [[-44, 48], [44, 48]], elbows: [1, -1] },
    ],
  },
  {
    name: 'skirt', x: 184, scale: 0.92, legs: [9, 7, 5], hair: 'long', skirt: true,
    poses: [
      { hip: [16, -126], lean: -0.24, head: -0.2, feet: [[-12, 0], [18, 0]], knees: [-1, 1], hands: [[-50, -58], [46, -66]], elbows: [1, -1] },
      { hip: [2, -118], lean: 0, head: 0.05, feet: [[-12, 0], [18, 0]], knees: [-1, 1], hands: [[-66, -26], [66, -26]], elbows: [1, -1] },
      { hip: [-16, -126], lean: 0.24, head: 0.2, feet: [[-12, 0], [18, 0]], knees: [-1, 1], hands: [[-46, -66], [50, -58]], elbows: [1, -1] },
      { hip: [-6, -124], lean: -0.05, head: -0.05, feet: [[-12, 0], [52, -44]], knees: [-1, 1], hands: [[-74, 4], [70, 10]], elbows: [1, -1] },
    ],
  },
  {
    name: 'low', x: 312, scale: 0.98, accent: true, legs: [15, 12, 19], hair: 'short',
    poses: [
      { hip: [-18, -96], lean: 0.36, head: 0.05, feet: [[-44, 0], [44, 0]], knees: [-1, 1], hands: [[-48, 40], [74, -28]], elbows: [1, 1] },
      { hip: [0, -110], lean: 0.05, head: 0, feet: [[-44, 0], [44, 0]], knees: [-1, 1], hands: [[-22, 40], [22, 30]], elbows: [1, -1] },
      { hip: [18, -96], lean: -0.36, head: -0.05, feet: [[-44, 0], [44, 0]], knees: [-1, 1], hands: [[-74, -28], [48, 40]], elbows: [-1, -1] },
      { hip: [0, -110], lean: -0.05, head: 0, feet: [[-44, 0], [44, 0]], knees: [-1, 1], hands: [[-22, 30], [22, 40]], elbows: [1, -1] },
    ],
  },
  {
    name: 'jumper', x: 430, scale: 0.88, legs: [13, 11, 15], hair: 'bun',
    poses: [
      { hip: [0, -112], lean: 0.1, head: 0.14, feet: [[-14, 0], [16, 0]], knees: [-1, 1], hands: [[-40, 38], [44, -22]], elbows: [1, -1] },
      { hip: [2, -154], lean: -0.08, head: -0.14, feet: [[-30, -46], [12, -26]], knees: [-1, 1], hands: [[-60, 14], [28, -78]], elbows: [1, -1] },
      { hip: [0, -112], lean: 0.1, head: 0.14, feet: [[-14, 0], [16, 0]], knees: [-1, 1], hands: [[-38, 40], [46, -18]], elbows: [1, -1] },
      { hip: [-2, -154], lean: -0.08, head: -0.14, feet: [[-12, -26], [30, -46]], knees: [-1, 1], hands: [[-58, 20], [24, -80]], elbows: [1, -1] },
    ],
  },
];

const mix = (a, b, t) => (Array.isArray(a) ? a.map((value, i) => mix(value, b[i], t)) : a + (b - a) * t);
const add = ([x, y], [dx, dy], by = 1) => [x + dx * by, y + dy * by];
const turn = ([x, y], angle) => [x * Math.cos(angle) - y * Math.sin(angle), x * Math.sin(angle) + y * Math.cos(angle)];

export function poseAt(dancer, frame) {
  const beat = ((frame % FRAMES + FRAMES) % FRAMES) / FRAMES * dancer.poses.length;
  const from = dancer.poses[Math.floor(beat)];
  const to = dancer.poses[(Math.floor(beat) + 1) % dancer.poses.length];
  const t = beat % 1;
  const eased = t * t * (3 - 2 * t);
  return Object.fromEntries(Object.keys(from).map((key) => [key, mix(from[key], to[key], eased)]));
}

// Finds the knee or elbow, pulling the end in if it is out of reach so limbs never stretch.
export function bend(start, end, upper, lower, side) {
  const [dx, dy] = [end[0] - start[0], end[1] - start[1]];
  const wanted = Math.hypot(dx, dy) || 1;
  const reach = Math.min(wanted, upper + lower - 1);
  const unit = [dx / wanted, dy / wanted];
  const along = (upper ** 2 - lower ** 2 + reach ** 2) / (2 * reach);
  const out = Math.sqrt(Math.max(0, upper ** 2 - along ** 2)) * side;
  return { joint: add(add(start, unit, along), [unit[1], -unit[0]], out), end: add(start, unit, reach) };
}

export function skeleton(dancer, frame) {
  const pose = poseAt(dancer, frame);
  const { hip, lean } = pose;
  const chest = add(hip, turn([0, -TORSO], lean));
  const across = (from, half, angle) => [add(from, turn([-half, 0], angle)), add(from, turn([half, 0], angle))];
  const hips = across(hip, 9, lean * 0.4);
  const shoulders = across(chest, 21, lean * 1.2);
  return {
    pose, hip, chest, hips, shoulders,
    legs: pose.feet.map((foot, i) => ({ start: hips[i], ...bend(hips[i], add(foot, [0, -8]), THIGH, SHIN, pose.knees[i]) })),
    arms: pose.hands.map((hand, i) => ({ start: shoulders[i], ...bend(shoulders[i], add(chest, hand), UPPER_ARM, FOREARM, pose.elbows[i]) })),
  };
}

// Repeatable randomness, so regenerating the art gives the same drawing.
function random(seed) {
  let state = seed * 2654435761 % 4294967296;
  return () => (state = (state * 1664525 + 1013904223) % 4294967296) / 4294967296;
}

function sketchNoise(seed) {
  const next = random(seed);
  return (limit) => +(next() * limit).toFixed(1);
}

function sketcher(seed) {
  const next = random(seed);
  const wobble = (size) => (next() - 0.5) * 2 * size;
  const shaky = (points, size) => points.map(([x, y]) => [Math.round(x + wobble(size)), Math.round(y + wobble(size))]);

  // Curves through the midpoints of a shaky outline, which rounds corners the way a loose hand does.
  const curve = (points, size, closed) => {
    const p = shaky(points, size);
    const middle = (a, b) => [Math.round((a[0] + b[0]) / 2), Math.round((a[1] + b[1]) / 2)];
    const stops = closed ? p.map((point, i) => middle(point, p[(i + 1) % p.length])) : p.slice(1, -1).map((point, i) => (i === p.length - 3 ? p.at(-1) : middle(point, p[i + 2])));
    const controls = closed ? p : p.slice(1, -1);
    let pen = closed ? stops.at(-1) : p[0];
    const step = ([x, y]) => `${x - pen[0]} ${y - pen[1]}`;
    let d = `M${pen.join(' ')}q`;
    controls.forEach((control, i) => {
      d += `${i ? ' ' : ''}${step(control)} ${step(stops[i])}`;
      pen = stops[i];
    });
    return d.replace(/ -/g, '-');
  };
  return (points, closed = false) => curve(points, 0.8, closed) + curve(points, 2.6, closed);
}

function limb({ start, joint, end }, [top, middle, bottom]) {
  const normal = (a, b) => {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / length, (b[0] - a[0]) / length];
  };
  const [n1, n2] = [normal(start, joint), normal(joint, end)];
  const bisector = add(n1, n2);
  const size = Math.hypot(...bisector) || 1;
  const n = bisector.map((value) => value / size);
  const side = (sign) => [add(start, n1, top * sign), add(mix(start, joint, 0.6), n1, (top + middle) / 2 * sign), add(joint, n, middle * 1.15 * sign), add(mix(joint, end, 0.4), n2, middle * sign), add(end, n2, bottom * sign)];
  return [...side(1), ...side(-1).reverse()];
}

function drawFrame(dancer, frame, seed) {
  const sketch = sketcher(seed * 101 + frame + 1);
  const bones = skeleton(dancer, frame);
  const { hip, chest, hips, shoulders, legs, arms, pose } = bones;
  const before = poseAt(dancer, frame - 2);
  const drag = [(before.hip[0] - hip[0]) * 1.1, (before.hip[1] - hip[1]) * 0.6];
  const line = (d) => `<path d="${d}"/>`;
  const solid = (d) => `<path class="i" d="${d}"/>`;

  const feet = legs.map(({ end }, i) => {
    const way = i ? 1 : -1;
    const lift = pose.feet[i][1] < -4 ? 0.45 * way : 0;
    return line(sketch([[-6 * way, -5], [-7 * way, 7], [14 * way, 8], [21 * way, 5], [8 * way, -4]].map((point) => add(end, turn(point, lift))), true));
  });
  const trousers = legs.map((leg) => line(sketch(limb(leg, dancer.legs))));
  const sleeves = arms.map((arm) => {
    const [dx, dy] = [arm.end[0] - arm.joint[0], arm.end[1] - arm.joint[1]].map((value) => value / FOREARM);
    const hand = [[-5, 0], [-6, 8], [0, 14], [6, 8], [5, 0]].map(([across, out]) => [arm.end[0] - dy * across + dx * out, arm.end[1] + dx * across + dy * out]);
    return line(sketch(hand, true)) + line(sketch(limb(arm, [9, 7, 6])));
  });

  const lean = (point) => add(hip, turn(point, pose.lean));
  const shirt = [add(shoulders[0], [2, -4]), add(shoulders[0], [-5, 6]), lean([-15, -34]), lean([-17, 6]), lean([0, 10]), lean([17, 6]), lean([15, -34]), add(shoulders[1], [5, 6]), add(shoulders[1], [-2, -4]), add(chest, [0, -7])];
  const skirt = dancer.skirt ? line(sketch([lean([-14, -10]), add(add(hips[0], [-20, 28]), drag, 0.5), add(add(hips[0], [-32, 62]), drag), add(add(hip, [-8, 56]), drag), add(add(hip, [10, 66]), drag), add(add(hips[1], [32, 58]), drag), add(add(hips[1], [20, 26]), drag, 0.5), lean([14, -10])], true)) : '';

  const angle = pose.lean * 0.5 + pose.head;
  const skull = add(chest, turn([0, -34], angle));
  const face = (point) => add(skull, turn(point, angle));
  const oval = (rx, ry, count, offset = [0, 0], bump = 0) => Array.from({ length: count }, (_, i) => {
    const a = i / count * Math.PI * 2;
    const grow = 1 + (i % 2 ? bump : 0);
    return face([offset[0] + Math.sin(a) * rx * grow, offset[1] - Math.cos(a) * ry * grow]);
  });
  const cap = [[-17, 2], [-18, -14], [-8, -25], [8, -25], [18, -14], [17, 2], [11, -8], [0, -12], [-11, -8]].map(face);
  const strands = [face([-8, -24]), face([-19, -8]), add(face([-21, 18]), drag, 0.6), add(face([-22, 44]), drag, 1.4), add(face([-10, 34]), drag), face([-12, 0]), face([0, -14]), face([13, -4]), add(face([16, 24]), drag, 0.8), add(face([22, 6]), drag, 0.3), face([17, -16]), face([6, -25])];
  const hair = {
    curls: () => solid(sketch(oval(20, 13, 14, [0, -15], 0.22), true)),
    short: () => solid(sketch(cap, true)),
    long: () => solid(sketch(strands, true)),
    bun: () => solid(sketch(cap, true)) + solid(sketch(oval(9, 9, 8, [4, -30]), true)),
  }[dancer.hair]();
  const neck = line(sketch([add(chest, [-7, 0]), add(chest, [-6, -8]), face([-6, 16]), face([6, 16]), add(chest, [6, -8]), add(chest, [7, 0])]));

  return feet.join('') + trousers.join('') + skirt + neck + line(sketch(shirt, true)) + line(sketch(oval(14, 21, 10), true)) + hair + sleeves.join('');
}

export function renderDancers({ x, y, width, height }, colors) {
  const fit = Math.min(width / 484, height / 304);
  const left = x + (width - 484 * fit) / 2;
  const frameSeconds = LOOP_SECONDS / FRAMES;
  const css = [
    `.d{stroke-width:2.4;stroke-linejoin:round;stroke-linecap:round;fill:${colors.card}}`,
    `.f{visibility:hidden;animation:flip ${LOOP_SECONDS}s step-end infinite}.f.k{visibility:visible}`,
    `@keyframes flip{0%{visibility:visible}${(100 / FRAMES + 0.02).toFixed(2)}%,100%{visibility:hidden}}`,
  ].join('');

  const people = DANCERS.map((dancer, n) => {
    const ink = dancer.accent ? colors.accent : colors.ink;
    const frames = Array.from({ length: FRAMES }, (_, i) =>
      `<g class="f${i ? '' : ' k'}" style="animation-delay:${(i ? (i - FRAMES) * frameSeconds : 0).toFixed(4)}s">${drawFrame(dancer, i, n + 1)}</g>`);
    return `<g class="d" data-name="${dancer.name}" stroke="${ink}" transform="translate(${dancer.x} 296) scale(${dancer.scale})"><style>[data-name=${dancer.name}] .i{fill:${ink}}</style>${frames.join('')}</g>`;
  });

  // Specks of the card colour break up the lines like the grain of paper under charcoal.
  const speck = sketchNoise(7);
  const grain = Array.from({ length: 150 }, () => `M${speck(96)} ${speck(96)}l${speck(5) - 2} ${speck(5) - 2}`).join('');
  const paper = `<pattern id="grain" width="96" height="96" patternUnits="userSpaceOnUse"><path d="${grain}" stroke="${colors.card}" stroke-width="1.1"/></pattern>`;

  return `<style>${css}</style>${paper}<g transform="translate(${left.toFixed(1)} ${y}) scale(${fit.toFixed(4)})">${people.join('')}<rect width="484" height="304" fill="url(#grain)"/></g>`;
}
