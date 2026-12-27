import test from "node:test";
import assert from "node:assert/strict";
import { isRoadCorridor } from "../src/worldPlacement.js";

test("all horizontal and vertical road lanes are protected from props", () => {
  for (const lane of [0, 110, -110]) {
    assert.equal(isRoadCorridor(lane, 260), true);
    assert.equal(isRoadCorridor(260, lane), true);
  }
});

test("safe roadside locations remain available for buildings and trees", () => {
  assert.equal(isRoadCorridor(240, 260, 18), false);
  assert.equal(isRoadCorridor(135, 240, 18), false);
});
