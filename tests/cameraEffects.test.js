import test from "node:test";
import assert from "node:assert/strict";
import { getCameraShake } from "../src/cameraEffects.js";

test("camera shake remains bounded and disappears at rest", () => {
  assert.deepEqual(getCameraShake(0, false, 10), { x: 0, y: 0, z: 0 });
  const shake = getCameraShake(100, true, 3);
  assert.ok(Math.abs(shake.x) <= 0.03);
  assert.ok(Math.abs(shake.y) <= 0.24);
  assert.ok(Math.abs(shake.z) <= 0.24);
});
