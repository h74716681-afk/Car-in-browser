# Arcade Four-Wheel Physics Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Port ArcadeCarPhysics mechanics into the game as a single-source-of-truth four-wheel rigid-body vehicle.

**Architecture:** Keep the Rapier chassis and world collision bodies. Add a focused controller for four suspension contacts and spring, tyre, anti-roll, downforce, and airborne forces. Replace manual velocity/yaw logic while preserving visuals and controls.

**Tech Stack:** TypeScript, Three.js 0.170, Rapier 0.14, Node test runner.

**Spec:** docs/superpowers/specs/2026-12-27-arcade-four-wheel-physics-design.md

## Global Constraints
- No new runtime dependency.
- Keep the 1/240-second physics substep.
- Preserve map, car model, collisions, camera, HUD, keyboard and touch controls.
- Rapier rigid-body motion replaces manual yaw/position integration.
- Preserve upstream MIT attribution.

## Review Focus
- Raycasts exclude the car's own chassis collider.
- Airborne frames receive no grounded suspension or anti-roll forces.
- Service brake slows wheels without acting like the handbrake.
- Handbrake reduces rear lateral grip without disabling front steering.
- Reverse and near-zero-speed steering remain finite and correctly signed.

### Task 1: Pure vehicle-force math
**Files:** create `src/arcadeVehicleMath.js`, `src/arcadeVehicleMath.d.ts`, `test/arcadeVehicleMath.test.js`.
**Interfaces:** `getAckermannAngles(steerAngle,wheelBase,trackWidth)`, `calculateSuspensionForce(compression,compressionVelocity,springRate,damperRate,maxForce)`, `clampFrictionCircle(longitudinalForce,lateralForce,maxGrip)`, `getWheelGrip(isRear,handbrake,baseGrip)`, `calculateAntiRollForce(leftCompression,rightCompression,stiffness)`, `getAirStabilization(groundedWheelCount,angularVelocity,strength)`.
- [ ] Write failing tests for each helper.
- [ ] Run `npm test` and confirm missing-export failures.
- [ ] Implement only tested math.
- [ ] Run full tests and confirm pass.

### Task 2: Rapier controller
**Files:** create `src/arcadeVehicle.ts`.
- [ ] Inspect installed Rapier 0.14 declarations for exact raycast and force-at-point signatures.
- [ ] Test wheel layout, force directions, self-collider exclusion, and no-contact behavior.
- [ ] Add four suspension rays and spring/damper forces.
- [ ] Add steering-frame tyre forces with friction-circle cap.
- [ ] Add Ackermann, service brake, rear handbrake grip, anti-roll, downforce, and airborne damping.
- [ ] Run complete tests and build.

### Task 3: Replace legacy controller
**Files:** modify `src/main.ts`.
- [ ] Preserve key/touch input and map it to one input snapshot.
- [ ] Remove manual velocity/yaw integration and direct rigid-body velocity overwrites.
- [ ] Update controller inside existing fixed-step accumulator.
- [ ] Use Rapier chassis transform for car visuals.
- [ ] Update wheel meshes from suspension, spin, and steering state.
- [ ] Reset chassis and wheel state together.
- [ ] Preserve camera, speedometer, brake lamps, reset, and collisions.
- [ ] Run full tests and `npm run build`.

### Task 4: Attribution
**Files:** create `THIRD_PARTY_NOTICES.md`, modify `README.md`.
- [ ] Include ArcadeCarPhysics copyright and complete MIT notice.
- [ ] Explain this is a JS/Rapier mechanics port, not Unity code import.
- [ ] Record CI results and manual browser checks still required.
