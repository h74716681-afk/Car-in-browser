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

export function getDriftYawTorque(steering, speed, handbrake, groundedWheels) {
  if (!handbrake || groundedWheels < 2 || Math.abs(steering) < 0.05 || Math.abs(speed) < 4) return 0;
  const speedFactor = clamp((Math.abs(speed) - 4) / 16, 0, 1);
  const magnitude = Math.min(2600, 700 + speedFactor * 1900);
  return clamp(steering, -1, 1) * magnitude;
}
