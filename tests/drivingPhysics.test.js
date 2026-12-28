import test from "node:test";
import assert from "node:assert/strict";
import { createVehicleState, stepVehicle } from "../src/physics.js";
import { getTrackLength, sampleTrack } from "../src/track.js";

test("circuit is a closed course approximately 2 km long", () => {
  assert.ok(Math.abs(getTrackLength() - 2000) < 1);
  const start = sampleTrack(0);
  const finish = sampleTrack(getTrackLength());
  assert.ok(Math.hypot(start.x - finish.x, start.z - finish.z) < 0.1);
});

test("vehicle speed is capped at 265 km/h without boost", () => {
  const state = createVehicleState();
  state.speed = 120;
  stepVehicle(state, { throttle: true }, 1 / 120);
  assert.ok(state.speed <= 265 / 3.6);
});

test("boost is capped at approximately 320 km/h", () => {
  const state = createVehicleState();
  state.speed = 100;
  state.boost = 100;
  stepVehicle(state, { throttle: true, boost: true }, 1 / 120);
  assert.ok(state.speed <= 320 / 3.6);
  assert.ok(state.boost < 100);
});

test("dirt produces more speed loss than clean asphalt", () => {
  const clean = createVehicleState();
  const dirt = createVehicleState();
  clean.speed = dirt.speed = 30;
  dirt.lateral = 15;
  stepVehicle(clean, {}, 1 / 60);
  stepVehicle(dirt, {}, 1 / 60);
  assert.ok(dirt.speed < clean.speed);
});

test("drifting charges the boost meter", () => {
  const state = createVehicleState();
  state.speed = 28;
  state.lateralVelocity = 5;
  state.heading = 0.3;
  for (let i = 0; i < 90; i++) stepVehicle(state, { drift: true, steer: 1 }, 1 / 120);
  assert.ok(state.boost > 0);
});
