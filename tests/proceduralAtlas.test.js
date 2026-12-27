import test from "node:test";
import assert from "node:assert/strict";
import { createProceduralAtlas } from "../src/proceduralMaterials.js";

test("procedural texture atlas is deterministic and has the requested tile grid", () => {
  const a = createProceduralAtlas(64, 4, 99);
  const b = createProceduralAtlas(64, 4, 99);
  assert.equal(a.pixels.length, 64 * 64 * 4);
  assert.equal(a.tiles, 4);
  assert.deepEqual(a.pixels, b.pixels);
});
