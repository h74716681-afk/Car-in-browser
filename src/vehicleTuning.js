const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function getDriveForce(throttle, speed) {
  const normalizedSpeed = Math.abs(speed);
  const fade = normalizedSpeed <= 38 ? 1 : clamp(1 - (normalizedSpeed - 38) / 34, 0, 1);
  return clamp(throttle, -1, 1) * 36000 * fade;
}

export function getSteeringLimit(speed) {
  return 0.74 / (1 + Math.abs(speed) * 0.009);
}

export function getDriftGrip(isRear, handbrake, baseGrip) {
  return isRear && handbrake ? baseGrip * 0.045 : baseGrip;
}
