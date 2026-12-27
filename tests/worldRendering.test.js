import test from "node:test";
import assert from "node:assert/strict";
import { getLodTier, quantizeAttributeValue, isOccludedByAabb } from "../src/worldRendering.js";

test("LOD tier moves from near detail to impostor with distance", () => {
  assert.equal(getLodTier(0, "high"), 0);
  assert.equal(getLodTier(100, "high"), 1);
  assert.equal(getLodTier(300, "high"), 2);
  assert.equal(getLodTier(20, "low"), 1);
});

test("mesh quantization is bounded and preserves exact values when disabled", () => {
  assert.equal(quantizeAttributeValue(1.234, 0), 1.234);
  assert.ok(Math.abs(quantizeAttributeValue(1.234, 0.01) - 1.234) <= 0.0051);
});

test("occlusion culling detects a building between camera and tree but not off-axis buildings", () => {
  const blocker = [{ x: 0, y: 5, z: 5, width: 8, height: 10, depth: 2 }];
  assert.equal(isOccludedByAabb({ x: 0, y: 5, z: 0 }, { x: 0, y: 5, z: 10 }, blocker), true);
  assert.equal(isOccludedByAabb({ x: 0, y: 5, z: 0 }, { x: 20, y: 5, z: 10 }, blocker), false);
  assert.equal(isOccludedByAabb({ x: 0, y: 5, z: 0 }, { x: 0, y: 5, z: 3 }, blocker), false);
});
