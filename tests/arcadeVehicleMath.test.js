import test from "node:test";
import assert from "node:assert/strict";
import {
  getAckermannAngles,
  calculateSuspensionForce,
  clampFrictionCircle,
  getWheelGrip,
  calculateAntiRollForce,
  getAirStabilization
} from "../src/arcadeVehicleMath.js";

test("Ackermann geometry gives a larger steering angle to the inner wheel", () => {
  const left = getAckermannAngles(0.4, 2.7, 1.6);
  assert.ok(left.inner > left.outer);
  const right = getAckermannAngles(-0.4, 2.7, 1.6);
  assert.ok(right.inner < right.outer);
});

test("suspension spring force pushes up and damper opposes compression velocity", () => {
  assert.equal(calculateSuspensionForce(0.2, 0, 30000, 4000, 12000), 6000);
  assert.equal(calculateSuspensionForce(0.2, 1, 30000, 4000, 12000), 2000);
  assert.equal(calculateSuspensionForce(0.2, -1, 30000, 4000, 12000), 10000);
  assert.equal(calculateSuspensionForce(1, -10, 30000, 4000, 12000), 12000);
});

test("friction circle clamps combined tyre force magnitude", () => {
  const force = clampFrictionCircle(800, 800, 1000);
  assert.ok(Math.hypot(force.longitudinal, force.lateral) <= 1000.000001);
  assert.ok(force.longitudinal > 0 && force.lateral > 0);
});

test("handbrake lowers rear tyre grip but leaves front grip unchanged", () => {
  assert.equal(getWheelGrip(false, true, 1), 1);
  assert.equal(getWheelGrip(true, false, 1), 1);
  assert.equal(getWheelGrip(true, true, 1), 0.12);
});

test("anti-roll forces are equal and opposite for axle sides", () => {
  const force = calculateAntiRollForce(0.3, 0.1, 9000);
  assert.equal(force.left, -force.right);
  assert.ok(force.left < 0);
});

test("air stabilization is disabled while grounded and bounded while airborne", () => {
  assert.deepEqual(getAirStabilization(2, { x: 1, y: 2, z: 3 }, 2), { x: 0, y: 0, z: 0 });
  const torque = getAirStabilization(0, { x: 1, y: -2, z: 3 }, 2);
  assert.deepEqual(torque, { x: -2, y: 4, z: -6 });
});
