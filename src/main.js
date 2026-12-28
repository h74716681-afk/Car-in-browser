import * as THREE from "three";
import { sampleTrack, getTrackSamples, getTrackLength } from "./track.js";
import { createVehicleState, stepVehicle } from "./physics.js";
import "./style.css";

const mount = document.querySelector("#game");
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9db7ca);
scene.fog = new THREE.FogExp2(0x9db7ca, 0.00165);
const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.1, 1800);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.45));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
mount.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xe4f4ff, 0x52634b, 2.0));
const sun = new THREE.DirectionalLight(0xffedcf, 3.1);
sun.position.set(-180, 280, 100); sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -420; sun.shadow.camera.right = 420;
sun.shadow.camera.top = 420; sun.shadow.camera.bottom = -420;
sun.shadow.bias = -0.0002;
scene.add(sun);

const mats = {
  asphalt: new THREE.MeshStandardMaterial({ color: 0x303942, roughness: 0.94 }),
  line: new THREE.MeshStandardMaterial({ color: 0xf4f2e9, roughness: 0.8 }),
  curbRed: new THREE.MeshStandardMaterial({ color: 0xd84b48, roughness: 0.85 }),
  curbWhite: new THREE.MeshStandardMaterial({ color: 0xf4eee1, roughness: 0.85 }),
  grass: new THREE.MeshStandardMaterial({ color: 0x6e8761, roughness: 1 }),
  dirt: new THREE.MeshStandardMaterial({ color: 0x9b8567, roughness: 1 }),
  rail: new THREE.MeshStandardMaterial({ color: 0xb9c4ca, metalness: 0.68, roughness: 0.35 }),
  car: new THREE.MeshPhysicalMaterial({ color: 0xe32f3c, metalness: 0.58, roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.14 }),
  glass: new THREE.MeshPhysicalMaterial({ color: 0x152c3c, metalness: 0.28, roughness: 0.12, transmission: 0.12, transparent: true }),
  rubber: new THREE.MeshStandardMaterial({ color: 0x101316, roughness: 0.92 }),
  lamp: new THREE.MeshBasicMaterial({ color: 0xffc46d })
};

function buildStrip(name, samples, left, right, material, yOffset = 0.05) {
  const positions = [], indices = [];
  for (let i = 0; i <= samples.length; i++) {
    const p = samples[i % samples.length], r = p.right;
    for (const side of [left, right]) {
      const bankHeight = name === "ground" ? 0 : side * Math.sin(p.bank || 0);
      positions.push(p.x + r.x * side, p.y + yOffset + bankHeight, p.z + r.z * side);
    }
  }
  for (let i = 0; i < samples.length; i++) {
    const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
    indices.push(a, c, b, b, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices); geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material); mesh.receiveShadow = true; scene.add(mesh); return mesh;
}

const samples = getTrackSamples(1000);
buildStrip("ground", samples, -120, 120, mats.grass, -0.45);
buildStrip("road", samples, -12, 12, mats.asphalt, 0.02);
buildStrip("left shoulder", samples, -16.5, -12, mats.dirt, -0.02);
buildStrip("right shoulder", samples, 12, 16.5, mats.dirt, -0.02);
buildStrip("left curb", samples, -12.2, -10.8, mats.curbRed, 0.09);
buildStrip("right curb", samples, 10.8, 12.2, mats.curbWhite, 0.09);
buildStrip("edge stripe L", samples, -10.45, -10.18, mats.line, 0.105);
buildStrip("edge stripe R", samples, 10.18, 10.45, mats.line, 0.105);

// Dashed centre markers are instanced for low draw-call overhead.
const dashGeo = new THREE.BoxGeometry(0.18, 0.035, 5.2);
const dashes = new THREE.InstancedMesh(dashGeo, mats.line, 320);
const dummy = new THREE.Object3D();
for (let i = 0; i < 320; i++) {
  const p = sampleTrack(i * getTrackLength() / 320);
  dummy.position.set(p.x, p.y + 0.12, p.z); dummy.rotation.y = Math.atan2(p.tangent.x, p.tangent.z);
  dummy.rotateX(-p.bank); dummy.updateMatrix(); dashes.setMatrixAt(i, dummy.matrix);
}
scene.add(dashes);

// Guardrails are segmented posts and rails on both sides of the circuit.
const postGeo = new THREE.BoxGeometry(0.22, 1.25, 0.22);
const railGeo = new THREE.BoxGeometry(0.22, 0.2, 8);
const posts = new THREE.InstancedMesh(postGeo, mats.rail, 1000);
const rails = new THREE.InstancedMesh(railGeo, mats.rail, 500);
for (let i = 0; i < 500; i++) {
  const p = sampleTrack(i * getTrackLength() / 500);
  for (const side of [-1, 1]) {
    dummy.position.set(p.x + p.right.x * side * 20.2, p.y + 0.72, p.z + p.right.z * side * 20.2);
    dummy.rotation.y = Math.atan2(p.tangent.x, p.tangent.z); dummy.updateMatrix(); posts.setMatrixAt(i * 2 + (side > 0 ? 1 : 0), dummy.matrix);
    dummy.position.y = p.y + 1.16; dummy.updateMatrix(); rails.setMatrixAt(i * 2 + (side > 0 ? 1 : 0), dummy.matrix);
  }
}
scene.add(posts, rails);

// Procedural low-poly terrain mounds and pine trees create scale without external assets.
const terrainGeo = new THREE.ConeGeometry(1, 1, 7);
const treeMat = new THREE.MeshStandardMaterial({ color: 0x345744, roughness: 1 });
const trees = new THREE.InstancedMesh(terrainGeo, treeMat, 420);
let seed = 8291;
const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
let treeCount = 0;
for (let i = 0; i < 1000 && treeCount < 420; i++) {
  const p = sampleTrack(rand() * getTrackLength());
  const side = rand() < 0.5 ? -1 : 1, offset = 34 + rand() * 125;
  dummy.position.set(p.x + p.right.x * side * offset, p.y + (rand() * 2), p.z + p.right.z * side * offset);
  const size = 3 + rand() * 9; dummy.scale.set(size * 0.7, size, size * 0.7);
  dummy.rotation.y = rand() * Math.PI * 2; dummy.updateMatrix(); trees.setMatrixAt(treeCount++, dummy.matrix);
}
trees.count = treeCount; scene.add(trees);

// Roadside boards.
const boardMat = new THREE.MeshStandardMaterial({ color: 0x172b3c, emissive: 0x07131e, roughness: 0.45 });
for (let i = 0; i < 24; i++) {
  const p = sampleTrack(i * getTrackLength() / 24 + 40);
  const group = new THREE.Group();
  const board = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.5, 0.18), boardMat);
  board.position.y = 5; group.add(board);
  const label = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 0.08), mats.lamp); label.position.set(0, 5.2, 0.13); group.add(label);
  const supportGeo = new THREE.BoxGeometry(0.16, 5.0, 0.16);
  for (const x of [-1.62, 1.62]) {
    const support = new THREE.Mesh(supportGeo, mats.rail);
    support.position.set(x, 2.5, 0); support.castShadow = true; group.add(support);
  }
  group.position.set(p.x + p.right.x * 28, p.y, p.z + p.right.z * 28);
  group.rotation.y = Math.atan2(-p.right.x, -p.right.z); scene.add(group);
}

// Build the player car entirely from primitive meshes.
const car = new THREE.Group();
const body = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.58, 4.35), mats.car);
body.position.y = 0.85; body.castShadow = true; car.add(body);
const hood = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.18, 1.25), mats.car);
hood.position.set(0, 1.16, -1.25); car.add(hood);
const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.68, 1.8), mats.glass);
cabin.position.set(0, 1.42, 0.25); cabin.castShadow = true; car.add(cabin);
const roof = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.12, 1.68), mats.car); roof.position.set(0, 1.82, 0.25); car.add(roof);
const wheelGeo = new THREE.CylinderGeometry(0.43, 0.43, 0.3, 16);
const wheels = [];
for (const x of [-1.08, 1.08]) for (const z of [-1.38, 1.38]) {
  const w = new THREE.Mesh(wheelGeo, mats.rubber); w.rotation.z = Math.PI / 2; w.position.set(x, 0.48, z); w.castShadow = true; car.add(w); wheels.push(w);
}
const headMat = new THREE.MeshBasicMaterial({ color: 0xfff0c9 });
for (const x of [-0.68, 0.68]) { const h = new THREE.Mesh(new THREE.BoxGeometry(0.42,0.16,0.08), headMat); h.position.set(x,0.95,-2.2); car.add(h); }
scene.add(car);

// Sparks on wall contact: short-lived procedural point particles.
const sparkGeo = new THREE.BufferGeometry();
const sparkPositions = new Float32Array(120 * 3);
sparkGeo.setAttribute("position", new THREE.BufferAttribute(sparkPositions, 3));
const sparkMat = new THREE.PointsMaterial({ color: 0xffb34c, size: 0.36, transparent: true, opacity: 0.95, depthWrite: false });
const sparks = new THREE.Points(sparkGeo, sparkMat); scene.add(sparks);
let sparkLife = 0;
function burstSparks(position) {
  sparkLife = 0.32;
  for (let i = 0; i < 120; i++) {
    sparkPositions[i*3] = position.x + (Math.random()-0.5)*2;
    sparkPositions[i*3+1] = position.y + Math.random()*1.8;
    sparkPositions[i*3+2] = position.z + (Math.random()-0.5)*2;
  }
  sparkGeo.attributes.position.needsUpdate = true;
}

// Car location maps from track-relative metres to world coordinates.
const state = createVehicleState();
const keys = new Set();
let cameraMode = 0, lastWall = 0;
const speedEl = document.querySelector("#speed");
const boostFill = document.querySelector("#boost-fill");
const boostValue = document.querySelector("#boost-value");
const boostState = document.querySelector("#boost-state");
const distanceEl = document.querySelector("#distance");
function isDown(...codes) { return codes.some(code => keys.has(code)); }
addEventListener("keydown", e => {
  if (["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space","ShiftLeft","ShiftRight"].includes(e.code)) e.preventDefault();
  if (e.code === "KeyC" && !e.repeat) cameraMode = (cameraMode + 1) % 2;
  keys.add(e.code);
});
addEventListener("keyup", e => keys.delete(e.code));
addEventListener("blur", () => keys.clear());
document.querySelectorAll("[data-key]").forEach(button => {
  const code = button.dataset.key;
  const down = e => { e.preventDefault(); keys.add(code); button.classList.add("pressed"); };
  const up = e => { e.preventDefault(); keys.delete(code); button.classList.remove("pressed"); };
  button.addEventListener("pointerdown", down);
  button.addEventListener("pointerup", up);
  button.addEventListener("pointerleave", up);
  button.addEventListener("pointercancel", up);
});

let previous = performance.now(), accumulator = 0;
const FIXED = 1 / 120;
let previousSparks = 0;
function update(dt) {
  const input = {
    throttle: isDown("ArrowUp","KeyW"),
    brake: isDown("ArrowDown","KeyS"),
    steer: (isDown("ArrowRight","KeyD") ? 1 : 0) - (isDown("ArrowLeft","KeyA") ? 1 : 0),
    drift: isDown("Space"),
    boost: isDown("ShiftLeft","ShiftRight")
  };
  const oldWall = state.wallHit;
  const result = stepVehicle(state, input, dt);
  const p = sampleTrack(state.s);
  const worldX = p.x + p.right.x * state.lateral;
  const worldZ = p.z + p.right.z * state.lateral;
  car.position.set(worldX, p.y + 0.35 + Math.abs(p.bank) * 0.4, worldZ);
  car.rotation.y = Math.atan2(p.tangent.x, p.tangent.z) + state.heading;
  car.rotation.z = -p.bank * 0.65 - state.lateralVelocity * 0.009;
  wheels.forEach((w, i) => { if (i < 2) w.rotation.y = input.steer * 0.25; });
  if (result.wallHit > 0.25 && oldWall <= 0.25 && performance.now() - lastWall > 280) {
    burstSparks(car.position); lastWall = performance.now();
  }
  if (sparkLife > 0) { sparkLife -= dt; sparkMat.opacity = Math.max(0, sparkLife / 0.32); }
  speedEl.textContent = String(Math.round(result.speedKmh)).padStart(3, "0");
  boostFill.style.width = state.boost + "%";
  boostValue.textContent = Math.round(state.boost) + "%";
  boostState.textContent = result.boosting ? "BOOST ACTIVE" : result.drifting ? "DRIFTING · CHARGING" : result.surface ? "DIRT · REDUCED GRIP" : "DRIFT TO CHARGE";
  distanceEl.textContent = (state.s / 1000).toFixed(2) + " KM";
  document.querySelector(".boost").classList.toggle("active", result.boosting);
}

const cameraPosition = new THREE.Vector3(), lookTarget = new THREE.Vector3();
function renderCamera(dt) {
  const p = sampleTrack(state.s);
  const forward = new THREE.Vector3(p.tangent.x, (sampleTrack(state.s + 4).y - sampleTrack(state.s - 4).y) / 8, p.tangent.z).normalize();
  const right = new THREE.Vector3(p.right.x, 0, p.right.z);
  if (cameraMode === 0) {
    const target = car.position.clone().add(new THREE.Vector3(0, 1.4, 0));
    const desired = target.clone().addScaledVector(forward, -10.5).add(new THREE.Vector3(0, 5.1, 0)).addScaledVector(right, -state.heading * 1.5);
    camera.position.lerp(desired, 1 - Math.exp(-4.5 * dt));
    camera.lookAt(target.clone().addScaledVector(forward, 7));
  } else {
    const desired = car.position.clone().add(new THREE.Vector3(0, 1.1, 0)).addScaledVector(forward, 1.0);
    camera.position.lerp(desired, 1 - Math.exp(-8 * dt));
    camera.lookAt(desired.clone().addScaledVector(forward, 28));
  }
}
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - previous) / 1000); previous = now;
  accumulator += dt;
  while (accumulator >= FIXED) { update(FIXED); accumulator -= FIXED; }
  renderCamera(dt);
  renderer.render(scene, camera);
}
requestAnimationFrame(animate);

addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight); renderer.setPixelRatio(Math.min(devicePixelRatio, 1.45));
});
document.querySelector("#toast").classList.add("show");
setTimeout(() => document.querySelector("#toast").classList.remove("show"), 3800);
