# CHROME MOTORVERSE Performance, Driving & Graphics Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Improve acceleration and drifting, then implement the full saved graphics, optimization, procedural-world, and audio wishlist with mobile-safe quality levels.

**Architecture:** Keep Three.js and Rapier. Separate testable vehicle tuning and render-quality decisions from scene construction; use instancing, distance tiers, impostors, procedural textures, lightweight shader effects, and device-aware post-processing.

**Tech Stack:** TypeScript, Three.js 0.170, Rapier 0.14, Vite, Node's built-in test runner.

**Spec:** `docs/superpowers/specs/2026-12-27-motorverse-performance-graphics-design.md`

## Global Constraints
- Preserve existing map layout, red car, HUD, keyboard/touch controls, chase/hood cameras and reset.
- No paid APIs or paid assets; avoid new dependencies unless necessary.
- Default mobile/tablet quality must prioritize stable frame time.
- Keep Rapier fixed-step physics.
- Every behavior change gets a test before production code.

## Review Focus
- Very low speed and full throttle: acceleration must be immediate and predictable.
- High speed: steering must reduce smoothly and speed must not become unstable.
- Handbrake while turning left and right: rear grip reduction must produce controllable yaw, not a spin.
- Mobile quality tier: expensive bloom/reflection/fog work must be reduced or disabled.
- Tab background/resume and audio not yet unlocked: no runaway simulation or autoplay errors.

---

### Task 1: Vehicle tuning model

**Files:**
- Create: `src/vehicleTuning.js`
- Create: `src/vehicleTuning.d.ts`
- Create: `tests/vehicleTuning.test.js`
- Modify: `src/arcadeVehicle.ts`
- Modify: `src/main.ts`

**Interfaces:**
- Produces `getDriveForce(throttle: number, speed: number): number`, `getSteeringLimit(speed: number): number`, and `getDriftGrip(isRear: boolean, handbrake: boolean, baseGrip: number): number`.

- [ ] Write tests for full-throttle launch force, smooth high-speed power fade, speed-sensitive steering, rear-only handbrake grip, and symmetric steering signs.
- [ ] Run `npm test` and confirm the new tests fail for missing helpers.
- [ ] Implement the tuning helpers; start from a higher launch force, delay aggressive power fade until highway speeds, reduce rigid-body angular damping, and make handbrake rear grip substantially lower while preserving front grip.
- [ ] Use the helpers in `ArcadeVehicleController`; ensure steering yaw response is not suppressed by global angular damping.
- [ ] Run `npm test && npm run build`; inspect output.

### Task 2: Instanced procedural world and culling

**Files:**
- Create: `src/worldRendering.js`
- Create: `src/worldRendering.d.ts`
- Create: `tests/worldRendering.test.js`
- Modify: `src/main.ts`

**Interfaces:**
- Produces `getLodTier(distance: number, quality: string): number` and deterministic world-seed helpers.

- [ ] Test LOD thresholds and deterministic seeded placement.
- [ ] Verify tests fail before implementation.
- [ ] Replace per-object repeated building/tree meshes with shared InstancedMesh batches while keeping Rapier collision placement aligned.
- [ ] Add distance-based LOD and billboard impostors for far trees/buildings, frustum/distance culling, and reusable pooled transient effects.
- [ ] Quantize generated geometry positions/normals only within a tested error tolerance; preserve texture UVs.
- [ ] Run all tests and build.

### Task 3: Procedural textures and material response

**Files:**
- Create: `src/proceduralMaterials.ts`
- Create: `tests/proceduralMaterials.test.js`
- Modify: `src/main.ts`

- [ ] Test deterministic texture seed output and valid dimensions/ranges.
- [ ] Implement reusable procedural texture atlas/sprite sheet, normal maps and roughness maps.
- [ ] Apply practical AO/contact-shadow treatment, Fresnel rim response and selective subsurface-style thickness to suitable materials.
- [ ] Keep texture memory bounded and share textures/materials across instances.
- [ ] Run tests and build.

### Task 4: Water, reflections, shadows and atmosphere

**Files:**
- Create: `src/waterEffects.ts`
- Create: `tests/waterEffects.test.js`
- Modify: `src/main.ts`

- [ ] Test reflection update-rate/quality selection and caustics parameter bounds.
- [ ] Add a contained water area, planar reflection at reduced resolution, animated caustics and Fresnel response.
- [ ] Add mobile-safe layered volumetric-style fog, retain soft directional shadows and ACES Filmic mapping.
- [ ] Ensure reflection camera does not render the water surface recursively.
- [ ] Run tests and build.

### Task 5: Bloom, audio synthesis and camera feedback

**Files:**
- Create: `src/audioEngine.ts`
- Create: `src/cameraEffects.ts`
- Create: `tests/cameraEffects.test.js`
- Modify: `src/main.ts`
- Modify: `src/style.css`
- Modify: `index.html`

- [ ] Test bounded camera-shake amplitude and quality-tier effect settings.
- [ ] Add bloom with low/medium/high render scales and mobile-safe defaults.
- [ ] Synthesize engine pitch/volume, gear/rev transitions and tyre squeal with Web Audio; unlock only on first user interaction and provide cleanup.
- [ ] Add subtle speed/drift camera shake; respect reduced-motion and low-quality settings.
- [ ] Add a quality selector without removing current controls.
- [ ] Run full tests and build.

### Task 6: Integration and release verification

- [ ] Review every wishlist item against the design and code.
- [ ] Run `npm test` and `npm run build` in a clean checkout.
- [ ] Verify GitHub Actions test and Pages deployment runs.
- [ ] Report exactly what CI proves and what still needs real iPad/iPhone playtesting.
