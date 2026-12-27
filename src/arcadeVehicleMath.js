const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function getAckermannAngles(steerAngle, wheelBase, trackWidth) {
  const angle = clamp(steerAngle, -0.75, 0.75);
  if (Math.abs(angle) < 1e-6 || wheelBase <= 0 || trackWidth <= 0) {
    return { inner: angle, outer: angle };
  }
  const radius = wheelBase / Math.tan(Math.abs(angle));
  const inner = Math.atan(wheelBase / Math.max(0.1, radius - trackWidth / 2));
  const outer = Math.atan(wheelBase / (radius + trackWidth / 2));
  const sign = Math.sign(angle);
  return { inner: sign * inner, outer: sign * outer };
}

export function calculateSuspensionForce(compression, compressionVelocity, springRate, damperRate, maxForce) {
  const raw = compression * springRate - compressionVelocity * damperRate;
  return clamp(raw, 0, Math.max(0, maxForce));
}

export function clampFrictionCircle(longitudinalForce, lateralForce, maxGrip) {
  const limit = Math.max(0, maxGrip);
  const magnitude = Math.hypot(longitudinalForce, lateralForce);
  if (magnitude <= limit || magnitude === 0) {
    return { longitudinal: longitudinalForce, lateral: lateralForce };
  }
  const scale = limit / magnitude;
  return { longitudinal: longitudinalForce * scale, lateral: lateralForce * scale };
}

export function getWheelGrip(isRear, handbrake, baseGrip) {
  return isRear && handbrake ? baseGrip * 0.32 : baseGrip;
}

export function calculateAntiRollForce(leftCompression, rightCompression, stiffness) {
  const force = (leftCompression - rightCompression) * stiffness;
  return { left: -force, right: force };
}

export function getAirStabilization(groundedWheelCount, angularVelocity, strength) {
  if (groundedWheelCount > 0) return { x: 0, y: 0, z: 0 };
  const limit = Math.max(0, strength);
  return {
    x: clamp(-angularVelocity.x * limit, -12, 12),
    y: clamp(-angularVelocity.y * limit, -12, 12),
    z: clamp(-angularVelocity.z * limit, -12, 12)
  };
}
