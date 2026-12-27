import * as THREE from "three";
import "./style.css";

const root = document.querySelector<HTMLDivElement>("#game")!;
const ui = {
  speed: document.querySelector<HTMLElement>("#speed")!,
  fps: document.querySelector<HTMLElement>("#fps")!,
  map: document.querySelector<HTMLCanvasElement>("#minimap")!,
  mapPanel: document.querySelector<HTMLElement>("#map-panel")!,
  mapCanvas: document.querySelector<HTMLCanvasElement>("#big-map")!,
  garage: document.querySelector<HTMLElement>("#garage-panel")!,
  missions: document.querySelector<HTMLElement>("#missions-panel")!,
  settings: document.querySelector<HTMLElement>("#settings-panel")!,
  toast: document.querySelector<HTMLElement>("#toast")!,
  loading: document.querySelector<HTMLElement>("#loading")!,
  progress: document.querySelector<HTMLElement>("#loading-progress")!,
  loadingText: document.querySelector<HTMLElement>("#loading-text")!,
  money: document.querySelector<HTMLElement>("#money")!,
  garageCars: document.querySelector<HTMLElement>("#garage-cars")!,
  missionList: document.querySelector<HTMLElement>("#mission-list")!,
};
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
const rand=(seed:number)=>{let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;}};
const random=rand(982451653);
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x9bc6df);
scene.fog=new THREE.Fog(0x9bc6df,520,1750);
const camera=new THREE.PerspectiveCamera(66,innerWidth/innerHeight,.1,2200);
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:"high-performance"});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
renderer.setSize(innerWidth,innerHeight);
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.12;
renderer.shadowMap.enabled=false;
root.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xd9edff,0x52604c,2.0));
const sun=new THREE.DirectionalLight(0xffedcf,2.1);sun.position.set(-180,260,120);scene.add(sun);

const ground=new THREE.Mesh(new THREE.PlaneGeometry(3600,3600),new THREE.MeshLambertMaterial({color:0x59764e}));
ground.rotation.x=-Math.PI/2;ground.position.y=-.18;scene.add(ground);
const roadMat=new THREE.MeshLambertMaterial({color:0x303941});
const shoulderMat=new THREE.MeshLambertMaterial({color:0x858b85});
const markingMat=new THREE.MeshBasicMaterial({color:0xe9dfbd});
const roads:number[]=[-1200,-900,-600,-300,0,300,600,900,1200];
function addRoad(x:number,z:number,w:number,d:number){
 const shoulder=new THREE.Mesh(new THREE.BoxGeometry(w+9,.08,d+9),shoulderMat);shoulder.position.set(x,-.08,z);scene.add(shoulder);
 const asphalt=new THREE.Mesh(new THREE.BoxGeometry(w,.1,d),roadMat);asphalt.position.set(x,-.015,z);scene.add(asphalt);
 const horizontal=w>d, len=horizontal?w:d;
 for(let p=-len/2+12;p<len/2;p+=28){const dash=new THREE.Mesh(new THREE.BoxGeometry(horizontal?12:.32,.025,horizontal?.32:12),markingMat);dash.position.set(x+(horizontal?p:0),.05,z+(horizontal?0:p));scene.add(dash);}
}
for(const lane of roads){addRoad(0,lane,2700,lane===0?28:22);addRoad(lane,0,lane===0?28:22,2700);}
addRoad(0,110,1500,18);addRoad(0,-110,1500,18);addRoad(110,0,18,1500);addRoad(-110,0,18,1500);
const colliders:{x:number;z:number;w:number;d:number}[]=[];
const buildingColors=[0x87949a,0xb2a99a,0x647b8a,0x9b8c80,0x718078,0xaaaeb0];
const buildingGeo=new THREE.BoxGeometry(1,1,1);
const windowMat=new THREE.MeshBasicMaterial({color:0x9ed6e8});\nconst windowBatch=new THREE.InstancedMesh(new THREE.BoxGeometry(2.8,3.2,.18),windowMat,24000);\nconst windowDummy=new THREE.Object3D();let windowCount=0;
for(let x=-1320;x<=1320;x+=100)for(let z=-1320;z<=1320;z+=100){
 if(Math.abs(x%300)<55||Math.abs(z%300)<55||Math.hypot(x,z)<190||Math.hypot(x-165,z-190)<110)continue;
 if(random()<.17)continue;
 const w=34+random()*30,d=34+random()*30,h=24+random()*105;
 const mat=new THREE.MeshStandardMaterial({color:buildingColors[Math.floor(random()*buildingColors.length)],roughness:.88});
 const b=new THREE.Mesh(buildingGeo,mat);b.position.set(x,h/2,z);b.scale.set(w,h,d);scene.add(b);colliders.push({x,z,w,d});
 const roof=new THREE.Mesh(new THREE.BoxGeometry(w+1,1,d+1),new THREE.MeshStandardMaterial({color:0x4d5b61}));roof.position.set(x,h+.5,z);scene.add(roof);
 // Simple facade windows: small repeated panels, grouped per building.
 const count=Math.max(2,Math.floor(w/8));
 for(let i=0;i<count;i++)for(let floor=1;floor<h-5;floor+=9){
  const win=new THREE.Mesh(new THREE.BoxGeometry(2.8,3.2,.18),windowMat);
  win.position.set(x-w/2+5+i*(w-10)/count,floor,z+d/2+.12);scene.add(win);
 }
}
const treeTrunk=new THREE.MeshStandardMaterial({color:0x594331});
const treeLeaf=new THREE.MeshStandardMaterial({color:0x1d6847,roughness:1});
for(let i=0;i<260;i++){
 const x=(random()-.5)*2650,z=(random()-.5)*2650;
 const nearRoad=roads.some(v=>Math.abs(x-v)<31||Math.abs(z-v)<31);
 if(nearRoad||colliders.some(b=>Math.abs(x-b.x)<b.w/2+10&&Math.abs(z-b.z)<b.d/2+10))continue;
 const tree=new THREE.Group();
 const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.45,.7,4,7),treeTrunk);trunk.position.y=2;tree.add(trunk);
 for(let j=0;j<3;j++){const crown=new THREE.Mesh(new THREE.ConeGeometry(3.4-j*.55,5.2,7),treeLeaf);crown.position.y=4.2+j*2.2;tree.add(crown);}
 tree.position.set(x,0,z);scene.add(tree);
}
const parkMat=new THREE.MeshLambertMaterial({color:0x6f955b});
for(const [x,z] of [[-760,760],[760,-760],[-760,-760],[760,760]]){
 const park=new THREE.Mesh(new THREE.BoxGeometry(190,.12,190),parkMat);park.position.set(x,-.02,z);scene.add(park);
}
// Chrome Motors showroom, visible from the central road.
const showroom=new THREE.Group();showroom.position.set(165,0,190);scene.add(showroom);
const shop=new THREE.Mesh(new THREE.BoxGeometry(78,13,48),new THREE.MeshStandardMaterial({color:0x273a49,metalness:.35,roughness:.35}));shop.position.y=6.5;showroom.add(shop);
const glass=new THREE.Mesh(new THREE.BoxGeometry(70,8,.5),new THREE.MeshBasicMaterial({color:0x86cce8}));glass.position.set(0,6.2,24.3);showroom.add(glass);
const sign=new THREE.Mesh(new THREE.BoxGeometry(52,2,.6),new THREE.MeshBasicMaterial({color:0xffc86d}));sign.position.set(0,12.4,24.6);showroom.add(sign);
const npcPositions=[[-280,140],[320,140],[-280,-140],[320,-140],[580,140]];
const npcNames=["MAYA · DRIFT","REX · STREET RACE","ISHA · DELIVERY","KABIR · TIME TRIAL","ZOYA · MOTOR CLUB"];
npcPositions.forEach(([x,z],i)=>{const g=new THREE.Group();const body=new THREE.Mesh(new THREE.CapsuleGeometry(1.1,2.4,3,7),new THREE.MeshStandardMaterial({color:[0xc95e66,0x5d8dc4,0x68a98b,0xb68bd0,0xd2a35f][i]}));body.position.y=2;g.add(body);const marker=new THREE.Mesh(new THREE.CylinderGeometry(2,2,.18,20),new THREE.MeshBasicMaterial({color:0xffca70}));marker.position.y=.12;g.add(marker);g.position.set(x,0,z);scene.add(g);});

// Player vehicle: entirely local geometry; no remote model or CDN dependency.
const car=new THREE.Group();scene.add(car);
const paint=new THREE.MeshPhysicalMaterial({color:0xc51e2b,metalness:.52,roughness:.25,clearcoat:.9});
const black=new THREE.MeshStandardMaterial({color:0x111820,roughness:.55});
const glassMat=new THREE.MeshPhysicalMaterial({color:0x173b50,metalness:.18,roughness:.12,transparent:true,opacity:.88});
const body=new THREE.Mesh(new THREE.BoxGeometry(2.15,.72,4.45),paint);body.position.y=.92;car.add(body);
const hood=new THREE.Mesh(new THREE.BoxGeometry(2.05,.28,1.1),paint);hood.position.set(0,1.27,1.42);car.add(hood);
const cabin=new THREE.Mesh(new THREE.BoxGeometry(1.62,.8,2.05),glassMat);cabin.position.set(0,1.62,-.12);car.add(cabin);
const roof=new THREE.Mesh(new THREE.BoxGeometry(1.68,.12,1.9),black);roof.position.set(0,2.05,-.15);car.add(roof);
const bumper=new THREE.Mesh(new THREE.BoxGeometry(2.2,.24,.25),black);bumper.position.set(0,.62,2.22);car.add(bumper);
const wheelGeo=new THREE.CylinderGeometry(.43,.43,.32,18);wheelGeo.rotateZ(Math.PI/2);
const wheelMat=new THREE.MeshStandardMaterial({color:0x101215,roughness:.9});
const wheels:THREE.Group[]=[];
for(const x of [-1.08,1.08])for(const z of [-1.45,1.45]){const pivot=new THREE.Group();pivot.position.set(x,.53,z);car.add(pivot);const wheel=new THREE.Mesh(wheelGeo,wheelMat);pivot.add(wheel);wheels.push(pivot);}
const headMat=new THREE.MeshBasicMaterial({color:0xfff1c7});
for(const x of [-.72,.72]){const lamp=new THREE.Mesh(new THREE.BoxGeometry(.42,.18,.08),headMat);lamp.position.set(x,1.02,2.25);car.add(lamp);}
const tailMat=new THREE.MeshBasicMaterial({color:0xff303a});
for(const x of [-.72,.72]){const lamp=new THREE.Mesh(new THREE.BoxGeometry(.42,.18,.08),tailMat);lamp.position.set(x,1.03,-2.25);car.add(lamp);}
car.position.set(0,0,24);

const keyState=new Set<string>();
const touchState=new Set<string>();
let speed=0,steer=0,yaw=0,camMode=0,brake=false,handbrake=false;
const maxSpeed=58,accel=25;
let cash=Number(localStorage.getItem("cmv-cash")||5000);
let selectedCar=Number(localStorage.getItem("cmv-car")||0);
const cars=[{name:"Redline R",price:0,color:0xc51e2b,power:1,grip:1},{name:"Silver GT",price:18000,color:0xb7c2cc,power:1.14,grip:1.08},{name:"Night Runner",price:32000,color:0x252b43,power:1.2,grip:1.12},{name:"Urban X",price:44000,color:0x6d8c72,power:1.08,grip:1.18},{name:"Track Beast",price:58000,color:0xe0a13a,power:1.32,grip:1.25},{name:"JDM Legend",price:72000,color:0x4b8bb7,power:1.25,grip:1.3}];
const owned=new Set<number>(JSON.parse(localStorage.getItem("cmv-owned")||"[0]"));
function applyCar(){paint.color.setHex(cars[selectedCar].color);}
applyCar();
function save(){localStorage.setItem("cmv-cash",String(cash));localStorage.setItem("cmv-car",String(selectedCar));localStorage.setItem("cmv-owned",JSON.stringify([...owned]));}
function toast(message:string){ui.toast.textContent=message;ui.toast.classList.add("show");window.setTimeout(()=>ui.toast.classList.remove("show"),2200);}
function showPanel(panel:HTMLElement|null){[ui.mapPanel,ui.garage,ui.missions,ui.settings].forEach(p=>p.hidden=true);if(panel)panel.hidden=false;}
function renderGarage(){ui.money.textContent="₹"+cash.toLocaleString("en-IN");ui.garageCars.innerHTML=cars.map((c,i)=>'<button class="car-choice '+(i===selectedCar?"active":"")+'" data-car="'+i+'"><span class="swatch" style="background:#'+c.color.toString(16).padStart(6,"0")+'"></span><b>'+c.name+'</b><small>'+(owned.has(i)?"OWNED":"₹"+c.price.toLocaleString("en-IN"))+'</small></button>').join("");}
ui.garageCars.addEventListener("click",e=>{const b=(e.target as HTMLElement).closest<HTMLButtonElement>("[data-car]");if(!b)return;const id=Number(b.dataset.car);if(owned.has(id)){selectedCar=id;applyCar();save();renderGarage();toast(cars[id].name+" selected");}else if(cash>=cars[id].price){cash-=cars[id].price;owned.add(id);selectedCar=id;applyCar();save();renderGarage();toast("Car purchased!");}else toast("Not enough cash. Complete missions first.");});
const missions=[{name:"First Drive",goal:700,reward:600},{name:"City Explorer",goal:2400,reward:1200},{name:"Long Haul",goal:6000,reward:2400},{name:"Speed Runner",goal:12000,reward:4500}];
let missionProgress=Number(localStorage.getItem("cmv-mission-progress")||0),missionIndex=Number(localStorage.getItem("cmv-mission-index")||0);
function renderMissions(){ui.missionList.innerHTML=missions.map((m,i)=>'<div class="mission '+(i===missionIndex?"current":"")+'"><b>'+m.name+'</b><span>'+(i<missionIndex?"COMPLETED":i===missionIndex?Math.floor(missionProgress)+" / "+m.goal+" m":"LOCKED")+'</span><small>Reward ₹'+m.reward.toLocaleString("en-IN")+'</small></div>').join("");}
function updateMission(distance:number){if(missionIndex>=missions.length)return;missionProgress+=distance;localStorage.setItem("cmv-mission-progress",String(missionProgress));const m=missions[missionIndex];if(missionProgress>=m.goal){cash+=m.reward;missionIndex++;missionProgress=0;localStorage.setItem("cmv-mission-progress","0");save();localStorage.setItem("cmv-mission-index",String(missionIndex));toast("Mission complete! ₹"+m.reward+" earned.");renderMissions();}}
function bindHold(el:HTMLElement,key:string){const down=(e:Event)=>{e.preventDefault();touchState.add(key);};const up=()=>touchState.delete(key);el.addEventListener("pointerdown",down);el.addEventListener("pointerup",up);el.addEventListener("pointercancel",up);el.addEventListener("pointerleave",up);}
document.querySelectorAll<HTMLElement>("[data-control]").forEach(el=>bindHold(el,el.dataset.control!));
addEventListener("keydown",e=>{keyState.add(e.code);if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space"].includes(e.code))e.preventDefault();if(e.code==="KeyC")camMode=(camMode+1)%2;if(e.code==="KeyR")resetCar();});
addEventListener("keyup",e=>keyState.delete(e.code));
function held(...keys:string[]){return keys.some(k=>keyState.has(k)||touchState.has(k));}
function resetCar(){speed=0;yaw=0;car.position.set(0,0,24);car.rotation.set(0,0,0);}
document.querySelector("#reset")!.addEventListener("click",resetCar);
document.querySelector("#camera")!.addEventListener("click",()=>{camMode=(camMode+1)%2;toast(camMode?"BONNET CAMERA":"CHASE CAMERA");});
document.querySelector("#map-button")!.addEventListener("click",()=>{showPanel(ui.mapPanel);drawMap(ui.mapCanvas,500);});
document.querySelector("#garage-button")!.addEventListener("click",()=>{renderGarage();showPanel(ui.garage);});
document.querySelector("#missions-button")!.addEventListener("click",()=>{renderMissions();showPanel(ui.missions);});
document.querySelector("#settings-button")!.addEventListener("click",()=>showPanel(ui.settings));
document.querySelectorAll<HTMLElement>("[data-close]").forEach(b=>b.addEventListener("click",()=>showPanel(null)));
function drawMap(canvas:HTMLCanvasElement,size:number){const c=canvas.getContext("2d")!;c.clearRect(0,0,size,size);c.fillStyle="#38543e";c.fillRect(0,0,size,size);const sc=size/3000;c.save();c.translate(size/2,size/2);c.fillStyle="#303941";roads.forEach(v=>{c.fillRect(-size/2,v*sc-4, size,8);c.fillRect(v*sc-4,-size/2,8,size);});c.fillStyle="#9aabb1";colliders.forEach(b=>c.fillRect(b.x*sc-b.w*sc/2,b.z*sc-b.d*sc/2,b.w*sc,b.d*sc));c.fillStyle="#ffcb72";c.fillRect(165*sc-4,190*sc-4,8,8);c.fillStyle="#ff5866";c.beginPath();c.arc(car.position.x*sc,car.position.z*sc,5,0,Math.PI*2);c.fill();c.restore();}
function intersectsBuilding(x:number,z:number){return colliders.some(b=>Math.abs(x-b.x)<b.w/2+1.8&&Math.abs(z-b.z)<b.d/2+2.2);}
const clock=new THREE.Clock();let lastFps=performance.now(),frames=0,lastDistance=0;
function frame(){
 requestAnimationFrame(frame);
 const dt=Math.min(clock.getDelta(),.04);
 const gas=held("ArrowUp","KeyW","gas"),reverse=held("ArrowDown","KeyS","reverse");
 brake=held("Space","brake");handbrake=held("ShiftLeft","drift");
 const left=held("ArrowLeft","KeyA","left"),right=held("ArrowRight","KeyD","right");
 const steerInput=(right?1:0)-(left?1:0);
 const power=cars[selectedCar].power;
 if(gas)speed+=accel*power*dt;
 if(reverse)speed-=accel*.7*dt;
 if(brake)speed*=Math.pow(.04,dt);
 else speed*=Math.pow(handbrake?.985:.994,dt);
 speed=clamp(speed,-20,maxSpeed*power);
 const speedFactor=clamp(Math.abs(speed)/8,0,1);
 steer=THREE.MathUtils.damp(steer,steerInput,7,dt);
 yaw+=steer*speedFactor*(handbrake?1.9:1.25)*Math.sign(speed)*dt;
 const oldX=car.position.x,oldZ=car.position.z;
 car.position.x+=Math.sin(yaw)*speed*dt;
 car.position.z+=Math.cos(yaw)*speed*dt;
 if(intersectsBuilding(car.position.x,car.position.z)){car.position.x=oldX;car.position.z=oldZ;speed*=-.16;}
 car.position.x=clamp(car.position.x,-1450,1450);car.position.z=clamp(car.position.z,-1450,1450);
 car.rotation.y=yaw;
 wheels.forEach((w,i)=>{w.rotation.y=i<2?steer*.42:0;w.children[0].rotation.x+=speed*dt*1.7;});
 const kmh=Math.round(Math.abs(speed)*3.6);ui.speed.textContent=String(kmh).padStart(3,"0");
 if(Math.abs(speed)>.1){const moved=Math.hypot(car.position.x-oldX,car.position.z-oldZ);updateMission(moved);}
 if(camMode===0){const offset=new THREE.Vector3(Math.sin(yaw)*-12,7,Math.cos(yaw)*-12);const target=car.position.clone().add(offset);camera.position.lerp(target,1-Math.pow(.001,dt));camera.lookAt(car.position.x,1.2,car.position.z);}
 else{const offset=new THREE.Vector3(0,3.0,1.0).applyAxisAngle(new THREE.Vector3(0,1,0),yaw);camera.position.copy(car.position).add(offset);camera.lookAt(car.position.x+Math.sin(yaw)*30,1.6,car.position.z+Math.cos(yaw)*30);}
 if(frames%12===0){drawMap(ui.map,160);}
 renderer.render(scene,camera);
 frames++;const now=performance.now();if(now-lastFps>1000){ui.fps.textContent="FPS "+Math.round(frames*1000/(now-lastFps));frames=0;lastFps=now;}
}
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));}
addEventListener("resize",resize);
renderer.domElement.addEventListener("webglcontextlost",e=>{e.preventDefault();toast("Graphics paused. Reload the game.");});
renderGarage();renderMissions();
ui.loadingText.textContent="WORLD READY";
ui.progress.style.width="100%";
requestAnimationFrame(()=>{ui.loading.classList.add("done");window.setTimeout(()=>ui.loading.remove(),500);});
frame();
