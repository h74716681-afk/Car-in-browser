const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function getLodTier(distance, quality = "medium") {
  const d = Math.max(0, distance);
  const scale = quality === "low" ? 0.25 : quality === "medium" ? 1 : quality === "high" ? 1.35 : quality === "ultra" ? 1.65 : quality === "extreme" ? 2 : 1;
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

export function isOccludedByAabb(origin, target, occluders) {
  const dx = target.x - origin.x;
  const dy = target.y - origin.y;
  const dz = target.z - origin.z;
  for (const box of occluders) {
    const min = [box.x - box.width / 2, box.y, box.z - box.depth / 2];
    const max = [box.x + box.width / 2, box.y + box.height, box.z + box.depth / 2];
    const start = [origin.x, origin.y, origin.z];
    const direction = [dx, dy, dz];
    let near = 0;
    let far = 1;
    let intersects = true;
    for (let axis = 0; axis < 3; axis++) {
      if (Math.abs(direction[axis]) < 1e-8) {
        if (start[axis] < min[axis] || start[axis] > max[axis]) {
          intersects = false;
          break;
        }
        continue;
      }
      let a = (min[axis] - start[axis]) / direction[axis];
      let b = (max[axis] - start[axis]) / direction[axis];
      if (a > b) [a, b] = [b, a];
      near = Math.max(near, a);
      far = Math.min(far, b);
      if (near > far) {
        intersects = false;
        break;
      }
    }
    if (intersects && near > 0.015 && near < 0.985 && far > 0) return true;
  }
  return false;
}
