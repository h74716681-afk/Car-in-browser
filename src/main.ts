import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { SSAOPass } from "three/examples/jsm/postprocessing/SSAOPass.js";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import RAPIER from "@dimforge/rapier3d-compat";
import { ArcadeVehicleController } from "./arcadeVehicle.js";
import { isRoadCorridor } from "./worldPlacement.js";
import { createSeededRandom, getLodTier, quantizeAttributeValue, isOccludedByAabb } from "./worldRendering.js";
import { createProceduralSurfaceMaps, createProceduralAtlas } from "./proceduralMaterials.js";
import { getCameraShake } from "./cameraEffects.js";
import { EngineAudio } from "./audioEngine.js";
import { getGraphicsPreset } from "./graphicsSettings.js";
import "./style.css";

const mount=document.querySelector<HTMLDivElement>("#game")!;
const speedEl=document.querySelector<HTMLElement>("#speed")!;
const loading=document.querySelector<HTMLElement>("#loading")!;
const cameraButton=document.querySelector<HTMLButtonElement>("#camera")!;
const resetButton=document.querySelector<HTMLButtonElement>("#reset")!;
const settingsButton=document.querySelector<HTMLButtonElement>("#settings-button")!;
const settingsPanel=document.querySelector<HTMLElement>("#settings-panel")!;
const settingsClose=document.querySelector<HTMLButtonElement>("#settings-close")!;
const qualitySelect=document.querySelector<HTMLSelectElement>("#graphics-quality")!;
const fpsToggle=document.querySelector<HTMLInputElement>("#fps-toggle")!;
const shadowsToggle=document.querySelector<HTMLInputElement>("#shadows-toggle")!;
const fpsCounter=document.querySelector<HTMLElement>("#fps-counter")!;
async function boot(){
 await RAPIER.init();
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x9bbbd0);scene.fog=new THREE.FogExp2(0x9bbbd0,.00155);const volumetricFogUniforms={time:{value:0},density:{value:.45}};
 const camera=new THREE.PerspectiveCamera(68,innerWidth/innerHeight,.1,2400);
 const savedQuality=localStorage.getItem("motorverse-quality")||"high";const initialGraphics=getGraphicsPreset(savedQuality);const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:"high-performance"});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,initialGraphics.pixelRatio));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;mount.appendChild(renderer.domElement);const pmremGenerator=new THREE.PMREMGenerator(renderer);const environment=pmremGenerator.fromScene(new RoomEnvironment(),0.04).texture;scene.environment=environment;pmremGenerator.dispose();const composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));const ssaoPass=new SSAOPass(scene,camera,innerWidth,innerHeight);ssaoPass.kernelRadius=12;ssaoPass.minDistance=.005;ssaoPass.maxDistance=.12;composer.addPass(ssaoPass);const bloomPass=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),initialGraphics.bloom,.35,.88);composer.addPass(bloomPass);
 scene.add(new THREE.HemisphereLight(0xc8e5ff,0x435044,1.7)); const sun=new THREE.DirectionalLight(0xffedcf,3); sun.position.set(-100,150,70); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-300;sun.shadow.camera.right=300;sun.shadow.camera.top=300;sun.shadow.camera.bottom=-300;sun.shadow.camera.near=.1;sun.shadow.camera.far=650;sun.shadow.bias=-.00018;sun.shadow.normalBias=.035;scene.add(sun);
 const world=new RAPIER.World({x:0,y:-9.81,z:0}); world.timestep=1/240;
 const surfaceData=createProceduralSurfaceMaps(64,2026);const normalPixels=new Uint8Array(surfaceData.normal.length);normalPixels.set(surfaceData.normal);const roughnessPixels=new Uint8Array(surfaceData.roughness.length);roughnessPixels.set(surfaceData.roughness);const normalTexture=new THREE.DataTexture(normalPixels,surfaceData.size,surfaceData.size,THREE.RGBAFormat);normalTexture.wrapS=normalTexture.wrapT=THREE.RepeatWrapping;normalTexture.repeat.set(120,120);normalTexture.needsUpdate=true;const roughnessTexture=new THREE.DataTexture(roughnessPixels,surfaceData.size,surfaceData.size,THREE.RGBAFormat);roughnessTexture.wrapS=roughnessTexture.wrapT=THREE.RepeatWrapping;roughnessTexture.repeat.set(120,120);roughnessTexture.needsUpdate=true;const groundGeometry=new THREE.PlaneGeometry(3000,3000);groundGeometry.setAttribute("uv2",groundGeometry.attributes.uv);const groundMaterial=new THREE.MeshStandardMaterial({color:0x536451,roughness:.95,normalMap:normalTexture,roughnessMap:roughnessTexture,aoMap:roughnessTexture,aoMapIntensity:.28});groundMaterial.normalScale.set(.22,.22);const ground=new THREE.Mesh(groundGeometry,groundMaterial); ground.rotation.x=-Math.PI/2; ground.receiveShadow=true; scene.add(ground);
 const floor=world.createRigidBody(RAPIER.RigidBodyDesc.fixed()); world.createCollider(RAPIER.ColliderDesc.cuboid(1500,.2,1500).setTranslation(0,-.2,0),floor);
 const lakeGeometry=new THREE.PlaneGeometry(150,100);const lake=new Reflector(lakeGeometry,{clipBias:.003,textureWidth:initialGraphics.reflectionSize||128,textureHeight:initialGraphics.reflectionSize||128,color:0x668b9a});lake.rotation.x=-Math.PI/2;lake.position.set(445,.035,-420);scene.add(lake);
 function applyGraphicsSettings(name:string){const preset=getGraphicsPreset(name);renderer.setPixelRatio(preset.pixelRatio);renderer.setSize(innerWidth,innerHeight);composer.setPixelRatio(preset.pixelRatio);composer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=shadowsToggle.checked;sun.shadow.mapSize.set(Math.min(2048,preset.shadowMapSize),Math.min(2048,preset.shadowMapSize));if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}sun.shadow.radius=name==="extreme"?6:name==="ultra"?4:name==="high"?3:1;ssaoPass.enabled=preset.ambientOcclusion;bloomPass.enabled=preset.bloom>0;bloomPass.strength=preset.bloom;(scene.fog as THREE.FogExp2).density=preset.fogDensity;volumetricFogUniforms.density.value=preset.volumetricFog;const reflectionSize=Math.max(128,preset.reflectionSize);lake.visible=preset.reflectionSize>0;lake.getRenderTarget().setSize(reflectionSize,reflectionSize);qualitySelect.value=name;localStorage.setItem("motorverse-quality",name);}
 qualitySelect.value=savedQuality;applyGraphicsSettings(savedQuality);fpsCounter.hidden=!fpsToggle.checked;
 settingsButton.addEventListener("click",()=>{settingsPanel.hidden=!settingsPanel.hidden;});settingsClose.addEventListener("click",()=>{settingsPanel.hidden=true;});qualitySelect.addEventListener("change",()=>applyGraphicsSettings(qualitySelect.value));fpsToggle.addEventListener("change",()=>{fpsCounter.hidden=!fpsToggle.checked;localStorage.setItem("motorverse-fps",String(fpsToggle.checked));});shadowsToggle.addEventListener("change",()=>{renderer.shadowMap.enabled=shadowsToggle.checked;localStorage.setItem("motorverse-shadows",String(shadowsToggle.checked));});
 const caustics=new THREE.Mesh(new THREE.PlaneGeometry(150,100),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:{value:0}},vertexShader:`varying vec2 vUv;varying vec3 vWorld;void main(){vUv=uv;vec4 world=modelMatrix*vec4(position,1.0);vWorld=world.xyz;gl_Position=projectionMatrix*viewMatrix*world;}`,fragmentShader:`uniform float time;varying vec2 vUv;varying vec3 vWorld;void main(){float a=sin((vUv.x*19.0+sin(vUv.y*13.0+time)*0.8)*6.0);float b=sin((vUv.y*21.0+sin(vUv.x*11.0-time*0.7)*0.8)*6.0);float pattern=smoothstep(0.72,0.98,a*b);vec3 viewDir=normalize(cameraPosition-vWorld);float fresnel=pow(1.0-abs(dot(viewDir,vec3(0.0,1.0,0.0))),3.0);gl_FragColor=vec4(vec3(0.48,0.78,0.76),pattern*0.12+fresnel*0.08);}`}));caustics.rotation.x=-Math.PI/2;caustics.position.set(445,.045,-420);scene.add(caustics);caustics.visible=getGraphicsPreset(qualitySelect.value).reflectionSize>0;qualitySelect.addEventListener("change",()=>{caustics.visible=getGraphicsPreset(qualitySelect.value).reflectionSize>0;});
 const roadMat=new THREE.MeshStandardMaterial({color:0x242a30,roughness:.94,normalMap:normalTexture,roughnessMap:roughnessTexture});roadMat.normalScale.set(.08,.08); const shoulderMat=new THREE.MeshStandardMaterial({color:0x747a78,roughness:.96});const curbMat=new THREE.MeshStandardMaterial({color:0xc4c3b8,roughness:.85});const lineMat=new THREE.MeshStandardMaterial({color:0xe9e2c8,roughness:.7,emissive:0x16140b});const yellowLineMat=new THREE.MeshStandardMaterial({color:0xe7b83e,roughness:.72});
 const roadMarks:Array<{x:number;z:number;rotation:number}>=[];const roadEdges:Array<{x:number;z:number;rotation:number}>=[];function road(x:number,z:number,w:number,d:number){const horizontal=w>d;const shoulder=new THREE.Mesh(new THREE.BoxGeometry(w+7,.12,d+7),shoulderMat);shoulder.position.set(x,-.015,z);shoulder.receiveShadow=true;scene.add(shoulder);const m=new THREE.Mesh(new THREE.BoxGeometry(w,.14,d),roadMat);m.position.set(x,.035,z);m.receiveShadow=true;scene.add(m);const curbLength=horizontal?w:d;for(const side of [-1,1]){const curb=new THREE.Mesh(new THREE.BoxGeometry(horizontal?curbLength:.5,.24,horizontal?.5:curbLength),curbMat);curb.position.set(x+(horizontal?0:side*(w/2+1.6)),.13,z+(horizontal?side*(d/2+1.6):0));curb.castShadow=true;curb.receiveShadow=true;scene.add(curb);for(const offset of [-d/2+2,d/2-2])roadEdges.push({x:x+(horizontal?0:side*(w/2+2.4)),z:z+(horizontal?side*(d/2+2.4):0),rotation:horizontal?0:Math.PI/2});}const n=Math.floor((horizontal?w:d)/9);for(let i=-n/2;i<n/2;i++)roadMarks.push({x:x+(horizontal?i*9:0),z:z+(horizontal?0:i*9),rotation:horizontal?0:Math.PI/2});}
 for(const lane of [-900,-600,-300,0,300,600,900]){road(0,lane,1900,lane===0?24:20);road(lane,0,lane===0?24:20,1900);}road(0,110,900,18);road(0,-110,900,18);road(110,0,18,900);road(-110,0,18,900);const roadEdgeBatch=new THREE.InstancedMesh(new THREE.BoxGeometry(1900,.018,.16),yellowLineMat,roadEdges.length);const edgeDummy=new THREE.Object3D();roadEdges.forEach((mark,i)=>{edgeDummy.position.set(mark.x,.12,mark.z);edgeDummy.rotation.y=mark.rotation;edgeDummy.updateMatrix();roadEdgeBatch.setMatrixAt(i,edgeDummy.matrix);});roadEdgeBatch.instanceMatrix.needsUpdate=true;scene.add(roadEdgeBatch);const roadMarkBatch=new THREE.InstancedMesh(new THREE.BoxGeometry(4,.025,.16),lineMat,roadMarks.length);const roadMarkDummy=new THREE.Object3D();roadMarks.forEach((mark,i)=>{roadMarkDummy.position.set(mark.x,.07,mark.z);roadMarkDummy.rotation.y=mark.rotation;roadMarkDummy.updateMatrix();roadMarkBatch.setMatrixAt(i,roadMarkDummy.matrix);});roadMarkBatch.instanceMatrix.needsUpdate=true;scene.add(roadMarkBatch);
 // Keep procedural props outside every road corridor, not just the central intersection.
 
 const random=createSeededRandom(20261227);
 const mats=[0x65727d,0x89939a,0x3d5668,0x9b8d7b,0x4c5961].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.8}));const atlasData=createProceduralAtlas(128,4,20261227);const atlasPixels=new Uint8Array(atlasData.pixels.length);atlasPixels.set(atlasData.pixels);const atlasTexture=new THREE.DataTexture(atlasPixels,atlasData.size,atlasData.size,THREE.RGBAFormat);atlasTexture.colorSpace=THREE.SRGBColorSpace;atlasTexture.needsUpdate=true;mats.forEach((material,index)=>{const tile=atlasTexture.clone();tile.offset.set((index%atlasData.tiles)/atlasData.tiles,Math.floor(index/atlasData.tiles)/atlasData.tiles);tile.repeat.set(1/atlasData.tiles,1/atlasData.tiles);tile.needsUpdate=true;material.map=tile;material.needsUpdate=true;});
 const buildingGroups=mats.map(()=>[] as Array<{x:number;z:number;h:number;w:number;d:number}>);const buildingOccluders:Array<{x:number;y:number;z:number;width:number;height:number;depth:number}>=[];
 for(let x=-1050;x<=1050;x+=72)for(let z=-1050;z<=1050;z+=72){if(Math.abs(x)<145&&Math.abs(z)<145||isRoadCorridor(x,z,22)||random()<.22)continue;const h=14+random()*72;const width=20+random()*19;const depth=20+random()*19;const materialIndex=Math.floor(random()*mats.length);buildingGroups[materialIndex].push({x,z,h,w:width,d:depth});buildingOccluders.push({x,y:0,z,width,height:h,depth});const obstacle=world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x,h/2,z));world.createCollider(RAPIER.ColliderDesc.cuboid(width/2,h/2,depth/2).setFriction(.9),obstacle);}
 const quantizeGeometry=(geometry:THREE.BufferGeometry)=>{const position=geometry.getAttribute("position") as THREE.BufferAttribute;for(let i=0;i<position.count;i++)position.setXYZ(i,quantizeAttributeValue(position.getX(i)),quantizeAttributeValue(position.getY(i)),quantizeAttributeValue(position.getZ(i)));position.needsUpdate=true;geometry.computeVertexNormals();};
 const unitBuilding=new THREE.BoxGeometry(1,1,1);quantizeGeometry(unitBuilding);const buildingDummy=new THREE.Object3D();
 buildingGroups.forEach((items,index)=>{if(!items.length)return;const batch=new THREE.InstancedMesh(unitBuilding,mats[index],items.length);items.forEach((item,i)=>{buildingDummy.position.set(item.x,item.h/2,item.z);buildingDummy.scale.set(item.w,item.h,item.d);buildingDummy.updateMatrix();batch.setMatrixAt(i,buildingDummy.matrix);});batch.instanceMatrix.needsUpdate=true;batch.castShadow=true;batch.receiveShadow=true;scene.add(batch);});
 // Baked facade detail: framed glass windows, roof parapets and rooftop HVAC units.
 const windowFrames:THREE.Matrix4[]=[];const windowGlass:THREE.Matrix4[]=[];const roofMatrices:THREE.Matrix4[]=[];const hvacMatrices:THREE.Matrix4[]=[];const facadeDummy=new THREE.Object3D();
 for(const group of buildingGroups)for(const building of group){
   facadeDummy.position.set(building.x,building.h+.32,building.z);facadeDummy.rotation.set(0,0,0);facadeDummy.scale.set(building.w+1,.64,building.d+1);facadeDummy.updateMatrix();roofMatrices.push(facadeDummy.matrix.clone());
   const floors=Math.max(2,Math.floor(building.h/4.2));const addWindow=(x:number,y:number,z:number,rotation:number)=>{facadeDummy.position.set(x,y,z);facadeDummy.rotation.set(0,rotation,0);facadeDummy.scale.set(1,1,1);facadeDummy.updateMatrix();windowFrames.push(facadeDummy.matrix.clone());const offset=new THREE.Vector3(0,0,rotation===0?.085:0).applyAxisAngle(new THREE.Vector3(0,1,0),rotation);facadeDummy.position.set(x+offset.x,y,z+offset.z);facadeDummy.scale.set(1,1,1);facadeDummy.updateMatrix();windowGlass.push(facadeDummy.matrix.clone());};
   for(let floor=0;floor<floors;floor++){const y=2.4+floor*3.8;if(y>building.h-1.4)continue;for(let x=-building.w/2+3;x<building.w/2-1;x+=4.5){addWindow(building.x+x,y,building.z+building.d/2+.07,0);addWindow(building.x+x,y,building.z-building.d/2-.07,Math.PI);}for(let z=-building.d/2+3;z<building.d/2-1;z+=4.5){addWindow(building.x+building.w/2+.07,y,building.z+z,Math.PI/2);addWindow(building.x-building.w/2-.07,y,building.z+z,-Math.PI/2);}}
   if(random()>.38){facadeDummy.position.set(building.x+(random()-.5)*building.w*.35,building.h+.9,building.z+(random()-.5)*building.d*.35);facadeDummy.scale.set(2.2,1.2,2.2);facadeDummy.rotation.set(0,0,0);facadeDummy.updateMatrix();hvacMatrices.push(facadeDummy.matrix.clone());}
 }
 const frameBatch=new THREE.InstancedMesh(new THREE.BoxGeometry(2.2,1.8,.12),new THREE.MeshStandardMaterial({color:0x26323b,metalness:.65,roughness:.42}),windowFrames.length);windowFrames.forEach((matrix,i)=>frameBatch.setMatrixAt(i,matrix));frameBatch.instanceMatrix.needsUpdate=true;frameBatch.castShadow=true;scene.add(frameBatch);
 const glassBatch=new THREE.InstancedMesh(new THREE.BoxGeometry(1.86,1.46,.07),new THREE.MeshPhysicalMaterial({color:0x5b8b9e,metalness:.38,roughness:.19,clearcoat:.8,emissive:0x102c3a,emissiveIntensity:.12}),windowGlass.length);windowGlass.forEach((matrix,i)=>glassBatch.setMatrixAt(i,matrix));glassBatch.instanceMatrix.needsUpdate=true;scene.add(glassBatch);
 const roofBatch=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:0x424d55,roughness:.8}),roofMatrices.length);roofMatrices.forEach((matrix,i)=>roofBatch.setMatrixAt(i,matrix));roofBatch.instanceMatrix.needsUpdate=true;roofBatch.castShadow=true;scene.add(roofBatch);
 const hvacBatch=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:0x78858b,metalness:.45,roughness:.62}),hvacMatrices.length);hvacMatrices.forEach((matrix,i)=>hvacBatch.setMatrixAt(i,matrix));hvacBatch.instanceMatrix.needsUpdate=true;scene.add(hvacBatch);
 const treeMat=new THREE.MeshPhysicalMaterial({color:0x28543b,roughness:.82,transmission:.08,ior:1.33,thickness:.35,attenuationColor:new THREE.Color(0x477b3d),attenuationDistance:5});const trunkMat=new THREE.MeshStandardMaterial({color:0x574333});
 const trunkGeometry=new THREE.CylinderGeometry(.3,.45,3,6);const canopyGeometry=new THREE.SphereGeometry(2.8,7,6);quantizeGeometry(trunkGeometry);quantizeGeometry(canopyGeometry);const trunkBatch=new THREE.InstancedMesh(trunkGeometry,trunkMat,850);const canopyBatch=new THREE.InstancedMesh(canopyGeometry,treeMat,850);const treeDummy=new THREE.Object3D();const treePositions:Array<{x:number;z:number}>=[];let treeCount=0;
 for(let i=0;i<850;i++){const x=(random()-.5)*2700,z=(random()-.5)*2700;if((Math.abs(x)<170&&Math.abs(z)<170)||isRoadCorridor(x,z,19))continue;treeDummy.position.set(x,1.5,z);treeDummy.scale.set(1,1,1);treeDummy.updateMatrix();trunkBatch.setMatrixAt(treeCount,treeDummy.matrix);treeDummy.position.set(x,4,z);treeDummy.scale.set(1,1,1);treeDummy.updateMatrix();canopyBatch.setMatrixAt(treeCount,treeDummy.matrix);treePositions.push({x,z});treeCount++;const trunkBody=world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x,1.5,z));world.createCollider(RAPIER.ColliderDesc.cylinder(1.5,.45).setFriction(.85),trunkBody);}
 trunkBatch.count=treeCount;canopyBatch.count=treeCount;trunkBatch.instanceMatrix.needsUpdate=true;canopyBatch.instanceMatrix.needsUpdate=true;trunkBatch.castShadow=true;canopyBatch.castShadow=true;scene.add(trunkBatch,canopyBatch);
 const treeShape=new THREE.Shape();treeShape.moveTo(0,1);treeShape.lineTo(-.58,.48);treeShape.lineTo(-.25,.48);treeShape.lineTo(-.82,.12);treeShape.lineTo(-.32,.12);treeShape.lineTo(-.95,-.2);treeShape.lineTo(.95,-.2);treeShape.lineTo(.32,.12);treeShape.lineTo(.82,.12);treeShape.lineTo(.25,.48);treeShape.lineTo(.58,.48);treeShape.closePath();
 const impostorBatch=new THREE.InstancedMesh(new THREE.ShapeGeometry(treeShape),new THREE.MeshBasicMaterial({color:0x28543b,side:THREE.DoubleSide}),850);impostorBatch.count=treeCount;scene.add(impostorBatch);
 const lodDummy=new THREE.Object3D();const hiddenScale=new THREE.Vector3(0,0,0);let lastLodUpdate=0;
 function updateTreeLod(now:number,quality:string){if(now-lastLodUpdate<350)return;lastLodUpdate=now;const origin={x:camera.position.x,y:camera.position.y,z:camera.position.z};for(let i=0;i<treeCount;i++){const p=treePositions[i];const dx=camera.position.x-p.x,dz=camera.position.z-p.z;const distance=Math.hypot(dx,dz);const far=getLodTier(distance,quality as "low"|"medium"|"high"|"ultra"|"extreme")===2;const blocked=far&&isOccludedByAabb(origin,{x:p.x,y:3.5,z:p.z},buildingOccluders);const showFull=!far&&!blocked;lodDummy.rotation.set(0,0,0);lodDummy.position.set(p.x,1.5,p.z);lodDummy.scale.copy(showFull?new THREE.Vector3(1,1,1):hiddenScale);lodDummy.updateMatrix();trunkBatch.setMatrixAt(i,lodDummy.matrix);lodDummy.position.set(p.x,4,p.z);lodDummy.updateMatrix();canopyBatch.setMatrixAt(i,lodDummy.matrix);const showBillboard=far&&distance<850&&!blocked;lodDummy.position.set(p.x,3.5,p.z);lodDummy.rotation.set(0,Math.atan2(camera.position.x-p.x,camera.position.z-p.z),0);lodDummy.scale.set(showBillboard?8:0,showBillboard?9:0,1);lodDummy.updateMatrix();impostorBatch.setMatrixAt(i,lodDummy.matrix);}trunkBatch.instanceMatrix.needsUpdate=true;canopyBatch.instanceMatrix.needsUpdate=true;impostorBatch.instanceMatrix.needsUpdate=true;}
 const car=new THREE.Group();scene.add(car);
 const smokeMaterial=new THREE.MeshBasicMaterial({color:0x858b90,transparent:true,opacity:.24,depthWrite:false});const smokeBatch=new THREE.InstancedMesh(new THREE.SphereGeometry(.28,6,5),smokeMaterial,32);smokeBatch.frustumCulled=false;scene.add(smokeBatch);const smokePool=Array.from({length:32},()=>({position:new THREE.Vector3(),life:0}));const smokeDummy=new THREE.Object3D();const smokeLocal=new THREE.Vector3();let smokeCursor=0,smokeTimer=0;
 function updateSmoke(dt:number,drifting:boolean){smokeTimer+=dt;if(drifting&&smokeTimer>.085){smokeTimer=0;for(const side of [-.82,.82]){const particle=smokePool[smokeCursor];smokeCursor=(smokeCursor+1)%smokePool.length;smokeLocal.set(side,.35,-1.72).applyQuaternion(car.quaternion);particle.position.copy(car.position).add(smokeLocal);particle.life=1;}}for(let i=0;i<smokePool.length;i++){const particle=smokePool[i];particle.life=Math.max(0,particle.life-dt*.72);smokeDummy.position.copy(particle.position);const scale=particle.life*1.8;smokeDummy.scale.setScalar(scale);smokeDummy.updateMatrix();smokeBatch.setMatrixAt(i,smokeDummy.matrix);}smokeBatch.instanceMatrix.needsUpdate=true;}
 const paint=new THREE.MeshPhysicalMaterial({color:0xb81724,metalness:.72,roughness:.22,clearcoat:1,clearcoatRoughness:.08,envMapIntensity:1.7});const dark=new THREE.MeshStandardMaterial({color:0x101820,metalness:.35,roughness:.72});const glass=new THREE.MeshPhysicalMaterial({color:0x183849,metalness:.32,roughness:.08,clearcoat:1,clearcoatRoughness:.025,envMapIntensity:1.8});const bodyShape=new THREE.Shape();bodyShape.moveTo(-.62,-2.2);bodyShape.lineTo(.62,-2.2);bodyShape.lineTo(.92,-1.55);bodyShape.lineTo(1.02,-.75);bodyShape.lineTo(1.02,1.35);bodyShape.lineTo(.82,2.05);bodyShape.lineTo(-.82,2.05);bodyShape.lineTo(-1.02,1.35);bodyShape.lineTo(-1.02,-.75);bodyShape.lineTo(-.92,-1.55);bodyShape.closePath();const bodyGeometry=new THREE.ExtrudeGeometry(bodyShape,{depth:.55,bevelEnabled:true,bevelSegments:4,steps:1,bevelSize:.075,bevelThickness:.07});bodyGeometry.rotateX(Math.PI/2);bodyGeometry.computeVertexNormals();const body=new THREE.Mesh(bodyGeometry,paint);body.position.y=1.04;body.castShadow=true;body.receiveShadow=true;car.add(body);const cabinShape=new THREE.Shape();cabinShape.moveTo(-.77,0);cabinShape.lineTo(.77,0);cabinShape.lineTo(.67,.34);cabinShape.lineTo(.49,.72);cabinShape.lineTo(-.49,.72);cabinShape.lineTo(-.69,.34);cabinShape.closePath();const cabinGeometry=new THREE.ExtrudeGeometry(cabinShape,{depth:1.52,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.035,bevelThickness:.035});const cabin=new THREE.Mesh(cabinGeometry,glass);cabin.position.set(0,1.02,-.94);cabin.castShadow=true;car.add(cabin);const pillarMat=new THREE.MeshStandardMaterial({color:0x111a22,metalness:.65,roughness:.3});for(const side of [-1,1]){const pillar=new THREE.Mesh(new THREE.BoxGeometry(.075,.72,.09),pillarMat);pillar.position.set(side*.68,1.38,.36);pillar.rotation.x=-.25;car.add(pillar);const rearPillar=new THREE.Mesh(new THREE.BoxGeometry(.075,.65,.09),pillarMat);rearPillar.position.set(side*.57,1.35,-.83);rearPillar.rotation.x=.28;car.add(rearPillar);const sill=new THREE.Mesh(new THREE.BoxGeometry(.12,.18,2.1),trimMat);sill.position.set(side*.98,.52,-.12);car.add(sill);const doorLine=new THREE.Mesh(new THREE.BoxGeometry(.018,.34,1.12),pillarMat);doorLine.position.set(side*1.015,.78,-.12);car.add(doorLine);const handle=new THREE.Mesh(new THREE.BoxGeometry(.16,.035,.045),rimMat);handle.position.set(side*1.025,.94,-.28);car.add(handle);}const wheelGeo=new THREE.CylinderGeometry(.46,.46,.31,32);wheelGeo.rotateZ(Math.PI/2);const wheels:THREE.Mesh[]=[];const steeringPivots:THREE.Group[]=[];for(const x of [-1.12,1.12])for(const z of [-1.35,1.35]){const pivot=new THREE.Group();pivot.position.set(x,0,z);car.add(pivot);steeringPivots.push(pivot);const w=new THREE.Mesh(wheelGeo,dark);pivot.add(w);wheels.push(w);}
 const rimMat=new THREE.MeshStandardMaterial({color:0xb8c2ca,metalness:.85,roughness:.25});
 for(const w of wheels){const rim=new THREE.Mesh(new THREE.CylinderGeometry(.285,.285,.325,32),rimMat);rim.rotation.z=Math.PI/2;w.add(rim);const hub=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,.34,20),new THREE.MeshStandardMaterial({color:0x303941,metalness:.9,roughness:.22}));hub.rotation.z=Math.PI/2;w.add(hub);const spokeMat=new THREE.MeshStandardMaterial({color:0xd4dbe0,metalness:.9,roughness:.2});for(let spoke=0;spoke<10;spoke++){const bar=new THREE.Mesh(new THREE.BoxGeometry(.035,.255,.045),spokeMat);bar.position.set(0,Math.sin(spoke*Math.PI/5)*.14,Math.cos(spoke*Math.PI/5)*.14);bar.rotation.x=spoke*Math.PI/5;w.add(bar);}const brake=new THREE.Mesh(new THREE.CylinderGeometry(.235,.235,.035,28),new THREE.MeshStandardMaterial({color:0x606a72,metalness:.8,roughness:.35}));brake.rotation.z=Math.PI/2;brake.position.x=.02;w.add(brake);const caliper=new THREE.Mesh(new THREE.BoxGeometry(.11,.19,.13),new THREE.MeshStandardMaterial({color:0xb62925,metalness:.35,roughness:.5}));caliper.position.set(.17,.15,0);w.add(caliper);const sidewall=new THREE.Mesh(new THREE.TorusGeometry(.355,.035,8,32),dark);sidewall.rotation.y=Math.PI/2;w.add(sidewall);for(let tread=0;tread<24;tread++){const stripe=new THREE.Mesh(new THREE.BoxGeometry(.018,.018,.09),dark);stripe.position.set(0,.455*Math.sin(tread*Math.PI/12),.455*Math.cos(tread*Math.PI/12));w.add(stripe);}}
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
 const rb=world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(0,.45,12).setLinearDamping(.12).setAngularDamping(2.6).setCcdEnabled(true));rb.setAdditionalMass(1150,true);world.createCollider(RAPIER.ColliderDesc.cuboid(1.02,.52,2.02).setTranslation(0,.12,0).setFriction(1.05).setRestitution(.01),rb);
 const keys=new Set<string>();
 const preventCodes=new Set(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space","ShiftLeft","ShiftRight"]);
 function resetCar(){rb.setTranslation({x:0,y:.45,z:12},true);rb.setRotation({x:0,y:0,z:0,w:1},true);rb.setLinvel({x:0,y:0,z:0},true);rb.setAngvel({x:0,y:0,z:0},true);vehicle.reset();driveSpeed=0;steeringAngle=0;visualPitch=0;visualRoll=0;keys.clear();}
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
 const forward=new THREE.Vector3(),velocity=new THREE.Vector3(),target=new THREE.Vector3(),look=new THREE.Vector3();
 const audio=new EngineAudio();addEventListener("pointerdown",()=>void audio.unlock(),{once:true});addEventListener("keydown",()=>void audio.unlock(),{once:true});addEventListener("pagehide",()=>audio.dispose(),{once:true});
 const clock=new THREE.Clock();
 const savedFps=localStorage.getItem("motorverse-fps");if(savedFps!==null)fpsToggle.checked=savedFps==="true";fpsCounter.hidden=!fpsToggle.checked;const savedShadows=localStorage.getItem("motorverse-shadows");if(savedShadows!==null)shadowsToggle.checked=savedShadows==="true";renderer.shadowMap.enabled=shadowsToggle.checked;
 let fpsFrames=0,fpsLast=performance.now();
 let physicsAccumulator=0;
 const physicsStep=1/240;
 let driveSpeed=0;
 let steeringAngle=0;
 const vehicle=new ArcadeVehicleController(world,rb);
 let visualPitch=0;
 let visualRoll=0;
 function animate(){
   requestAnimationFrame(animate);
   fpsFrames++;const fpsNow=performance.now();if(fpsNow-fpsLast>=500){if(!fpsCounter.hidden)fpsCounter.textContent="FPS: "+Math.round(fpsFrames*1000/(fpsNow-fpsLast));fpsFrames=0;fpsLast=fpsNow;}
   const dt=Math.min(clock.getDelta(),.033);
   const throttle=(keys.has("ArrowUp")||keys.has("KeyW")?1:0)-(keys.has("ArrowDown")||keys.has("KeyS")?1:0);
   const steer=(keys.has("ArrowLeft")||keys.has("KeyA")?1:0)-(keys.has("ArrowRight")||keys.has("KeyD")?1:0);
   const braking=keys.has("Space");
   const handbrake=keys.has("ShiftLeft")||keys.has("ShiftRight");
   physicsAccumulator+=dt;
   const input={throttle,steering:steer,brake:braking,handbrake};
   while(physicsAccumulator>=physicsStep){
     rb.resetForces(true);rb.resetTorques(true);
     vehicle.step(input,physicsStep);
     world.step();physicsAccumulator-=physicsStep;
   }
   const p=rb.translation(),r=rb.rotation(),resolved=rb.linvel();
   velocity.set(resolved.x,0,resolved.z);
   forward.set(0,0,1).applyQuaternion(new THREE.Quaternion(r.x,r.y,r.z,r.w));
   driveSpeed=velocity.dot(forward);
   if(p.y< -5)resetCar();
   car.position.set(p.x,p.y,p.z);
   car.quaternion.set(r.x,r.y,r.z,r.w);
   updateSmoke(dt,handbrake&&Math.abs(steer)>0);
   steeringAngle=(vehicle.wheels[0].steering+vehicle.wheels[1].steering)*.5;
   wheels.forEach((w,i)=>{w.rotation.x=vehicle.wheels[[2,0,3,1][i]].spin;});
   steeringPivots.forEach((pivot,i)=>{const wheel=vehicle.wheels[[2,0,3,1][i]];pivot.position.y=-wheel.compression;pivot.rotation.y=wheel.steering;});
   tailLamps.forEach(l=>{(l.material as THREE.MeshStandardMaterial).emissiveIntensity=(braking||handbrake)?3:0.45;});
   const speedKmh=Math.abs(driveSpeed)*3.6;speedEl.textContent=String(Math.round(speedKmh)).padStart(3,"0");
   audio.update(speedKmh,Math.max(0,throttle),handbrake&&Math.abs(steer)>0);
   target.set(0,mode?2.15:5.3,mode?1:-10.5).applyQuaternion(car.quaternion).add(car.position);
   camera.position.lerp(target,mode?.24:1-Math.pow(.003,dt));
   const shake=getCameraShake(speedKmh,handbrake&&Math.abs(steer)>0,clock.elapsedTime);camera.position.x+=shake.x;camera.position.y+=shake.y;camera.position.z+=shake.z;
   look.copy(car.position).add(mode?forward.clone().multiplyScalar(18):new THREE.Vector3(0,1.1,0));
   camera.lookAt(look);
   updateTreeLod(performance.now(),qualitySelect.value);
   (caustics.material as THREE.ShaderMaterial).uniforms.time.value=clock.elapsedTime;volumetricFogUniforms.time.value=clock.elapsedTime;
   composer.render();
 }
 function installVolumetricFog(){const patched=new Set<THREE.Material>();scene.traverse(object=>{const mesh=object as THREE.Mesh;if(!mesh.isMesh)return;const materials=Array.isArray(mesh.material)?mesh.material:[mesh.material];for(const material of materials){const mat=material as THREE.Material & {isMeshStandardMaterial?:boolean;isMeshBasicMaterial?:boolean};if(patched.has(material)||!mat.isMeshStandardMaterial)continue;patched.add(material);const previous=material.onBeforeCompile;material.onBeforeCompile=(shader,activeRenderer)=>{previous.call(material,shader,activeRenderer);if(!shader.fragmentShader.includes("#include <fog_fragment>"))return;shader.uniforms.uFogTime=volumetricFogUniforms.time;shader.uniforms.uFogDensity=volumetricFogUniforms.density;shader.fragmentShader=shader.fragmentShader.replace("void main() {","uniform float uFogTime;uniform float uFogDensity;\nvoid main() {");shader.fragmentShader=shader.fragmentShader.replace("#include <fog_fragment>",`#include <fog_fragment>
#ifdef USE_FOG
float fogAccum = 0.0;
for (int fogStep = 0; fogStep < 8; fogStep++) {
  float marchT = (float(fogStep) + 0.5) / 8.0;
  vec3 fogPoint = vViewPosition * marchT;
  float n1 = sin(fogPoint.x * 0.025 + uFogTime * 0.07);
  float n2 = sin(fogPoint.z * 0.021 - uFogTime * 0.05);
  float n3 = sin(fogPoint.y * 0.04 + uFogTime * 0.03);
  fogAccum += max(0.12, 0.58 + n1 * n2 * n3 * 0.42);
}
float raymarchedFog = 1.0 - exp(-fogAccum * uFogDensity * 0.035);
gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, clamp(raymarchedFog, 0.0, 0.32));
#endif
`);};material.customProgramCacheKey=()=> "motorverse-volumetric-fog-v1";material.needsUpdate=true;}});}
 installVolumetricFog();
 animate();
 loading.remove();
 addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);composer.setSize(innerWidth,innerHeight);ssaoPass.setSize(innerWidth,innerHeight);});
}
boot().catch(e=>{console.error(e);loading.textContent="GAME FAILED TO START";});
