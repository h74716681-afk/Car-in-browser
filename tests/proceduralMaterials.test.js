import test from "node:test";
import assert from "node:assert/strict";
import { createProceduralSurfaceMaps } from "../src/proceduralMaterials.js";

test("procedural normal and roughness maps are deterministic and correctly sized", () => {
  const a = createProceduralSurfaceMaps(16, 1234);
  const b = createProceduralSurfaceMaps(16, 1234);
  assert.equal(a.normal.length, 16 * 16 * 4);
  assert.equal(a.roughness.length, 16 * 16 * 4);
  assert.deepEqual(a.normal, b.normal);
  assert.deepEqual(a.roughness, b.roughness);
  assert.ok(a.normal.every(v => v >= 0 && v <= 255));
  assert.ok(a.roughness.every(v => v >= 0 && v <= 255));
});
