import test from "node:test";
import assert from "node:assert/strict";
import { createProceduralSurfaceMaps, createProceduralAtlas } from "../src/proceduralMaterials.js";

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

function meanHorizontalDifference(pixels, size, channel) {
  let total = 0;
  let count = 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size - 1; x++) {
      const a = pixels[(y * size + x) * 4 + channel];
      const b = pixels[(y * size + x + 1) * 4 + channel];
      total += Math.abs(a - b);
      count++;
    }
  }
  return total / count;
}

test("surface normal and roughness maps use smooth natural variation instead of pixel noise", () => {
  const maps = createProceduralSurfaceMaps(64, 77);
  assert.ok(meanHorizontalDifference(maps.normal, 64, 0) < 16);
  assert.ok(meanHorizontalDifference(maps.roughness, 64, 0) < 8);
});

test("building atlas avoids harsh per-pixel grain", () => {
  const atlas = createProceduralAtlas(128, 4, 77);
  assert.ok(meanHorizontalDifference(atlas.pixels, 128, 0) < 9);
});

test("surface roughness map encodes dry, wet and puddle materials", () => {
  const maps = createProceduralSurfaceMaps(64, 2026);
  const values = new Set();
  for (let i = 0; i < maps.roughness.length; i += 4) values.add(maps.roughness[i]);
  assert.ok(values.has(204), "dry asphalt should use roughness 0.8");
  assert.ok(values.has(51), "wet asphalt should use roughness 0.2");
  assert.ok(values.has(0), "puddles should use roughness 0");
  assert.equal(maps.ao.length, 64 * 64 * 4);
  assert.ok(maps.ao.every(value => value >= 0 && value <= 255));
});
