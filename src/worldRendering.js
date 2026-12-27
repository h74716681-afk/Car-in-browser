const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function getLodTier(distance, quality = "medium") {
  const d = Math.max(0, distance);
  const scale = quality === "low" ? 0.55 : quality === "high" ? 1.35 : 1;
  if (d < 55 * scale) return 0;
  if (d < 190 * scale) return 1;
  return 2;
}

export function quantizeAttributeValue(value, step = 1 / 1024) {
  if (!Number.isFinite(value) || step <= 0) return value;
  return Math.round(value / step) * step;
}

export function createSeededRandom(seed) {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
