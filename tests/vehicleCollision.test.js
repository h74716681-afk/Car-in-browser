import test from "node:test";
import assert from "node:assert/strict";
import RAPIER from "@dimforge/rapier3d-compat";

test("CCD vehicle collider cannot tunnel through a fixed building wall", async () => {
  await RAPIER.init();
  const world = new RAPIER.World({ x: 0, y: 0, z: 0 });
  world.timestep = 1 / 240;

  const wall = world.createRigidBody(
    RAPIER.RigidBodyDesc.fixed().setTranslation(4, 0, 0)
  );
  world.createCollider(RAPIER.ColliderDesc.cuboid(0.25, 2, 2), wall);

  const car = world.createRigidBody(
    RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(0, 0, 0)
      .setCcdEnabled(true)
      .setLinearDamping(0)
  );
  world.createCollider(RAPIER.ColliderDesc.cuboid(0.5, 0.5, 0.5), car);
  car.setLinvel({ x: 40, y: 0, z: 0 }, true);

  for (let i = 0; i < 60; i++) world.step();

  assert.ok(
    car.translation().x < 3.5,
    `car crossed the wall: x=${car.translation().x}`
  );
  world.free();
});
