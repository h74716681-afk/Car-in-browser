export function getCameraShake(speedKmh, drifting, timeSeconds) {
  const speed = Math.max(0, Math.min(220, speedKmh));
  const intensity = Math.min(0.24, speed / 220 * 0.12 + (drifting ? 0.12 : 0));
  if (intensity === 0) return { x: 0, y: 0, z: 0 };
  return {
    x: Math.sin(timeSeconds * 31) * intensity,
    y: Math.cos(timeSeconds * 37) * intensity * 0.7,
    z: Math.sin(timeSeconds * 23) * intensity * 0.35
  };
}
