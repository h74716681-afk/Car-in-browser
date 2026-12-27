# CHROME MOTORVERSE Performance, Driving & Graphics Design

## Intent
Make the existing browser driving game feel substantially faster and more controllable, make sustained rear-wheel drifts possible, and implement the user's saved graphics/optimization wishlist without destroying playability on iPad/iPhone or desktop.

## Goals
- Correct the actual vehicle handling causes, not just inflate engine force.
- Add the requested performance techniques: frustum and distance/occlusion-aware culling, draw-call batching/instancing, LOD, billboard impostors, object pooling, mesh quantization, texture atlases/sprite sheets.
- Add the requested world, material, lighting and atmosphere effects: procedural generation/noise, normal and roughness maps, ambient occlusion, soft directional shadows, subsurface-style material response, planar water reflections, water caustics, Fresnel rim light, volumetric-style fog, emissive bloom, ACES Filmic tone mapping.
- Add synthesized vehicle audio and speed/drift camera shake.
- Keep the existing red sports car, world layout, HUD, keyboard/touch controls, chase/hood cameras, reset and Three.js + Rapier + Vite stack.
- Keep the game free of paid services and avoid unnecessary dependencies.

## Non-goals
- No replacement of the game engine or physics engine.
- No external paid assets, sound packs, or hosted APIs.
- No promise that every high-cost effect runs at maximum quality on every device.

## Constraints
- Mobile/tablet default quality must prioritize stable frame rate and battery/thermal behavior.
- Desktop can use a higher quality tier; expose a low/medium/high setting with safe defaults.
- Preserve deterministic gameplay controls and fixed-step Rapier physics.
- Keep the existing project and dependency versions unless a concrete compatibility need is demonstrated.

## Approaches
1. Enable every expensive effect at full quality: rejected because it is likely to cause severe frame-time spikes on mobile and obscure actual performance regressions.
2. Replace the renderer/game architecture: rejected because the existing Three.js/Rapier project already works and the request is to improve it.
3. Incrementally implement the wishlist using shared geometry/materials, instancing, distance-based tiers, lightweight shader/material approximations, and device-aware quality presets: selected as the safest way to add the requested techniques while preserving playability.

## Design
- Driving: add testable handling constants and helpers for throttle/torque curve, top-speed falloff, speed-sensitive steering, rear grip reduction, handbrake yaw response and angular damping. Tune the rigid body and vehicle controller together. Keep a controllable arcade drift rather than simulating a professional racing simulator.
- World rendering: use shared geometries/materials and InstancedMesh for repeated buildings/trees/road markings; retain collision bodies independently. Add distance tiers and billboard proxies for far props, recycle temporary effects, and quantize generated mesh attributes where it does not damage silhouettes.
- Materials/lighting: generate small reusable tileable normal/roughness textures procedurally; use practical AO/contact-shadow approximations; use physical material thickness only on suitable objects; add Fresnel rim response and soft directional shadows.
- Water/atmosphere: add a contained water feature so planar reflection and caustics have an actual surface to render on. Use reduced-resolution/reflection updates and lightweight layered/shader fog rather than full-resolution volumetrics.
- Post processing/audio/feedback: add bloom with quality-tier render scale; ACES remains enabled; synthesize engine/rev/tyre audio with Web Audio only after user interaction; add subtle speed and drift camera shake with reduced-motion/low-quality safeguards.
- UI: expose quality presets and show the selected preset; keep all existing controls and add no mandatory onboarding.

## Acceptance
- Existing unit tests and build pass.
- New unit tests cover the handling curves and rendering-quality/LOD selection helpers.
- The deployed game starts, keyboard and touch input remain usable, camera/reset still work, and speed readout responds.
- Manual device testing is still required to confirm actual acceleration, drift feel and stable FPS on the user's iPad/iPhone; CI cannot prove subjective driving feel.
