import * as THREE from "three";
import RAPIER from "@dimforge/rapier3d-compat";
import { getSteeringState, applyBrakeAndGrip } from "./vehicleDynamics.js";\nimport { isRoadCorridor } from "./worldPlacement.js";
import "./style.css";

const mount=document.querySelector<HTMLDivElement>("#game")!;
const speedEl=document.querySelector<HTMLElement>("#speed")!;
const loading=document.querySelector<HTMLElement>("#loading")!;
const cameraButton=document.querySelector<HTMLButtonElement>("#camera")!;
const resetButton=document.querySelector<HTMLButtonElement>("#reset")!;
async function boot(){
 await RAPIER.init();
 const scene=new THREE.Scene(); scene.background=new THREE.Color(0x9bbbd0); scene.fog=new THREE.Fog(0x9bbbd0,100,520);
 const camera=new THREE.PerspectiveCamera(68,innerWidth/innerHeight,.1,900);
 const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:"high-performance"}); renderer.setPixelRatio(Math.min(devicePixelRatio,1.5)); renderer.setSize(innerWidth,innerHeight); renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap; renderer.toneMapping=THREE.ACESFilmicToneMapping; mount.appendChild(renderer.domElement);
 scene.add(new THREE.HemisphereLight(0xc8e5ff,0x435044,1.7)); const sun=new THREE.DirectionalLight(0xffedcf,3); sun.position.set(-100,150,70); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); scene.add(sun);
 const world=new RAPIER.World({x:0,y:-9.81,z:0}); world.timestep=1/240;
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(1200,1200),new THREE.MeshStandardMaterial({color:0x536451,roughness:1})); ground.rotation.x=-Math.PI/2; ground.receiveShadow=true; scene.add(ground);
 const floor=world.createRigidBody(RAPIER.RigidBodyDesc.fixed()); world.createCollider(RAPIER.ColliderDesc.cuboid(600,.2,600).setTranslation(0,-.2,0),floor);
 const roadMat=new THREE.MeshStandardMaterial({color:0x252c32,roughness:.92}); const lineMat=new THREE.MeshBasicMaterial({color:0xe5dfc4});
 function road(x:number,z:number,w:number,d:number){const m=new THREE.Mesh(new THREE.BoxGeometry(w,.08,d),roadMat);m.position.set(x,.02,z);scene.add(m);const horizontal=w>d;const n=Math.floor((horizontal?w:d)/8);for(let i=-n/2;i<n/2;i++){const mark=new THREE.Mesh(new THREE.BoxGeometry(horizontal?3:.13,.025,horizontal?.13:3),lineMat);mark.position.set(x+(horizontal?i*8:0),.07,z+(horizontal?0:i*8));scene.add(mark);}}
 road(0,0,900,18);road(0,110,900,18);road(0,-110,900,18);road(0,0,18,900);road(110,0,18,900);road(-110,0,18,900);\n // Keep procedural props outside every road corridor, not just the central intersection.\n 
 const mats=[0x65727d,0x89939a,0x3d5668,0x9b8d7b,0x4c5961].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.8}));
 for(let x=-390;x<=390;x+=42)for(let z=-390;z<=390;z+=42){if(Math.abs(x)<145&&Math.abs(z)<145||isRoadCorridor(x,z,18)||Math.random()<.17)continue;const h=12+Math.random()*55;const width=17+Math.random()*13;const depth=17+Math.random()*13;const b=new THREE.Mesh(new THREE.BoxGeometry(width,h,depth),mats[Math.floor(Math.random()*mats.length)]);b.position.set(x,h/2,z);b.castShadow=true;scene.add(b);const obstacle=world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x,h/2,z));world.createCollider(RAPIER.ColliderDesc.cuboid(width/2,h/2,depth/2).setFriction(.9),obstacle);}
 const treeMat=new THREE.MeshStandardMaterial({color:0x28543b}); const trunkMat=new THREE.MeshStandardMaterial({color:0x574333}); for(let i=0;i<300;i++){const x=(Math.random()-.5)*1100,z=(Math.random()-.5)*1100;if((Math.abs(x)<170&&Math.abs(z)<170)||isRoadCorridor(x,z,19))continue;const t=new THREE.Mesh(new THREE.CylinderGeometry(.3,.45,3,6),trunkMat);t.position.set(x,1.5,z);scene.add(t);const trunkBody=world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x,1.5,z));world.createCollider(RAPIER.ColliderDesc.cylinder(1.5,.45).setFriction(.85),trunkBody);const c=new THREE.Mesh(new THREE.SphereGeometry(2.8,7,6),treeMat);c.position.set(x,4,z);scene.add(c);}
 const car=new THREE.Group();scene.add(car);const paint=new THREE.MeshStandardMaterial({color:0xb81724,metalness:.8,roughness:.25});const dark=new THREE.MeshStandardMaterial({color:0x101820,metalness:.3});const glass=new THREE.MeshPhysicalMaterial({color:0x162d3c,roughness:.1,transparent:true,opacity:.9});const body=new THREE.Mesh(new THREE.BoxGeometry(2.15,.62,4.35),paint);body.position.y=.82;body.castShadow=true;car.add(body);const cabin=new THREE.Mesh(new THREE.BoxGeometry(1.65,.72,2.05),glass);cabin.position.set(0,1.43,-.25);car.add(cabin);const wheelGeo=new THREE.CylinderGeometry(.43,.43,.28,20);wheelGeo.rotateZ(Math.PI/2);const wheels:THREE.Mesh[]=[];const steeringPivots:THREE.Group[]=[];for(const x of [-1.12,1.12])for(const z of [-1.35,1.35]){const pivot=new THREE.Group();pivot.position.set(x,0,z);car.add(pivot);steeringPivots.push(pivot);const w=new THREE.Mesh(wheelGeo,dark);pivot.add(w);wheels.push(w);}
 const rimMat=new THREE.MeshStandardMaterial({color:0xb8c2ca,metalness:.85,roughness:.25});
 for(const w of wheels){const rim=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.295,16),rimMat);rim.rotation.z=Math.PI/2;w.add(rim);}
 const trimMat=new THREE.MeshStandardMaterial({color:0x171b20,metalness:.45,roughness:.35});
 const spoiler=new THREE.Mesh(new THREE.BoxGeometry(1.8,.09,.32),trimMat);spoiler.position.set(0,1.48,-2.02);car.add(spoiler);
 for(const x of [-.67,.67]){const support=new THREE.Mesh(new THREE.BoxGeometry(.07,.3,.08),trimMat);support.position.set(x,1.31,-1.94);car.add(support);}
 const lampMat=new THREE.MeshStandardMaterial({color:0xfff1c9,emissive:0xffd78a,emissiveIntensity:1.2});
 const tailMat=new THREE.MeshStandardMaterial({color:0x9f0713,emissive:0x6d0008,emissiveIntensity:.45});
 const tailLamps:THREE.Mesh[]=[];
 for(const x of [-.72,.72]){
   const head=new THREE.Mesh(new THREE.BoxGeometry(.48,.16,.035),lampMat);head.position.set(x,.91,2.19);car.add(head);
   const tail=new THREE.Mesh(new THREE.BoxGeometry(.48,.17,.045),tailMat);tail.position.set(x,.91,-2.19);car.add(tail);tailLamps.push(tail);
 }
 for(const x of [-.72,.72]){const mirror=new THREE.Mesh(new THREE.BoxGeometry(.22,.13,.3),paint);mirror.position.set(x*1.42,1.28,.72);car.add(mirror);}
 const exhaustMat=new THREE.MeshStandardMaterial({color:0x9ba4aa,metalness:.9,roughness:.2});
 for(const x of [-.62,.62]){const ex=new THREE.Mesh(new THREE.CylinderGeometry(.075,.09,.22,10),exhaustMat);ex.rotation.x=Math.PI/2;ex.position.set(x,.48,-2.2);car.add(ex);}
 const rb=world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(0,.45,12).setLinearDamping(.08).setAngularDamping(4).setCcdEnabled(true));rb.setAdditionalMass(1150,true);world.createCollider(RAPIER.ColliderDesc.cuboid(1.05,.9,2.12).setTranslation(0,.45,0).setFriction(1.15).setRestitution(.02),rb);
 const keys=new Set<string>();
 const preventCodes=new Set(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space","ShiftLeft","ShiftRight"]);
 function resetCar(){rb.setTranslation({x:0,y:.45,z:12},true);rb.setRotation({x:0,y:0,z:0,w:1},true);rb.setLinvel({x:0,y:0,z:0},true);rb.setAngvel({x:0,y:0,z:0},true);driveSpeed=0;steeringAngle=0;visualPitch=0;visualRoll=0;velocity.set(0,0,0);yaw=0;keys.clear();}
 resetButton.addEventListener("click",resetCar);
 addEventListener("keydown",e=>{keys.add(e.code);if(e.code==="KeyC")toggleCamera();if(e.code==="KeyR")resetCar();if(preventCodes.has(e.code))e.preventDefault();},{passive:false});
 addEventListener("keyup",e=>keys.delete(e.code));
 addEventListener("blur",()=>keys.clear());
 document.querySelectorAll<HTMLButtonElement>("[data-key]").forEach(b=>{
   const k=b.dataset.key!;
   const down=(e:Event)=>{e.preventDefault();keys.add(k);};
   const up=(e:Event)=>{e.preventDefault();keys.delete(k);};
   b.addEventListener("pointerdown",down);
   b.addEventListener("pointerup",up);
   b.addEventListener("pointercancel",up);
   b.addEventListener("lostpointercapture",up);
   b.addEventListener("contextmenu",e=>e.preventDefault());
 });
 let mode=0;
 function toggleCamera(){mode=(mode+1)%2;cameraButton.textContent=mode?"CAMERA: HOOD":"CAMERA: CHASE";}
 cameraButton.addEventListener("click",toggleCamera);
 const forward=new THREE.Vector3(),right=new THREE.Vector3(),velocity=new THREE.Vector3(),target=new THREE.Vector3(),look=new THREE.Vector3();
 const clock=new THREE.Clock();
 let physicsAccumulator=0;
 const physicsStep=1/240;
 let driveSpeed=0;
 let yaw=0;
 let steeringAngle=0;
 let visualPitch=0;
 let visualRoll=0;
 function animate(){
   requestAnimationFrame(animate);
   const dt=Math.min(clock.getDelta(),.033);
   const throttle=(keys.has("ArrowUp")||keys.has("KeyW")?1:0)-(keys.has("ArrowDown")||keys.has("KeyS")?1:0);
   const steer=(keys.has("ArrowLeft")||keys.has("KeyA")?-1:0)+(keys.has("ArrowRight")||keys.has("KeyD")?1:0);
   const braking=keys.has("Space");
   const handbrake=keys.has("ShiftLeft")||keys.has("ShiftRight");
   const rotation=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),yaw);
   forward.set(0,0,1).applyQuaternion(rotation);
   right.set(1,0,0).applyQuaternion(rotation);
   const longitudinal=velocity.dot(forward);
   const lateral=velocity.dot(right);
   const engineForce=throttle>0?19:throttle<0?12:0;
   if(engineForce) velocity.addScaledVector(forward,engineForce*throttle*dt);
   if(throttle===0&&!braking&&!handbrake) velocity.multiplyScalar(Math.max(0,1-.42*dt));
   const controlled=applyBrakeAndGrip(velocity.dot(forward),velocity.dot(right),braking,handbrake,dt);
   velocity.copy(forward).multiplyScalar(controlled.forwardSpeed).addScaledVector(right,controlled.lateralSpeed);
   const currentLongitudinal=velocity.dot(forward);
   const maxForward=42;
   const maxReverse=11;
   if(currentLongitudinal>maxForward)velocity.addScaledVector(forward,maxForward-currentLongitudinal);
   if(currentLongitudinal< -maxReverse)velocity.addScaledVector(forward,-maxReverse-currentLongitudinal);
   driveSpeed=velocity.dot(forward);
   const speedRatio=THREE.MathUtils.clamp(Math.abs(driveSpeed)/35,0,1);
   const steering=getSteeringState(steer,driveSpeed,steeringAngle);
   steeringAngle=THREE.MathUtils.damp(steeringAngle,steering.wheelAngle,9,dt);
   if(Math.abs(driveSpeed)>.25)yaw+=steering.yawRate*dt;
   const q=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),yaw);
   rb.setRotation({x:q.x,y:q.y,z:q.z,w:q.w},true);
   const verticalVelocity=rb.linvel().y;
   rb.setLinvel({x:velocity.x,y:verticalVelocity,z:velocity.z},true);
   physicsAccumulator+=dt;
   while(physicsAccumulator>=physicsStep){world.step();physicsAccumulator-=physicsStep;}
   const p=rb.translation(),r=rb.rotation(),resolved=rb.linvel();
   velocity.set(resolved.x,0,resolved.z);
   driveSpeed=velocity.dot(forward);
   if(p.y< -5)resetCar();
   car.position.set(p.x,p.y,p.z);
   car.quaternion.set(r.x,r.y,r.z,r.w);
   const accelerationFeel=THREE.MathUtils.clamp((driveSpeed-longitudinal)*.035,-.12,.12);
   visualPitch=THREE.MathUtils.damp(visualPitch,-accelerationFeel,5,dt);
   visualRoll=THREE.MathUtils.damp(visualRoll,-steeringAngle*speedRatio*.11,5,dt);
   body.rotation.x=visualPitch;
   body.rotation.z=visualRoll;
   wheels.forEach(w=>{w.rotation.x-=driveSpeed*dt*1.8;});
   steeringPivots.forEach((pivot,i)=>{if(i===1||i===3)pivot.rotation.y=THREE.MathUtils.damp(pivot.rotation.y,steeringAngle,10,dt);});
   tailLamps.forEach(l=>{(l.material as THREE.MeshStandardMaterial).emissiveIntensity=(braking||handbrake)?3:0.45;});
   speedEl.textContent=String(Math.round(Math.abs(driveSpeed)*3.6)).padStart(3,"0");
   target.set(0,mode?2.15:5.3,mode?1:-10.5).applyQuaternion(car.quaternion).add(car.position);
   camera.position.lerp(target,mode?.35:1-Math.pow(.001,dt));
   look.copy(car.position).add(mode?forward.clone().multiplyScalar(18):new THREE.Vector3(0,1.1,0));
   camera.lookAt(look);
   renderer.render(scene,camera);
 }
 animate();
 loading.remove();
 addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
}
boot().catch(e=>{console.error(e);loading.textContent="GAME FAILED TO START";});
