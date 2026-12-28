// Procedural closed circuit. All dimensions are metres.
const TAU = Math.PI * 2;
const RAW_COUNT = 1600;
const TARGET_LENGTH = 2000;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function rawPoint(t) {
  const c = Math.cos(t), s = Math.sin(t);
  const radiusX = 286 + 52 * Math.cos(3 * t + 0.35) + 18 * Math.sin(5 * t);
  const radiusZ = 214 + 38 * Math.sin(2 * t - 0.4) + 14 * Math.cos(4 * t);
  return {
    x: radiusX * c,
    z: radiusZ * s,
    y: 13 + 15 * Math.sin(2 * t + 0.5) + 8 * Math.sin(5 * t - 0.7) + 3 * Math.cos(7 * t)
  };
}

function makeRaw() {
  const points = [];
  for (let i = 0; i <= RAW_COUNT; i++) points.push(rawPoint((i / RAW_COUNT) * TAU));
  let length = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    length += Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
  }
  const scale = TARGET_LENGTH / length;
  return points.map(p => ({ x: p.x * scale, y: p.y * scale, z: p.z * scale }));
}

const raw = makeRaw();
const lengths = [0];
for (let i = 1; i < raw.length; i++) {
  const a = raw[i - 1], b = raw[i];
  lengths.push(lengths[i - 1] + Math.hypot(b.x-a.x, b.y-a.y, b.z-a.z));
}
const TRACK_LENGTH = lengths[lengths.length - 1];

export function sampleTrack(distance) {
  const s = ((distance % TRACK_LENGTH) + TRACK_LENGTH) % TRACK_LENGTH;
  let lo = 0, hi = lengths.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (lengths[mid] < s) lo = mid + 1; else hi = mid;
  }
  const i = Math.max(1, lo);
  const a = raw[i - 1], b = raw[i];
  const span = Math.max(0.0001, lengths[i] - lengths[i - 1]);
  const f = (s - lengths[i - 1]) / span;
  const p = { x: a.x + (b.x-a.x)*f, y: a.y + (b.y-a.y)*f, z: a.z + (b.z-a.z)*f };
  const prev = raw[(i - 2 + RAW_COUNT) % RAW_COUNT];
  const next = raw[(i + 1) % RAW_COUNT];
  const tx = next.x - prev.x, tz = next.z - prev.z;
  const inv = 1 / Math.max(0.0001, Math.hypot(tx, tz));
  const tangent = { x: tx * inv, z: tz * inv };
  const right = { x: -tangent.z, z: tangent.x };
  const curvature = ((tx * (next.z - 2*p.z + prev.z)) - (tz * (next.x - 2*p.x + prev.x))) / Math.max(1, Math.hypot(tx,tz) ** 3);
  const bank = clamp(curvature * 115, -0.24, 0.24);
  return { ...p, tangent, right, curvature, bank, distance: s };
}

export function getTrackLength() { return TRACK_LENGTH; }
export function getTrackSamples(count = 800) {
  return Array.from({ length: count }, (_, i) => sampleTrack((i / count) * TRACK_LENGTH));
}
