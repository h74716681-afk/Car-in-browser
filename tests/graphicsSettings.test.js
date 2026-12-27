import test from "node:test";
import assert from "node:assert/strict";
import { getGraphicsPreset, GRAPHICS_PRESETS } from "../src/graphicsSettings.js";

test("graphics presets range from battery-friendly low to high-detail extreme with a device-safe render scale", () => {
  assert.deepEqual(GRAPHICS_PRESETS, ["low", "medium", "high", "ultra", "extreme"]);
  const presets = GRAPHICS_PRESETS.map(getGraphicsPreset);
  assert.ok(presets.every(p => p.pixelRatio > 0 && p.shadowMapSize >= 256));
  for (let i = 1; i < presets.length; i++) {
    assert.ok(presets[i].pixelRatio >= presets[i - 1].pixelRatio);
    assert.ok(presets[i].shadowMapSize >= presets[i - 1].shadowMapSize);
    assert.ok(presets[i].bloom >= presets[i - 1].bloom);
    assert.ok(presets[i].volumetricFog >= presets[i - 1].volumetricFog);
  }
  assert.equal(getGraphicsPreset("extreme").pixelRatio, 1.6);
  assert.equal(getGraphicsPreset("low").ambientOcclusion, false);
  assert.equal(getGraphicsPreset("low").motionBlur, false);
  assert.equal(getGraphicsPreset("high").motionBlur, true);
});
