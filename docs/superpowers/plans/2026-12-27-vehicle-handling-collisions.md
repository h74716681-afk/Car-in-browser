# Vehicle Handling and Collision Repair Plan

> **For agentic workers:** Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax.

**Goal:** Make CHROME MOTORVERSE steering predictable, allow controlled handbrake slides, and prevent the car from passing through buildings.

**Architecture:** Extract pure handling math into a small JavaScript module tested with Node's built-in test runner. Keep Rapier as the authoritative rigid-body collision solver, lower the car collider to the visual wheel/road contact plane, and run multiple fixed physics substeps per rendered frame.

**Tech Stack:** Three.js, Rapier 3D, TypeScript, JavaScript ES modules, Node test runner.

**Spec:** User reports poor left/right handling, car stops instead of sliding, and car passes through buildings. Keep existing car, cameras, touch controls, and reset behavior.

## Global Constraints
- Preserve the current Three.js + Rapier + Vite stack.
- Preserve keyboard and touch controls; Space remains service brake and Shift becomes handbrake.
- Keep reset available through R and the on-screen reset button.
- No paid assets or services.

## Review Focus
- Steering sign at low and high speed; left must yaw left, right must yaw right.
- Releasing steering must return front wheels to center.
- Handbrake must preserve forward momentum while allowing lateral slip.
- Service brake must slow the car without behaving like an instant stop.
- High-speed contact with a building must not tunnel through it.

---

### Task 1: Testable vehicle handling

**Files:**
- Create: `src/vehicleDynamics.js`
- Create: `tests/vehicleDynamics.test.js`
- Modify: `package.json`
- Modify: `src/main.ts`

**Interfaces:**
- `getSteeringState(steerInput, forwardSpeed)` returns `{ wheelAngle, yawRate }`.
- `applyBrakeAndGrip(forwardSpeed, lateralSpeed, serviceBrake, handbrake, dt)` returns `{ forwardSpeed, lateralSpeed }`.

- [ ] Write tests for correct left/right steering signs, speed-sensitive steering, service-brake deceleration, and handbrake lateral slip with forward momentum retained.
- [ ] Run `npm test`; confirm the tests fail because the module is missing.
- [ ] Implement the pure functions and wire them into the existing driving loop.
- [ ] Add Shift handbrake keyboard input while keeping Space as service brake.
- [ ] Run `npm test` and `npm run build`.
- [ ] Commit as `fix car steering and handbrake response`.

### Task 2: Ground contact and robust obstacle collisions

**Files:**
- Create: `tests/vehicleCollision.test.js`
- Modify: `src/main.ts`

**Interfaces:**
- Vehicle rigid-body origin and chassis collider must share a ground-contact-consistent vertical placement.
- Physics uses four 1/240-second substeps per rendered frame.

- [ ] Write a Rapier integration test: a fast-moving CCD-enabled car collider must not pass through a fixed wall.
- [ ] Run the test and confirm it exposes the missing collision regression setup.
- [ ] Place the car body and wheel pivots at consistent heights; spawn/reset at the same grounded position.
- [ ] Use four fixed Rapier substeps per render frame and reconcile velocity from Rapier after contacts.
- [ ] Run `npm test` and `npm run build`.
- [ ] Commit as `fix grounded vehicle collisions`.

## Review checklist
- Re-read the full diff for stale variable references and control conflicts.
- Verify deployment workflow build and Pages deployment separately.
- Report that real-device handling still needs user confirmation; a successful build is not proof of in-browser feel.
