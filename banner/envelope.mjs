const BISECTION_STEPS = 40;

const lerp = (a, b, t) => a + (b - a) * t;
const lerpPoint = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

// De Casteljau's algorithm, ported from DOOF's BezierSegment::pointAt.
function pointAt(p0, c1, c2, p3, t) {
  const ab = lerpPoint(p0, c1, t);
  const bc = lerpPoint(c1, c2, t);
  const cd = lerpPoint(c2, p3, t);
  return lerpPoint(lerpPoint(ab, bc, t), lerpPoint(bc, cd, t), t);
}

// Finds the curve's value at a given time, holding the first and last values outside the nodes.
export function valueAt(nodes, time) {
  const first = nodes[0];
  const last = nodes[nodes.length - 1];
  if (time <= first.time) return first.value;
  if (time >= last.time) return last.value;

  const next = nodes.findIndex((node) => time < node.time);
  const a = nodes[next - 1];
  const b = nodes[next];
  const p0 = [a.time, a.value];
  const p3 = [b.time, b.value];
  const c1 = a.out ?? p0;
  const c2 = b.in ?? p3;

  let lo = 0;
  let hi = 1;
  for (let i = 0; i < BISECTION_STEPS; i++) {
    const mid = (lo + hi) / 2;
    if (pointAt(p0, c1, c2, p3, mid)[0] < time) lo = mid;
    else hi = mid;
  }
  return pointAt(p0, c1, c2, p3, (lo + hi) / 2)[1];
}

// Bend 0 is DOOF's default pitch envelope, bend 1 is the punchier sweep the banner settles on.
export function pitchNodes(bend) {
  return [
    { time: 0, value: 150, out: lerpPoint([0, 150], [0.02, 60], bend) },
    { time: 0.3, value: 50, in: lerpPoint([0.3, 50], [0.08, 50], bend) },
  ];
}

// DOOF's default amp envelope.
export function ampNodes() {
  return [
    { time: 0, value: 0 },
    { time: 0.002, value: 1 },
    { time: 0.4, value: 0.00001 },
  ];
}

const SAMPLE_RATE = 48000;

// A sine whose phase is the running sum of the pitch curve, shaped by the amp curve.
// Points are spaced by cycle, not time, so each one keeps its place in the wave as the pitch bends.
export function kickWave(bend, cycles, pointsPerCycle) {
  const pitch = pitchNodes(bend);
  const amp = ampNodes();
  const points = [{ time: 0, value: 0 }];
  let phase = 0;

  for (let sample = 0; points.length <= cycles * pointsPerCycle; sample++) {
    const step = valueAt(pitch, sample / SAMPLE_RATE) / SAMPLE_RATE;
    const target = points.length / pointsPerCycle;
    if (phase + step >= target) {
      const time = (sample + (target - phase) / step) / SAMPLE_RATE;
      points.push({ time, value: Math.sin(2 * Math.PI * target) * valueAt(amp, time) });
    }
    phase += step;
  }
  return points;
}
