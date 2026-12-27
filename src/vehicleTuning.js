const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function getDriveForce(throttle, speed) {
  const normalizedSpeed = Math.abs(speed);
  const fade = normalizedSpeed <= 38 ? 1 : clamp(1 - (normalizedSpeed - 38) / 50, 0.28, 1);
  return clamp(throttle, -1, 1) * 42000 * fade;
}

export function getSteeringLimit(speed) {
  return 0.82 / (1 + Math.abs(speed) * 0.006);
}

export function getDriftGrip(isRear, handbrake, baseGrip) {
  return isRear && handbrake ? baseGrip * 0.32 : baseGrip;
}

export function getHandbrakeBrakeForce(speed) {
  return Math.min(400, Math.abs(speed) * 180);
}
