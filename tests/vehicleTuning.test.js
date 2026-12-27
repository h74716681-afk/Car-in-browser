import test from "node:test";
import assert from "node:assert/strict";
import { getDriveForce, getSteeringLimit, getDriftGrip } from "../src/vehicleTuning.js";

test("full throttle produces strong launch force in either direction", () => {
  assert.ok(getDriveForce(1, 0) >= 30000);
  assert.equal(getDriveForce(-1, 0), -getDriveForce(1, 0));
  assert.equal(getDriveForce(0, 0), 0);
});

test("engine force remains useful at high road speed and fades smoothly", () => {
  const launch = getDriveForce(1, 0);
  const cruise = getDriveForce(1, 45);
  const top = getDriveForce(1, 65);
  assert.ok(cruise > 0 && cruise < launch);
  assert.ok(top >= 0 && top < cruise);
});

test("steering authority decreases with speed without changing sign", () => {
  assert.ok(getSteeringLimit(0) > getSteeringLimit(35));
  assert.ok(getSteeringLimit(35) > 0);
  assert.equal(getSteeringLimit(-35), getSteeringLimit(35));
});

test("handbrake sharply reduces rear grip but leaves front grip unchanged", () => {
  const rear = getDriftGrip(true, true, 1.45);
  const front = getDriftGrip(false, true, 1.45);
  assert.ok(rear <= 1.45 * 0.08);
  assert.equal(front, 1.45);
  assert.equal(getDriftGrip(true, false, 1.45), 1.45);
});
