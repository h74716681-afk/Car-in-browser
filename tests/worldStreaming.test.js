import test from "node:test";
import assert from "node:assert/strict";
import { getChunkKey, getChunkBounds, isChunkWithinRenderDistance, getChunkLodTier } from "../src/worldStreaming.js";
import { getDriftYawTorque } from "../src/vehicleTuning.js";

test("chunk keys are stable for positive and negative world coordinates", () => {
  assert.equal(getChunkKey(12, 22, 240), "0:0");
  assert.equal(getChunkKey(241, 0, 240), "1:0");
  assert.equal(getChunkKey(-1, -241, 240), "-1:-2");
});

test("chunk bounds use a fixed square world-space size", () => {
  assert.deepEqual(getChunkBounds(1, -2, 240), { minX: 240, maxX: 480, minZ: -480, maxZ: -240, centerX: 360, centerZ: -360 });
});

test("render distance includes chunk radius and rejects chunks outside range", () => {
  assert.equal(isChunkWithinRenderDistance({ x: 0, z: 0 }, { x: 200, z: 0 }, 240, 220), true);
  assert.equal(isChunkWithinRenderDistance({ x: 0, z: 0 }, { x: 500, z: 0 }, 240, 220), false);
});

test("LOD tiers progressively simplify farther chunks", () => {
  assert.equal(getChunkLodTier(20, 1000), 0);
  assert.equal(getChunkLodTier(300, 1000), 1);
  assert.equal(getChunkLodTier(800, 1000), 2);
  assert.equal(getChunkLodTier(1400, 1000), 3);
});

test("drift yaw torque activates only for steering handbrake slides at speed", () => {
  assert.equal(getDriftYawTorque(1, 0, true, 4), 0);
  assert.equal(getDriftYawTorque(0, 18, true, 4), 0);
  assert.equal(getDriftYawTorque(1, 18, false, 4), 0);
  assert.ok(getDriftYawTorque(1, 18, true, 4) > 0);
  assert.ok(getDriftYawTorque(-1, 18, true, 4) < 0);
  assert.ok(getDriftYawTorque(1, 60, true, 4) <= 3200);
});
