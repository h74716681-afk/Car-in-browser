import test from "node:test";
import assert from "node:assert/strict";
import { CAR_CATALOG, MISSIONS, createCareerState, tickCareer, acceptMission, claimMission, buyCar, sellCar, selectCar } from "../src/career.js";

test("career contains 100 progressive missions with increasing rewards", () => {
  assert.equal(MISSIONS.length, 100);
  assert.ok(MISSIONS[99].reward > MISSIONS[0].reward);
  assert.ok(MISSIONS.every(m => m.target > 0 && m.reward > 0));
});

test("distance, speed, drift and time missions track the right metric", () => {
  const state = createCareerState();
  tickCareer(state, { dt: 1, distanceMeters: 100, speedKmh: 30, drifting: false });
  assert.equal(state.missionProgress, 0, "missions must not start before a giver accepts them");
  assert.equal(acceptMission(state, 0), true);
  tickCareer(state, { dt: 1, distanceMeters: 100, speedKmh: 30, drifting: false });
  assert.equal(state.missionProgress, 100);
  claimMission(state);
  state.missionIndex = 1; state.missionProgress = 0; state.missionAccepted = true;
  tickCareer(state, { dt: .016, distanceMeters: 0, speedKmh: 90, drifting: false });
  assert.equal(state.missionComplete, true);
  state.missionIndex = 2; state.missionProgress = 0; state.missionComplete = false; state.missionAccepted = true;
  tickCareer(state, { dt: 1, distanceMeters: 0, speedKmh: 30, drifting: true });
  assert.equal(state.missionProgress, 0.1);
});

test("mission reward can only be claimed once", () => {
  const state = createCareerState();
  state.missionComplete = true; state.missionAccepted = true;
  const money = state.money;
  assert.equal(claimMission(state), true);
  assert.equal(state.money, money + MISSIONS[0].reward);
  assert.equal(claimMission(state), false);
});

test("cars can be bought, selected and sold with safe money accounting", () => {
  const state = createCareerState();
  assert.equal(buyCar(state, "volt-gt"), false);
  state.money = 100000;
  assert.equal(buyCar(state, "volt-gt"), true);
  assert.equal(state.selectedCarId, "volt-gt");
  assert.equal(selectCar(state, "night-runner"), false);
  assert.equal(sellCar(state, "volt-gt"), Math.floor(92000 * .65));
  assert.equal(state.selectedCarId, CAR_CATALOG[0].id);
  assert.equal(state.money, 100000 - 92000 + Math.floor(92000 * .65));
});

test("starter car cannot be sold and save data is sanitized", () => {
  const state = createCareerState({ money: -1, ownedCars: ["not-a-car"], selectedCarId: "hacked" });
  assert.equal(state.money, 0);
  assert.deepEqual(state.ownedCars, ["redline-r"]);
  assert.equal(sellCar(state, "redline-r"), 0);
});

test("career can save the fully completed 100th mission", () => {
  const state = createCareerState({ missionIndex: 100, money: 500 });
  assert.equal(state.missionIndex, 100);
});

test("missions must be accepted from the matching mission giver", () => {
  const state = createCareerState();
  assert.equal(acceptMission(state, 1), false);
  assert.equal(acceptMission(state, 0), true);
  assert.equal(acceptMission(state, 0), false);
  assert.equal(state.missionAccepted, true);
  state.missionComplete = true;
  assert.equal(claimMission(state), true);
  assert.equal(state.missionAccepted, false);
  assert.equal(acceptMission(state, 0), true, "same contact offers the next job in its 20-mission chapter");
  state.missionAccepted = false; state.missionIndex = 20;
  assert.equal(acceptMission(state, 0), false);
  assert.equal(acceptMission(state, 1), true);
});

test("old career saves do not silently count a mission as accepted", () => {
  const state = createCareerState({ missionProgress: 900, missionComplete: true, missionIndex: 0 });
  assert.equal(state.missionAccepted, false);
  assert.equal(state.missionComplete, false);
  assert.equal(state.missionProgress, 0);
});
