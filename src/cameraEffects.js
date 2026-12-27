export function getCameraShake(speedKmh, drifting, timeSeconds) {
  const speed = Math.max(0, Math.min(220, speedKmh));
  const intensity = Math.min(0.006, speed / 220 * 0.0025 + (drifting ? 0.0035 : 0));
  if (intensity < 0.0001) return { x: 0, y: 0, z: 0 };
  return {
    x: Math.sin(timeSeconds * 17) * intensity,
    y: Math.cos(timeSeconds * 19) * intensity * 0.45,
    z: Math.sin(timeSeconds * 13) * intensity * 0.2
  };
}
