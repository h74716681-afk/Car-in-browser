import test from "node:test";
import assert from "node:assert/strict";
import { getSteeringState, applyBrakeAndGrip } from "../src/vehicleDynamics.js";

test("left and right steering produce opposite, correctly signed yaw", () => {
  const left = getSteeringState(-1, 18);
  const right = getSteeringState(1, 18);
  assert.ok(left.yawRate < 0, "left input must turn toward negative X");
  assert.ok(right.yawRate > 0, "right input must turn toward positive X");
  assert.ok(Math.abs(left.yawRate + right.yawRate) < 1e-9);
});

test("steering remains responsive at speed without becoming twitchy", () => {
  const slow = getSteeringState(1, 5);
  const fast = getSteeringState(1, 35);
  assert.ok(slow.wheelAngle > fast.wheelAngle);
  assert.ok(fast.yawRate > 0);
  assert.ok(fast.yawRate < 1.5);
});

test("service brake slows progressively instead of instantly stopping", () => {
  const result = applyBrakeAndGrip(20, 0, true, false, 0.1);
  assert.ok(result.forwardSpeed < 20);
  assert.ok(result.forwardSpeed > 18);
});

test("handbrake preserves forward momentum and permits more lateral slip", () => {
  const handbrake = applyBrakeAndGrip(20, 5, false, true, 0.1);
  const normal = applyBrakeAndGrip(20, 5, false, false, 0.1);
  assert.ok(handbrake.forwardSpeed > 19);
  assert.ok(handbrake.lateralSpeed > normal.lateralSpeed * 2);
});

\ntest("steering input stays correctly signed at forward speed", () => {
  assert.ok(getSteeringState(-1, 24).yawRate < 0);
  assert.ok(getSteeringState(1, 24).yawRate > 0);
});

test("handbrake keeps substantially more lateral momentum for a drift", () => {
  const drift = applyBrakeAndGrip(25, 8, false, true, 0.1);
  const grip = applyBrakeAndGrip(25, 8, false, false, 0.1);
  assert.ok(drift.lateralSpeed > 7.5);
  assert.ok(grip.lateralSpeed < drift.lateralSpeed);
});
