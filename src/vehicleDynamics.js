const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

/**
 * steerInput: -1 = left, 0 = straight, 1 = right.
 * Positive yaw rotates the game's +Z forward vector toward +X (right).
 */
export function getSteeringState(steerInput, forwardSpeed, currentWheelAngle = null) {
  const speedRatio = clamp(Math.abs(forwardSpeed) / 38, 0, 1);
  const maxWheelAngle = 0.55 - 0.34 * speedRatio;
  const wheelAngle = clamp(steerInput, -1, 1) * maxWheelAngle;
  const appliedAngle = currentWheelAngle === null ? wheelAngle : currentWheelAngle;
  const yawRate = clamp(
    forwardSpeed * Math.tan(appliedAngle) / 2.75 * 0.42,
    -1.2,
    1.2
  );
  return { wheelAngle, yawRate };
}

/**
 * Applies service braking and lateral tyre grip in vehicle-local coordinates.
 * Handbrake reduces rear grip but deliberately does not apply full service braking.
 */
export function applyBrakeAndGrip(forwardSpeed, lateralSpeed, serviceBrake, handbrake, dt) {
  const step = clamp(dt, 0, 0.05);
  let nextForward = forwardSpeed;
  if (serviceBrake) {
    const brakeDelta = 16 * step;
    nextForward = Math.sign(forwardSpeed) * Math.max(0, Math.abs(forwardSpeed) - brakeDelta);
  } else if (handbrake) {
    const handbrakeDrag = 1.8 * step;
    nextForward = Math.sign(forwardSpeed) * Math.max(0, Math.abs(forwardSpeed) - handbrakeDrag);
  }

  const lateralGrip = handbrake ? 1.15 : 7.8;
  const nextLateral = lateralSpeed * Math.max(0, 1 - lateralGrip * step);
  return { forwardSpeed: nextForward, lateralSpeed: nextLateral };
}
