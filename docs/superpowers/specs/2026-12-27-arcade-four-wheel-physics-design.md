# Arcade Four-Wheel Vehicle Physics Design

## Goal
Replace the current velocity/yaw-driven controller with a Rapier rigid-body vehicle controller inspired by the MIT-licensed ArcadeCarPhysics project, preserving the Three.js car, open world, roads, camera, HUD, and controls.

## Source adaptation
The reference is Unity/C#. Unity-specific code is not directly installable. Port the mechanics to the existing Rapier 3D 0.14-compatible JavaScript API. Preserve upstream copyright and MIT notice.

Reference: https://github.com/SergeyMakeev/ArcadeCarPhysics

## Systems to port
- Four independent suspension raycasts from chassis-local wheel anchors.
- Per-wheel spring and damper forces applied at contact points to create natural pitch and roll.
- Per-wheel tyre forces in steered wheel-local coordinates, with longitudinal and lateral components limited by a friction circle.
- Ackermann front steering; rear handbrake grip reduction distinct from service braking.
- Left/right anti-roll forces per axle.
- Speed-squared aerodynamic downforce.
- Airborne angular stabilization only when no wheels are grounded; no artificial upright force while grounded.
- Wheel visual suspension travel, spin, and front steering angle.

## Compatibility
Preserve WASD/arrows, Space service brake, Shift handbrake, C camera, R reset, touch controls, existing map/props/collisions/car model/HUD/camera. Rapier rigid-body transform becomes the only movement source; remove parallel manual velocity and yaw integration. Reset must clear chassis and wheel state.

## Performance and safety
Keep 1/240 s fixed physics step. Four raycasts per substep. Exclude chassis collider from suspension queries. Clamp spring and tyre forces. No new paid services or runtime dependencies.

## Verification
Unit tests cover Ackermann, suspension force direction/clamping, friction-circle limits, handbrake rear grip, service braking, anti-roll symmetry, and airborne gating. CI must run all tests and production build. Human browser testing on desktop and iPad/iPhone remains required; CI alone does not prove handling feel.
