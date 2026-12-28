// Pure vehicle simulation. No Three.js imports, DOM, or rendering code.
// Position is track-relative: s = metres along circuit, lateral = metres right of centre.
import { sampleTrack, getTrackLength } from "./track.js";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const KMH = 3.6;

export function createVehicleState() {
  return { s: 0, lateral: 0, speed: 0, heading: 0, yawRate: 0, lateralVelocity: 0,
    boost: 0, driftAmount: 0, drifting: false, boosting: false, wallHit: 0,
    dirt: false, distance: 0 };
}

export function stepVehicle(state, input, dt) {
  const h = clamp(dt, 0, 1 / 30);
  const track = sampleTrack(state.s);
  const throttle = input.throttle ? 1 : 0;
  const brake = input.brake ? 1 : 0;
  const steer = clamp(input.steer || 0, -1, 1);
  const drift = !!input.drift && state.speed > 9;
  const boost = !!input.boost && state.boost > 2;
  const maxSpeed = boost ? (320 / 3.6) : (265 / 3.6); // exact km/h caps
  const surface = Math.abs(state.lateral) > 12.2;
  const wall = Math.abs(state.lateral) > 20.2;

  let speed = state.speed;
  const engine = throttle * (boost ? 25.5 : 22.5) * (1 - clamp(speed / maxSpeed, 0, 1) * 0.12);
  const braking = brake * (speed > 0 ? 29 : 8);
  const drag = 0.014 * speed + 0.0018 * speed * speed;
  const dirtLoss = surface ? 13 + speed * 0.12 : 0;
  const boostPower = boost ? 8.5 : 0;
  speed = clamp(speed + (engine + boostPower - braking - drag - dirtLoss) * h, 0, maxSpeed);
  if (boost) state.boost = Math.max(0, state.boost - 23 * h);

  const grip = (drift ? 2.1 : 6.8) * (surface ? 0.56 : 1);
  const desiredYaw = steer * (0.23 + speed * 0.012) * (drift ? 1.42 : 1);
  state.yawRate = lerp(state.yawRate, desiredYaw, clamp(grip * h, 0, 1));
  state.heading += state.yawRate * h;
  const lateralAccel = Math.sin(state.heading) * speed * (drift ? 0.82 : 0.43);
  state.lateralVelocity += (lateralAccel - state.lateralVelocity * (drift ? 0.48 : 2.5)) * h;
  state.lateral += state.lateralVelocity * h;
  state.lateral += steer * speed * (drift ? 0.014 : 0.005) * h;

  // Circuit curvature adds a natural steering demand; limited grip means braking matters.
  const cornerDemand = Math.abs(track.curvature) * speed * speed;
  if (cornerDemand > (drift ? 11 : 15)) {
    const slide = (cornerDemand - (drift ? 11 : 15)) * 0.0022;
    state.lateral += Math.sign(steer || track.curvature) * slide * h * speed;
  }

  let wallHit = 0;
  if (wall) {
    wallHit = Math.min(1, (Math.abs(state.lateral) - 20.2) / 2 + 0.45);
    speed *= Math.max(0.2, 1 - 2.2 * h);
    state.lateral = Math.sign(state.lateral) * 20.2;
    state.lateralVelocity *= -0.32;
    state.heading *= 0.82;
  } else {
    state.lateral = clamp(state.lateral, -23, 23);
  }

  const isDrifting = drift && Math.abs(state.lateralVelocity) > 1.2 && speed > 14;
  if (isDrifting) state.boost = Math.min(100, state.boost + (Math.abs(state.lateralVelocity) * 0.7 + Math.abs(steer) * 5) * h);
  state.speed = speed;
  state.s = (state.s + speed * Math.cos(state.heading) * h + getTrackLength()) % getTrackLength();
  state.distance += speed * h;
  state.driftAmount = clamp(Math.abs(state.lateralVelocity) / 12, 0, 1);
  state.drifting = isDrifting;
  state.boosting = boost;
  state.wallHit = wallHit;
  state.dirt = surface;
  return { track, speedKmh: speed * KMH, cornerDemand, surface, wallHit, drifting: isDrifting, boosting: boost };
}
