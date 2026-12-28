import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { SSAOPass } from "three/examples/jsm/postprocessing/SSAOPass.js";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Sky } from "three/examples/jsm/objects/Sky.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Group as TweenGroup, Tween, Easing } from "@tweenjs/tween.js";
import RAPIER from "@dimforge/rapier3d-compat";
import { ArcadeVehicleController } from "./arcadeVehicle.js";
import { isRoadCorridor } from "./worldPlacement.js";
import { createSeededRandom, getLodTier, quantizeAttributeValue, isOccludedByAabb } from "./worldRendering.js";
import { getChunkKey, isChunkWithinRenderDistance, getChunkLodTier } from "./worldStreaming.js";
import { poissonDiskSample, solveTwoBoneIK, sampleCatmullRom } from "./advancedWorld.js";
import { createProceduralSurfaceMaps, createProceduralAtlas } from "./proceduralMaterials.js";
import { getCameraShake } from "./cameraEffects.js";
import { EngineAudio } from "./audioEngine.js";
import { getGraphicsPreset, getAdaptiveQuality } from "./graphicsSettings.js";
import { CAR_CATALOG, MISSIONS, createCareerState, getCurrentMission, tickCareer, acceptMission, claimMission, buyCar, sellCar, selectCar } from "./career.js";
import "./style.css";

const mount=document.querySelector<HTMLDivElement>("#game")!;
const speedEl=document.querySelector<HTMLElement>("#speed")!;
const loading=document.querySelector<HTMLElement>("#loading")!;
const loadingStage=document.querySelector<HTMLElement>("#loading-stage")!;
const loadingDetail=document.querySelector<HTMLElement>("#loading-detail")!;
const loadingPercent=document.querySelector<HTMLElement>("#loading-percent")!;
const loadingFill=document.querySelector<HTMLElement>("#loading-fill")!;
const streamStatus=document.querySelector<HTMLElement>("#world-stream-status")!;
async function setLoadingStage(percent:number,title:string,detail:string){loadingStage.textContent=title;loadingDetail.textContent=detail;loadingPercent.textContent=Math.round(percent)+"%";loadingFill.style.width=percent+"%";await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()));}
const cameraButton=document.querySelector<HTMLButtonElement>("#camera")!;
const resetButton=document.querySelector<HTMLButtonElement>("#reset")!;
const settingsButton=document.querySelector<HTMLButtonElement>("#settings-button")!;
const settingsPanel=document.querySelector<HTMLElement>("#settings-panel")!;
const settingsClose=document.querySelector<HTMLButtonElement>("#settings-close")!;
const qualitySelect=document.querySelector<HTMLSelectElement>("#graphics-quality")!;
const fpsToggle=document.querySelector<HTMLInputElement>("#fps-toggle")!;
const shadowsToggle=document.querySelector<HTMLInputElement>("#shadows-toggle")!;
const fpsCounter=document.querySelector<HTMLElement>("#fps-counter")!;
const minimap=document.querySelector<HTMLCanvasElement>("#minimap")!;
const mapContext=minimap.getContext("2d")!;
const mapButton=document.querySelector<HTMLButtonElement>("#map-button")!;
const mapPanel=document.querySelector<HTMLElement>("#world-map-panel")!;
const worldMap=document.querySelector<HTMLCanvasElement>("#world-map")!;
const worldMapContext=worldMap.getContext("2d")!;
const mapClose=document.querySelector<HTMLButtonElement>("#map-close")!;
const interactionButton=document.querySelector<HTMLButtonElement>("#world-interaction")!;
const dealershipPanel=document.querySelector<HTMLElement>("#dealership-panel")!;
const dealershipClose=document.querySelector<HTMLButtonElement>("#dealership-close")!;
const dealershipCars=document.querySelector<HTMLElement>("#dealership-cars")!;
const dealerMoney=document.querySelector<HTMLElement>("#dealer-money")!;
const missionPanel=document.querySelector<HTMLElement>("#mission-panel")!;
const missionClose=document.querySelector<HTMLButtonElement>("#mission-close")!;
const missionContactName=document.querySelector<HTMLElement>("#mission-contact-name")!;
const missionContactRole=document.querySelector<HTMLElement>("#mission-contact-role")!;
const missionContactIntro=document.querySelector<HTMLElement>("#mission-contact-intro")!;
const missionContactStatus=document.querySelector<HTMLElement>("#mission-contact-status")!;
const contactReward=document.querySelector<HTMLElement>("#contact-reward")!;
const renderDistanceInput=document.querySelector<HTMLInputElement>("#render-distance")!;
const renderDistanceValue=document.querySelector<HTMLOutputElement>("#render-distance-value")!;
const careerButton=document.querySelector<HTMLButtonElement>("#career-button")!;
const careerPanel=document.querySelector<HTMLElement>("#career-panel")!;
const careerClose=document.querySelector<HTMLButtonElement>("#career-close")!;
const careerMoney=document.querySelector<HTMLElement>("#career-money")!;
const missionCount=document.querySelector<HTMLElement>("#mission-count")!;
const missionTitle=document.querySelector<HTMLElement>("#mission-title")!;
const missionDescription=document.querySelector<HTMLElement>("#mission-description")!;
const missionProgress=document.querySelector<HTMLElement>("#mission-progress")!;
const missionProgressBar=document.querySelector<HTMLElement>("#mission-progress-bar")!;
const missionReward=document.querySelector<HTMLElement>("#mission-reward")!;
const missionClaimButton=document.querySelector<HTMLButtonElement>("#mission-claim")!;
const garageSelect=document.querySelector<HTMLSelectElement>("#garage-select")!;
const carBuyButton=document.querySelector<HTMLButtonElement>("#car-buy")!;
const carSellButton=document.querySelector<HTMLButtonElement>("#car-sell")!;
const garageStatus=document.querySelector<HTMLElement>("#garage-status")!;
const garageCarInfo=document.querySelector<HTMLElement>("#garage-car-info")!;
const careerCompleted=document.querySelector<HTMLElement>("#career-completed")!;
const careerDistance=document.querySelector<HTMLElement>("#career-distance")!;
const careerBestSpeed=document.querySelector<HTMLElement>("#career-best-speed")!;
const careerMissionStatus=document.querySelector<HTMLElement>("#career-mission-status")!;
const missionGivers=[{name:"MAYA",role:"DRIFT SPECIALIST",x:-280,z:140,description:"Maya runs the west-side drift crew. Bring clean slides and controlled speed."},{name:"REX",role:"STREET RACE ORGANISER",x:320,z:140,description:"Rex knows every fast road in the city. His jobs test speed and control."},{name:"ISHA",role:"DELIVERY CONTRACTOR",x:-280,z:-140,description:"Isha pays for long-distance driving and reliable deliveries."},{name:"KABIR",role:"TIME-TRIAL COACH",x:320,z:-140,description:"Kabir trains drivers to keep moving and hit every target."},{name:"ZOYA",role:"ELITE MOTOR CLUB",x:580,z:140,description:"Zoya handles the advanced jobs. Earn your way into the elite crew."}];
let activeMissionGiverIndex=-1;
let nearbyInteraction:{type:"dealership"}|{type:"mission";index:number}|null=null;
let mapOpen=false;

async function boot(){
 await setLoadingStage(3,"INITIALIZING PHYSICS","Preparing the driving simulation");
 let savedCareer=null;try{savedCareer=JSON.parse(localStorage.getItem("motorverse-career")||"null");}catch{savedCareer=null;}
 const career=createCareerState(savedCareer);
 let selectedGarageCarId=career.selectedCarId;
 let careerSaveLast=0,careerUiLast=0;
 const persistCareer=()=>localStorage.setItem("motorverse-career",JSON.stringify(career));
 function updateCareerUI(){
   careerMoney.textContent="₹"+career.money.toLocaleString("en-IN");
   dealerMoney.textContent=careerMoney.textContent;
   const mission=MISSIONS[career.missionIndex];
   if(mission){
     missionCount.textContent=String(mission.id).padStart(2,"0")+" / 100";
     missionTitle.textContent=mission.title;
     missionDescription.textContent=mission.description;
     const progress=Math.min(mission.target,career.missionProgress);
     const unit=mission.type==="speed"?"km/h":mission.type==="drift"||mission.type==="time"?"s":"m";
     missionProgress.textContent=progress.toFixed(mission.type==="distance"||mission.type==="speed"?0:1)+" / "+mission.target+" "+unit;
     missionProgressBar.style.width=(Math.min(1,progress/mission.target)*100)+"%";
     missionReward.textContent="REWARD ₹"+mission.reward.toLocaleString("en-IN");
     contactReward.textContent="₹"+mission.reward.toLocaleString("en-IN");
     careerMissionStatus.textContent=career.missionAccepted?"Mission active: "+mission.title+(career.missionComplete?" · Return to your contact to claim.":" · Progress "+Math.round(progress)+"/"+mission.target):"Visit "+missionGivers[Math.min(4,Math.floor(career.missionIndex/20))].name+" to accept your next mission.";
   }else{
     missionCount.textContent="100 / 100";missionTitle.textContent="CAREER COMPLETE";missionDescription.textContent="You cleared every current mission.";missionProgress.textContent="100 missions cleared";missionProgressBar.style.width="100%";missionReward.textContent="ALL REWARDS CLAIMED";contactReward.textContent="COMPLETE";careerMissionStatus.textContent="All 100 missions completed.";
   }
   const owned=new Set(career.ownedCars);
   garageSelect.innerHTML=CAR_CATALOG.map(car=>'<option value="'+car.id+'">'+car.name+' · '+(owned.has(car.id)?"OWNED":"₹"+car.price.toLocaleString("en-IN"))+'</option>').join("");
   garageSelect.value=selectedGarageCarId;
   const selected=CAR_CATALOG.find(car=>car.id===selectedGarageCarId)||CAR_CATALOG[0];
   const isOwned=owned.has(selected.id);
   garageCarInfo.textContent=selected.name+" · "+selected.className+"\nPRICE ₹"+selected.price.toLocaleString("en-IN")+" · "+(isOwned?"OWNED":"NOT OWNED")+"\nPOWER "+Math.round(selected.power*100)+"/150 · GRIP "+Math.round(selected.grip*100)+"/140 · HANDLING "+Math.round(selected.handling*100)+"/135";
   carBuyButton.textContent=isOwned?(career.selectedCarId===selected.id?"CURRENT CAR":"SELECT CAR"):"BUY ₹"+selected.price.toLocaleString("en-IN");
   carBuyButton.disabled=!isOwned&&career.money<selected.price;
   carSellButton.disabled=!isOwned||selected.id===CAR_CATALOG[0].id;
   careerCompleted.textContent=career.completedMissions.length+" / 100";
   careerDistance.textContent=(career.totalDistance/1000).toFixed(1)+" km";
   careerBestSpeed.textContent=Math.round(career.bestSpeed)+" km/h";
   dealershipCars.innerHTML=CAR_CATALOG.map(car=>{const own=owned.has(car.id);return '<button type="button" class="dealer-car-card '+(car.id===selectedGarageCarId?"selected":"")+'" data-car-id="'+car.id+'" style="--paint:'+car.paintColor+'"><div class="dealer-car-swatch"></div><small>'+car.className+'</small><strong>'+car.name+'</strong><div class="dealer-price">'+(car.price===0?"FREE":"₹"+car.price.toLocaleString("en-IN"))+'</div><div class="dealer-stats">POWER '+Math.round(car.power*100)+' · GRIP '+Math.round(car.grip*100)+'<br>HANDLING '+Math.round(car.handling*100)+'</div><div class="dealer-owned">'+(own?(career.selectedCarId===car.id?"CURRENTLY DRIVING":"OWNED"):"LOCKED · BUY TO OWN")+'</div></button>';}).join("");
 }
 careerButton.addEventListener("click",()=>{careerPanel.hidden=!careerPanel.hidden;settingsPanel.hidden=true;dealershipPanel.hidden=true;missionPanel.hidden=true;mapPanel.hidden=true;});
 careerClose.addEventListener("click",()=>{careerPanel.hidden=true;});
 dealershipClose.addEventListener("click",()=>{dealershipPanel.hidden=true;});
 missionClose.addEventListener("click",()=>{missionPanel.hidden=true;});
 mapButton.addEventListener("click",()=>{mapOpen=true;mapPanel.hidden=false;careerPanel.hidden=true;settingsPanel.hidden=true;dealershipPanel.hidden=true;missionPanel.hidden=true;});
 mapClose.addEventListener("click",()=>{mapOpen=false;mapPanel.hidden=true;});
 minimap.addEventListener("click",()=>{mapOpen=true;mapPanel.hidden=false;});
 interactionButton.addEventListener("click",()=>interactNearby());
 missionClaimButton.addEventListener("click",()=>{if(activeMissionGiverIndex<0)return;if(career.missionComplete&&career.missionAccepted){if(claimMission(career)){persistCareer();missionContactStatus.textContent="Reward collected. Find your next contact on the map.";}}else if(!career.missionAccepted){if(acceptMission(career,activeMissionGiverIndex)){persistCareer();missionContactStatus.textContent="Job accepted. Complete the target, then return here for payment.";}else missionContactStatus.textContent="This contact has no new job for you yet. Find the highlighted contact.";}updateCareerUI();openMissionGiver(activeMissionGiverIndex);});
 dealershipCars.addEventListener("click",event=>{const target=event.target as HTMLElement;const card=target.closest<HTMLElement>("[data-car-id]");if(!card)return;selectedGarageCarId=card.dataset.carId||career.selectedCarId;updateCareerUI();});
 garageSelect.addEventListener("change",()=>{selectedGarageCarId=garageSelect.value;updateCareerUI();});
 carBuyButton.addEventListener("click",()=>{const selected=CAR_CATALOG.find(car=>car.id===selectedGarageCarId);if(!selected)return;if(career.ownedCars.includes(selected.id)){if(selectCar(career,selected.id)){persistCareer();loadCarModel(selected.id);applyCarPerformance(selected);garageStatus.textContent=selected.name+" selected.";}}else if(buyCar(career,selected.id)){persistCareer();loadCarModel(selected.id);applyCarPerformance(selected);garageStatus.textContent=selected.name+" purchased. Enjoy your new ride."; }else garageStatus.textContent="Not enough cash for this car.";updateCareerUI();});
 carSellButton.addEventListener("click",()=>{const sold=sellCar(career,selectedGarageCarId);if(sold>0){const selected=CAR_CATALOG.find(car=>car.id===career.selectedCarId)||CAR_CATALOG[0];persistCareer();loadCarModel(selected.id);applyCarPerformance(selected);garageStatus.textContent="Car sold for ₹"+sold.toLocaleString("en-IN")+". ";selectedGarageCarId=career.selectedCarId;}else garageStatus.textContent="This car cannot be sold.";updateCareerUI();});
 updateCareerUI();
 await RAPIER.init();
 await setLoadingStage(11,"BUILDING THE RENDERER","Setting up graphics for this device");
 const scene=new THREE.Scene();scene.background=null;scene.fog=new THREE.FogExp2(0xa6c2d3,.00135);const sky=new Sky();sky.scale.setScalar(4500);sky.material.uniforms["turbidity"].value=7;sky.material.uniforms["rayleigh"].value=1.8;sky.material.uniforms["mieCoefficient"].value=.004;sky.material.uniforms["mieDirectionalG"].value=.82;sky.material.uniforms["sunPosition"].value.set(-.91,.242,.34).normalize().multiplyScalar(4500);scene.add(sky);sky.material.uniforms["turbidity"].value=6.2;sky.material.uniforms["rayleigh"].value=2.35;sky.material.uniforms["mieCoefficient"].value=.0032;sky.material.uniforms["mieDirectionalG"].value=.78;const cloudUniforms={time:{value:0},coverage:{value:.52}};const cloudMaterial=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.BackSide,uniforms:cloudUniforms,vertexShader:`varying vec3 vCloudDir;void main(){vec4 world=modelMatrix*vec4(position,1.0);vCloudDir=normalize(world.xyz-cameraPosition);gl_Position=projectionMatrix*viewMatrix*world;}`,fragmentShader:`uniform float time;uniform float coverage;varying vec3 vCloudDir;float hashCloud(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}float noiseCloud(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(mix(hashCloud(i),hashCloud(i+vec3(1,0,0)),f.x),mix(hashCloud(i+vec3(0,1,0)),hashCloud(i+vec3(1,1,0)),f.x),f.y),mix(mix(hashCloud(i+vec3(0,0,1)),hashCloud(i+vec3(1,0,1)),f.x),mix(hashCloud(i+vec3(0,1,1)),hashCloud(i+vec3(1,1,1)),f.x),f.y),f.z);}void main(){vec3 p=normalize(vCloudDir);float horizon=smoothstep(.02,.35,p.y);vec3 q=p*5.0+vec3(time*.006,0.0,time*.003);float n=noiseCloud(q)*.58+noiseCloud(q*2.1)*.28+noiseCloud(q*4.2)*.14;float cloud=smoothstep(coverage-.18,coverage+.2,n)*horizon;float light=clamp(.72+p.y*.22,.55,1.0);gl_FragColor=vec4(vec3(.82,.89,.96)*light,cloud*.52);}`});const cloudDome=new THREE.Mesh(new THREE.SphereGeometry(2050,40,24),cloudMaterial);cloudDome.frustumCulled=false;scene.add(cloudDome);const volumetricFogUniforms={time:{value:0},density:{value:.45}};
 const camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,2400);
 let renderDistance=Math.max(400,Math.min(1800,Number(localStorage.getItem("motorverse-render-distance")||"1000")));
 camera.far=renderDistance;camera.updateProjectionMatrix();
 renderDistanceInput.value=String(renderDistance);renderDistanceValue.textContent=renderDistance+" m";
 const isTouchDevice=matchMedia("(hover: none), (max-width: 900px)").matches;
 const savedQuality=localStorage.getItem("motorverse-quality")||(isTouchDevice?"auto":"high");let activeQuality=savedQuality==="auto"?(isTouchDevice?"medium":"high"):savedQuality;let lowFpsStreak=0,highFpsStreak=0;const initialGraphics=getGraphicsPreset(activeQuality);const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:"high-performance",alpha:false,premultipliedAlpha:false});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,initialGraphics.pixelRatio));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.92;mount.appendChild(renderer.domElement);const pmremGenerator=new THREE.PMREMGenerator(renderer);const environment=pmremGenerator.fromScene(new RoomEnvironment(),0.04).texture;scene.environment=environment;pmremGenerator.dispose();const composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));const ssaoPass=new SSAOPass(scene,camera,innerWidth,innerHeight);ssaoPass.kernelRadius=12;ssaoPass.minDistance=.005;ssaoPass.maxDistance=.12;composer.addPass(ssaoPass);const cinematicPass=new ShaderPass({uniforms:{tDiffuse:{value:null},uSpeed:{value:0},uSun:{value:new THREE.Vector2(.5,.5)},uFog:{value:.2}},vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,fragmentShader:`uniform sampler2D tDiffuse;uniform float uSpeed;uniform vec2 uSun;uniform float uFog;varying vec2 vUv;void main(){vec4 base=texture2D(tDiffuse,vUv);vec2 radial=vUv-vec2(.5);float edge=smoothstep(.18,.62,length(radial));float carProtect=1.0-smoothstep(.12,.28,length((vUv-vec2(.5,.34))*vec2(1.0,1.25)));edge*=carProtect;vec2 dir=normalize(radial+vec2(.0001));vec3 streak=base.rgb*.2;for(int i=1;i<=5;i++){float t=float(i)/5.0*uSpeed*.018*edge;streak+=texture2D(tDiffuse,vUv-dir*t).rgb*.16;}float shafts=0.0;vec2 ray=uSun-vUv;for(int j=0;j<6;j++){float t=float(j+1)/6.0;vec3 sampleColor=texture2D(tDiffuse,vUv+ray*t*.42).rgb;float bright=max(max(sampleColor.r,sampleColor.g),sampleColor.b);shafts+=max(0.0,bright-.72)*(1.0-t)*.035;}vec3 color=mix(base.rgb,streak,clamp(uSpeed*edge*.72,0.0,.62));color+=vec3(1.0,.78,.48)*shafts*clamp(uFog*1.7,0.0,.8);gl_FragColor=vec4(color,base.a);}`});composer.addPass(cinematicPass);const bloomPass=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),initialGraphics.bloom,.35,1.0);composer.addPass(bloomPass);
// Anime-inspired cel grading: preserve the existing world, vehicles, physics and camera.
// This final screen-space pass adds clean ink contours, stepped light bands and vivid color.
const animePass=new ShaderPass({
 uniforms:{tDiffuse:{value:null},uResolution:{value:new THREE.Vector2(innerWidth*renderer.getPixelRatio(),innerHeight*renderer.getPixelRatio())}},
 vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
 fragmentShader:`uniform sampler2D tDiffuse;uniform vec2 uResolution;varying vec2 vUv;
 float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
 void main(){
  vec2 px=1.0/max(uResolution,vec2(1.0));
  vec3 c=texture2D(tDiffuse,vUv).rgb;
  float l=lum(c);
  float edgeX=abs(lum(texture2D(tDiffuse,vUv+vec2(px.x,0.0)).rgb)-lum(texture2D(tDiffuse,vUv-vec2(px.x,0.0)).rgb));
  float edgeY=abs(lum(texture2D(tDiffuse,vUv+vec2(0.0,px.y)).rgb)-lum(texture2D(tDiffuse,vUv-vec2(0.0,px.y)).rgb));
  float edge=smoothstep(.075,.24,(edgeX+edgeY)*1.25);
  float bands=floor(clamp(l,0.0,1.0)*6.0+.5)/6.0;
  vec3 cel=c*(.9+.1*(bands/max(l,.035)));
  float gray=lum(cel);
  cel=mix(vec3(gray),cel,1.22);
  cel*=mix(vec3(.91,.96,1.08),vec3(1.08,1.015,.94),smoothstep(.48,.92,gray));
  cel=mix(cel,vec3(.035,.055,.095),edge*.52);
  gl_FragColor=vec4(clamp(cel,0.0,1.0),1.0);
 }`
});
composer.addPass(animePass);
 scene.add(new THREE.HemisphereLight(0xdaf0ff,0x69745e,1.18)); const sun=new THREE.DirectionalLight(0xffe5c2,2.45); sun.position.set(-100,25.8,36); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-300;sun.shadow.camera.right=300;sun.shadow.camera.top=300;sun.shadow.camera.bottom=-300;sun.shadow.camera.near=.1;sun.shadow.camera.far=650;sun.shadow.bias=-.00018;sun.shadow.normalBias=.035;scene.add(sun);
 await setLoadingStage(19,"PREPARING THE WORLD","Creating terrain, lighting and physics");
 const world=new RAPIER.World({x:0,y:-9.81,z:0}); world.timestep=1/240;const worldGeometryBody=world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
 const surfaceData=createProceduralSurfaceMaps(256,2026);const normalPixels=new Uint8Array(surfaceData.normal.length);normalPixels.set(surfaceData.normal);const roughnessPixels=new Uint8Array(surfaceData.roughness.length);roughnessPixels.set(surfaceData.roughness);const normalTexture=new THREE.DataTexture(normalPixels,surfaceData.size,surfaceData.size,THREE.RGBAFormat);normalTexture.wrapS=normalTexture.wrapT=THREE.RepeatWrapping;normalTexture.repeat.set(64,64);normalTexture.magFilter=THREE.LinearFilter;normalTexture.minFilter=THREE.LinearMipmapLinearFilter;normalTexture.generateMipmaps=true;normalTexture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());normalTexture.needsUpdate=true;const roughnessTexture=new THREE.DataTexture(roughnessPixels,surfaceData.size,surfaceData.size,THREE.RGBAFormat);roughnessTexture.wrapS=roughnessTexture.wrapT=THREE.RepeatWrapping;roughnessTexture.repeat.set(64,64);roughnessTexture.magFilter=THREE.LinearFilter;roughnessTexture.minFilter=THREE.LinearMipmapLinearFilter;roughnessTexture.generateMipmaps=true;roughnessTexture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());roughnessTexture.needsUpdate=true;const aoPixels=new Uint8Array(surfaceData.ao);const aoTexture=new THREE.DataTexture(aoPixels,surfaceData.size,surfaceData.size,THREE.RGBAFormat);aoTexture.wrapS=aoTexture.wrapT=THREE.RepeatWrapping;aoTexture.repeat.set(64,64);aoTexture.magFilter=THREE.LinearFilter;aoTexture.minFilter=THREE.LinearMipmapLinearFilter;aoTexture.generateMipmaps=true;aoTexture.needsUpdate=true;const groundGeometry=new THREE.PlaneGeometry(3000,3000);groundGeometry.setAttribute("uv2",groundGeometry.attributes.uv);const groundMaterial=new THREE.MeshStandardMaterial({color:0x718568,roughness:.82,normalMap:normalTexture,roughnessMap:roughnessTexture,aoMap:aoTexture,aoMapIntensity:.32});groundMaterial.normalScale.set(.22,.22);const ground=new THREE.Mesh(groundGeometry,groundMaterial); ground.rotation.x=-Math.PI/2; ground.receiveShadow=true; scene.add(ground);
 // Emergency visual fallback: keep a simple ground visible if the detailed terrain shader fails on mobile WebGL.
 const fallbackGround=new THREE.Mesh(new THREE.PlaneGeometry(3000,3000),new THREE.MeshBasicMaterial({color:0x718568}));fallbackGround.rotation.x=-Math.PI/2;fallbackGround.position.y=-.24;fallbackGround.frustumCulled=false;scene.add(fallbackGround);ground.frustumCulled=false;
 const floor=world.createRigidBody(RAPIER.RigidBodyDesc.fixed()); world.createCollider(RAPIER.ColliderDesc.cuboid(1500,.2,1500).setTranslation(0,-.2,0),floor);
 // Height/slope-driven procedural splat map: grass, soil, rock and snow material layers.
 groundMaterial.onBeforeCompile=(shader)=>{shader.vertexShader=shader.vertexShader.replace("#include <common>","#include <common>\nvarying vec3 vMotorWorldPosition;").replace("#include <worldpos_vertex>","#include <worldpos_vertex>\nvMotorWorldPosition=worldPosition.xyz;");shader.fragmentShader=shader.fragmentShader.replace("#include <common>","#include <common>\nvarying vec3 vMotorWorldPosition;").replace("#include <color_fragment>",`#include <color_fragment>\nfloat motorHeight=sin(vMotorWorldPosition.x*.0017)*38.0+cos(vMotorWorldPosition.z*.0013)*31.0;float motorSlope=length(vec2(dFdx(motorHeight),dFdy(motorHeight)));float motorRock=smoothstep(.035,.11,motorSlope);float motorSnow=smoothstep(45.0,62.0,motorHeight)*(1.0-motorRock);float motorDirt=(1.0-motorRock-motorSnow)*0.16;vec3 motorGrass=diffuseColor.rgb*vec3(0.88,1.0,0.84);vec3 motorSoil=diffuseColor.rgb*vec3(0.66,0.53,0.39);vec3 motorStone=diffuseColor.rgb*vec3(0.72,0.75,0.78);vec3 motorSnowColor=diffuseColor.rgb*vec3(1.12,1.14,1.16);diffuseColor.rgb=mix(motorGrass,motorSoil,motorDirt);diffuseColor.rgb=mix(diffuseColor.rgb,motorStone,motorRock);diffuseColor.rgb=mix(diffuseColor.rgb,motorSnowColor,motorSnow);`);};groundMaterial.customProgramCacheKey=()=>"motorverse-splat-map-v1";groundMaterial.needsUpdate=true;
 const lakeGeometry=new THREE.PlaneGeometry(150,100);const lake=new Reflector(lakeGeometry,{clipBias:.003,textureWidth:initialGraphics.reflectionSize||128,textureHeight:initialGraphics.reflectionSize||128,color:0x668b9a});lake.rotation.x=-Math.PI/2;lake.position.set(445,.035,-420);scene.add(lake);
 const waterShader=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uTime:{value:0},uColor:{value:new THREE.Color(0x287b91)}},vertexShader:`varying vec2 vUv;varying vec3 vWorld;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.0);vWorld=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`uniform float uTime;uniform vec3 uColor;varying vec2 vUv;varying vec3 vWorld;void main(){vec2 uv=vUv*vec2(7.0,5.0);float wave1=sin(uv.x*2.4+uTime*.8+sin(uv.y*1.7));float wave2=cos(uv.y*2.8-uTime*.63+sin(uv.x*1.4));vec3 n=normalize(vec3((wave1+wave2)*.12,1.0,(wave1-wave2)*.12));vec3 viewDir=normalize(cameraPosition-vWorld);float fresnel=pow(1.0-max(dot(n,viewDir),0.0),3.0);float sparkle=pow(max(0.0,sin(uv.x*5.0+uv.y*3.0+uTime)),18.0)*.08;vec3 color=mix(uColor,vec3(.62,.86,.9),fresnel*.72)+sparkle;gl_FragColor=vec4(color,.24+fresnel*.3);}`});const waterSurface=new THREE.Mesh(new THREE.PlaneGeometry(150,100),waterShader);waterSurface.rotation.x=-Math.PI/2;waterSurface.position.set(445,.052,-420);scene.add(waterSurface);const wetRoadReflector=new Reflector(new THREE.PlaneGeometry(92,8),{clipBias:.002,textureWidth:initialGraphics.reflectionSize||128,textureHeight:Math.max(64,Math.floor((initialGraphics.reflectionSize||128)*.35)),color:0x65747c});wetRoadReflector.rotation.x=-Math.PI/2;wetRoadReflector.position.set(0,.139,0);scene.add(wetRoadReflector);
 const windUniforms={time:{value:0},strength:{value:1}};
  function applyGraphicsSettings(name:string){if(name!=="auto")activeQuality=name;const preset=getGraphicsPreset(activeQuality);waterSurface.visible=preset.reflectionSize>0;cloudDome.visible=!isTouchDevice&&activeQuality!=="low";windUniforms.strength.value=activeQuality==="low"?.22:activeQuality==="medium"?.55:1;const renderScale=Math.min(window.devicePixelRatio||1,preset.pixelRatio);renderer.setPixelRatio(renderScale);renderer.setSize(innerWidth,innerHeight);composer.setPixelRatio(renderScale);composer.setSize(innerWidth,innerHeight);animePass.uniforms.uResolution.value.set(innerWidth*renderScale,innerHeight*renderScale);renderer.shadowMap.enabled=shadowsToggle.checked;sun.shadow.mapSize.set(Math.min(2048,preset.shadowMapSize),Math.min(2048,preset.shadowMapSize));if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}sun.shadow.radius=activeQuality==="extreme"?6:activeQuality==="ultra"?4:activeQuality==="high"?3:1;ssaoPass.enabled=!isTouchDevice&&preset.ambientOcclusion;cinematicPass.enabled=!isTouchDevice&&preset.motionBlur;cinematicPass.uniforms.uFog.value=isTouchDevice?0:preset.volumetricFog;wetRoadReflector.visible=preset.reflectionSize>0;wetRoadReflector.getRenderTarget().setSize(Math.max(64,preset.reflectionSize),Math.max(64,Math.floor(preset.reflectionSize*.35)));bloomPass.enabled=preset.bloom>0;bloomPass.strength=Math.min(preset.bloom,.26);(scene.fog as THREE.FogExp2).density=isTouchDevice?0.00022:Math.min(preset.fogDensity,0.0008);volumetricFogUniforms.density.value=isTouchDevice?0:preset.volumetricFog;const reflectionSize=Math.max(128,preset.reflectionSize);lake.visible=preset.reflectionSize>0;lake.getRenderTarget().setSize(reflectionSize,reflectionSize);qualitySelect.value=name;localStorage.setItem("motorverse-quality",name);}
 qualitySelect.value=savedQuality;applyGraphicsSettings(savedQuality);fpsCounter.hidden=!fpsToggle.checked;
 settingsButton.addEventListener("click",()=>{settingsPanel.hidden=!settingsPanel.hidden;});settingsClose.addEventListener("click",()=>{settingsPanel.hidden=true;});qualitySelect.addEventListener("change",()=>{lowFpsStreak=0;highFpsStreak=0;applyGraphicsSettings(qualitySelect.value);});
 renderDistanceInput.addEventListener("input",()=>{renderDistance=Number(renderDistanceInput.value);camera.far=renderDistance;camera.updateProjectionMatrix();renderDistanceValue.textContent=renderDistance+" m";localStorage.setItem("motorverse-render-distance",String(renderDistance));});fpsToggle.addEventListener("change",()=>{fpsCounter.hidden=!fpsToggle.checked;localStorage.setItem("motorverse-fps",String(fpsToggle.checked));});shadowsToggle.addEventListener("change",()=>{renderer.shadowMap.enabled=shadowsToggle.checked;localStorage.setItem("motorverse-shadows",String(shadowsToggle.checked));});
 const caustics=new THREE.Mesh(new THREE.PlaneGeometry(150,100),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:{value:0}},vertexShader:`varying vec2 vUv;varying vec3 vWorld;void main(){vUv=uv;vec4 world=modelMatrix*vec4(position,1.0);vWorld=world.xyz;gl_Position=projectionMatrix*viewMatrix*world;}`,fragmentShader:`uniform float time;varying vec2 vUv;varying vec3 vWorld;void main(){float a=sin((vUv.x*19.0+sin(vUv.y*13.0+time)*0.8)*6.0);float b=sin((vUv.y*21.0+sin(vUv.x*11.0-time*0.7)*0.8)*6.0);float pattern=smoothstep(0.72,0.98,a*b);vec3 viewDir=normalize(cameraPosition-vWorld);float fresnel=pow(1.0-abs(dot(viewDir,vec3(0.0,1.0,0.0))),3.0);gl_FragColor=vec4(vec3(0.48,0.78,0.76),pattern*0.12+fresnel*0.08);}`}));caustics.rotation.x=-Math.PI/2;caustics.position.set(445,.045,-420);scene.add(caustics);caustics.visible=getGraphicsPreset(activeQuality).reflectionSize>0;qualitySelect.addEventListener("change",()=>{caustics.visible=getGraphicsPreset(activeQuality).reflectionSize>0;});
 const roadMat=new THREE.MeshPhysicalMaterial({color:0x343d45,roughness:.76,normalMap:normalTexture,roughnessMap:roughnessTexture,clearcoat:.16,clearcoatRoughness:.38});roadMat.normalScale.set(.12,.12);
 const shoulderMat=new THREE.MeshStandardMaterial({color:0x7d887f,roughness:.95});
 const curbMat=new THREE.MeshStandardMaterial({color:0xb9b8ae,roughness:.88});
 const lineMat=new THREE.MeshStandardMaterial({color:0xe9e2c8,roughness:.68,emissive:0x19160d});
 const yellowLineMat=new THREE.MeshStandardMaterial({color:0xe4b63c,roughness:.7});
 const roadLanes=[-1200,-900,-600,-300,0,300,600,900,1200];
 const roadMarks:Array<{x:number;z:number;rotation:number}>=[];
 const roadEdges:Array<{x:number;z:number;rotation:number}>=[];
 function road(x:number,z:number,w:number,d:number){
   const horizontal=w>d;
   const shoulder=new THREE.Mesh(new THREE.BoxGeometry(w+7,.12,d+7),shoulderMat);
   shoulder.position.set(x,-.015,z);shoulder.receiveShadow=true;scene.add(shoulder);
   const asphalt=new THREE.Mesh(new THREE.BoxGeometry(w,.16,d),roadMat);
   asphalt.position.set(x,.055,z);asphalt.receiveShadow=true;asphalt.castShadow=false;scene.add(asphalt);
   for(const side of [-1,1]){
     const curb=new THREE.Mesh(new THREE.BoxGeometry(horizontal?w:.5,.22,horizontal?.5:w),curbMat);
     curb.position.set(x+(horizontal?0:side*(w/2+1.6)),.12,z+(horizontal?side*(d/2+1.6):0));
     curb.castShadow=true;curb.receiveShadow=true;scene.add(curb);
     roadEdges.push({x:x+(horizontal?0:side*(w/2-1.15)),z:z+(horizontal?side*(d/2-1.15):0),rotation:horizontal?0:Math.PI/2});
   }
   const length=horizontal?w:d;
   const count=Math.floor(length/9);
   for(let i=-count/2;i<count/2;i++)roadMarks.push({x:x+(horizontal?i*9:0),z:z+(horizontal?0:i*9),rotation:horizontal?0:Math.PI/2});
 }
 // Continuous arterial grid covers almost the entire 3 km world, not just the old 1.9 km centre.
 for(const lane of roadLanes){road(0,lane,2700,lane===0?24:22);road(lane,0,lane===0?24:22,2700);}
 // Smaller inner-city connectors join the central blocks without leaving disconnected road stubs.
 
 road(0,110,1500,18);road(0,-110,1500,18);road(110,0,18,1500);road(-110,0,18,1500);
 road(165,137,18,54); // Dealership access lane from the central avenue.
 // Smooth Catmull-Rom scenic bypass road on the outer edge of the city.
 const scenicPath=sampleCatmullRom([{x:-1120,y:.12,z:-980},{x:-920,y:.12,z:-1110},{x:-620,y:.12,z:-1160},{x:-300,y:.12,z:-1080},{x:20,y:.12,z:-1160},{x:360,y:.12,z:-1080},{x:690,y:.12,z:-1140},{x:980,y:.12,z:-980},{x:1120,y:.12,z:-720}],10);const nearScenicRoad=(x:number,z:number,clearance=20)=>{for(let i=1;i<scenicPath.length;i++){const a=scenicPath[i-1],b=scenicPath[i],dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));if(Math.hypot(x-(a.x+t*dx),z-(a.z+t*dz))<clearance)return true;}return false;};const scenicVertices:number[]=[],scenicIndices:number[]=[];
 for(let i=0;i<scenicPath.length;i++){const p=scenicPath[i],prev=scenicPath[Math.max(0,i-1)],next=scenicPath[Math.min(scenicPath.length-1,i+1)],dx=next.x-prev.x,dz=next.z-prev.z,len=Math.hypot(dx,dz)||1,nx=-dz/len,nz=dx/len;scenicVertices.push(p.x+nx*6,p.y,p.z+nz*6,p.x-nx*6,p.y,p.z-nz*6);if(i<scenicPath.length-1){const a=i*2,b=a+1,d=a+3,e=a+2;scenicIndices.push(a,b,e,b,d,e);}}
 const scenicGeometry=new THREE.BufferGeometry();scenicGeometry.setAttribute("position",new THREE.Float32BufferAttribute(scenicVertices,3));scenicGeometry.setIndex(scenicIndices);scenicGeometry.computeVertexNormals();const scenicRoad=new THREE.Mesh(scenicGeometry,roadMat);scenicRoad.receiveShadow=true;scene.add(scenicRoad);
 for(let i=1;i<scenicPath.length;i++){const a=scenicPath[i-1],b=scenicPath[i],dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz),angle=Math.atan2(dx,dz);world.createCollider(RAPIER.ColliderDesc.cuboid(6,.12,length*.52).setTranslation((a.x+b.x)*.5,.12,(a.z+b.z)*.5).setRotation({x:0,y:Math.sin(angle*.5),z:0,w:Math.cos(angle*.5)}).setFriction(1),worldGeometryBody);}
 await setLoadingStage(29,"LAYING THE ROADS","Connecting the city streets and scenic route");
 // Chrome Motors showroom, forecourt and eight visible display cars.
 const dealershipGroup=new THREE.Group();dealershipGroup.position.set(165,0,190);
 const showroomBase=new THREE.Mesh(new THREE.BoxGeometry(38,.7,30),new THREE.MeshStandardMaterial({color:0x252f38,metalness:.45,roughness:.42}));showroomBase.position.y=.35;showroomBase.receiveShadow=true;dealershipGroup.add(showroomBase);
 const showroomBody=new THREE.Mesh(new RoundedBoxGeometry(34,11,26,5,.7),new THREE.MeshPhysicalMaterial({color:0x273e4d,metalness:.38,roughness:.32,clearcoat:.65,clearcoatRoughness:.2,transparent:true,opacity:.24,depthWrite:false}));showroomBody.position.y=6.1;showroomBody.castShadow=true;showroomBody.receiveShadow=true;dealershipGroup.add(showroomBody);
 const showroomGlass=new THREE.Mesh(new THREE.BoxGeometry(34.2,5.2,.22),new THREE.MeshPhysicalMaterial({color:0x72b6ce,metalness:.35,roughness:.12,transparent:true,opacity:.62,clearcoat:1}));showroomGlass.position.set(0,5.1,13.12);dealershipGroup.add(showroomGlass);
 const showroomRoof=new THREE.Mesh(new THREE.BoxGeometry(37,.8,29),new THREE.MeshStandardMaterial({color:0x101820,metalness:.6,roughness:.3}));showroomRoof.position.y=11.6;showroomRoof.castShadow=true;dealershipGroup.add(showroomRoof);
 const signCanvas=document.createElement("canvas");signCanvas.width=512;signCanvas.height=128;const signCtx=signCanvas.getContext("2d")!;signCtx.fillStyle="#09151f";signCtx.fillRect(0,0,512,128);signCtx.fillStyle="#8fd8ff";signCtx.font="900 52px system-ui";signCtx.textAlign="center";signCtx.fillText("CHROME MOTORS",256,82);const signTexture=new THREE.CanvasTexture(signCanvas);const sign=new THREE.Mesh(new THREE.PlaneGeometry(22,5.5),new THREE.MeshBasicMaterial({map:signTexture,transparent:true}));sign.position.set(0,9.2,13.28);dealershipGroup.add(sign);
 const displayBodyGeo=new RoundedBoxGeometry(4.2,.8,2.05,4,.12);const displayCabinGeo=new RoundedBoxGeometry(2.25,.8,1.55,4,.16);const displayWheelGeo=new THREE.CylinderGeometry(.42,.42,.28,20);displayWheelGeo.rotateZ(Math.PI/2);
 CAR_CATALOG.forEach((carInfo,index)=>{const display=new THREE.Group();const body=new THREE.Mesh(displayBodyGeo,new THREE.MeshPhysicalMaterial({color:carInfo.paintColor,metalness:.58,roughness:.24,clearcoat:1,clearcoatRoughness:.12}));body.position.y=.85;display.add(body);const cabin=new THREE.Mesh(displayCabinGeo,new THREE.MeshPhysicalMaterial({color:0x172b38,metalness:.35,roughness:.14,clearcoat:1}));cabin.position.set(0,1.55,-.15);display.add(cabin);for(const x of [-1.45,1.45])for(const z of [-.68,.68]){const wheel=new THREE.Mesh(displayWheelGeo,new THREE.MeshStandardMaterial({color:0x101419,roughness:.9}));wheel.position.set(x,.48,z);display.add(wheel);}display.position.set(-12+(index%4)*8,0,-8+Math.floor(index/4)*9);display.scale.setScalar(.92);dealershipGroup.add(display);});
 scene.add(dealershipGroup);world.createCollider(RAPIER.ColliderDesc.cuboid(17,5.5,13).setTranslation(165,6,190).setFriction(.8),worldGeometryBody);
 const missionNpcMeshes:THREE.Group[]=[];missionGivers.forEach((giver,index)=>{const npc=new THREE.Group();npc.position.set(giver.x,0,giver.z);const shirtColors=[0x43a6b9,0xd35b45,0x9b76d8,0xd7a84a,0x6bb58a];const torso=new THREE.Mesh(new THREE.CylinderGeometry(.34,.43,1.12,10),new THREE.MeshStandardMaterial({color:shirtColors[index],roughness:.72}));torso.position.y=1.05;torso.castShadow=true;npc.add(torso);const head=new THREE.Mesh(new THREE.SphereGeometry(.29,16,12),new THREE.MeshStandardMaterial({color:0xc58f70,roughness:.82}));head.position.y=1.82;head.castShadow=true;npc.add(head);const hair=new THREE.Mesh(new THREE.SphereGeometry(.3,12,8,0,Math.PI*2,0,Math.PI*.52),new THREE.MeshStandardMaterial({color:index%2?0x25212a:0x191b22,roughness:.95}));hair.position.y=1.94;npc.add(hair);const legs=new THREE.Mesh(new THREE.BoxGeometry(.62,.68,.28),new THREE.MeshStandardMaterial({color:0x252e38,roughness:.9}));legs.position.y=.34;npc.add(legs);const ring=new THREE.Mesh(new THREE.TorusGeometry(1.05,.055,8,32),new THREE.MeshBasicMaterial({color:0xffc66e}));ring.rotation.x=Math.PI/2;ring.position.y=.12;npc.add(ring);const markerCanvas=document.createElement("canvas");markerCanvas.width=256;markerCanvas.height=96;const markerCtx=markerCanvas.getContext("2d")!;markerCtx.fillStyle="#101a24dd";markerCtx.fillRect(0,0,256,96);markerCtx.strokeStyle="#ffca7a";markerCtx.lineWidth=5;markerCtx.strokeRect(3,3,250,90);markerCtx.fillStyle="#ffffff";markerCtx.font="900 34px system-ui";markerCtx.textAlign="center";markerCtx.fillText(giver.name,128,60);const marker=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(markerCanvas),transparent:true,depthTest:false}));marker.position.y=3.3;marker.scale.set(5.5,2.05,1);npc.add(marker);scene.add(npc);missionNpcMeshes.push(npc);});

 const npcArmRigs:Array<{npc:THREE.Group;side:number;upper:THREE.Mesh;lower:THREE.Mesh;index:number}>=[];const armMaterial=new THREE.MeshStandardMaterial({color:0xb98265,roughness:.82});const armGeometry=new THREE.CylinderGeometry(.095,.12,1,8);for(let index=0;index<missionNpcMeshes.length;index++){const npc=missionNpcMeshes[index];for(const side of [-1,1]){const upper=new THREE.Mesh(armGeometry,armMaterial),lower=new THREE.Mesh(armGeometry,armMaterial);npc.add(upper,lower);upper.castShadow=lower.castShadow=true;npcArmRigs.push({npc,side,upper,lower,index});}}const placeBone=(mesh:THREE.Mesh,a:THREE.Vector3,b:THREE.Vector3)=>{const delta=b.clone().sub(a);mesh.position.copy(a).addScaledVector(delta,.5);mesh.scale.y=delta.length();mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());};
 const edgeGeometry=new THREE.BoxGeometry(2700,.022,.18);
 const roadEdgeBatch=new THREE.InstancedMesh(edgeGeometry,yellowLineMat,roadEdges.length);
 const edgeDummy=new THREE.Object3D();
 roadEdges.forEach((mark,i)=>{edgeDummy.position.set(mark.x,.145,mark.z);edgeDummy.rotation.y=mark.rotation;edgeDummy.updateMatrix();roadEdgeBatch.setMatrixAt(i,edgeDummy.matrix);});
 roadEdgeBatch.instanceMatrix.needsUpdate=true;roadEdgeBatch.computeBoundingSphere();scene.add(roadEdgeBatch);
 const roadMarkBatch=new THREE.InstancedMesh(new THREE.BoxGeometry(4.5,.026,.18),lineMat,roadMarks.length);
 const roadMarkDummy=new THREE.Object3D();
 roadMarks.forEach((mark,i)=>{roadMarkDummy.position.set(mark.x,.145,mark.z);roadMarkDummy.rotation.y=mark.rotation;roadMarkDummy.updateMatrix();roadMarkBatch.setMatrixAt(i,roadMarkDummy.matrix);});
 roadMarkBatch.instanceMatrix.needsUpdate=true;roadMarkBatch.computeBoundingSphere();scene.add(roadMarkBatch);
 const poleGeometry=new THREE.CylinderGeometry(.09,.14,8,10);
 const poleMat=new THREE.MeshStandardMaterial({color:0x414a50,metalness:.72,roughness:.4});
 const poleBatch=new THREE.InstancedMesh(poleGeometry,poleMat,640);
 const lampHeadGeometry=new THREE.BoxGeometry(.72,.18,.34);
 const lampHeadMat=new THREE.MeshStandardMaterial({color:0xd9e4e8,metalness:.35,roughness:.3,emissive:0xffd89a,emissiveIntensity:.22});
 const lampHeadBatch=new THREE.InstancedMesh(lampHeadGeometry,lampHeadMat,640);
 const poleDummy=new THREE.Object3D();let lampCount=0;
 for(const lane of roadLanes)for(let along=-1260;along<=1260;along+=168)for(const side of [-1,1])for(const axis of [0,1]){
   const x=axis===0?along:lane+side*18.5;const z=axis===0?lane+side*18.5:along;
   poleDummy.position.set(x,4,z);poleDummy.scale.set(1,1,1);poleDummy.updateMatrix();poleBatch.setMatrixAt(lampCount,poleDummy.matrix);
   poleDummy.position.set(x,8.05,z);poleDummy.scale.set(1,1,1);poleDummy.updateMatrix();lampHeadBatch.setMatrixAt(lampCount,poleDummy.matrix);lampCount++;
 }
 poleBatch.count=lampCount;lampHeadBatch.count=lampCount;poleBatch.instanceMatrix.needsUpdate=true;lampHeadBatch.instanceMatrix.needsUpdate=true;
 poleBatch.computeBoundingSphere();lampHeadBatch.computeBoundingSphere();poleBatch.castShadow=true;scene.add(poleBatch,lampHeadBatch);
 // Keep procedural props outside every road corridor, not just the central intersection.
 
 const random=createSeededRandom(20261227);
 const mats=[0x65727d,0x89939a,0x3d5668,0x9b8d7b,0x4c5961].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.82,normalMap:normalTexture,roughnessMap:roughnessTexture}));const atlasData=createProceduralAtlas(256,4,20261227);const atlasPixels=new Uint8Array(atlasData.pixels.length);atlasPixels.set(atlasData.pixels);const atlasTexture=new THREE.DataTexture(atlasPixels,atlasData.size,atlasData.size,THREE.RGBAFormat);atlasTexture.colorSpace=THREE.SRGBColorSpace;atlasTexture.magFilter=THREE.LinearFilter;atlasTexture.minFilter=THREE.LinearMipmapLinearFilter;atlasTexture.generateMipmaps=true;atlasTexture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());atlasTexture.needsUpdate=true;mats.forEach((material,index)=>{const tile=atlasTexture.clone();tile.offset.set((index%atlasData.tiles)/atlasData.tiles,Math.floor(index/atlasData.tiles)/atlasData.tiles);tile.repeat.set(1/atlasData.tiles,1/atlasData.tiles);tile.needsUpdate=true;material.map=tile;material.needsUpdate=true;});
 type WorldChunkData={
   key:string;centerX:number;centerZ:number;group:THREE.Group;
   buildings:Array<Array<{x:number;z:number;h:number;w:number;d:number}>>;
   windowFrames:THREE.Matrix4[];windowGlass:THREE.Matrix4[];roofMatrices:THREE.Matrix4[];hvacMatrices:THREE.Matrix4[];detailObjects:THREE.Object3D[];
   trees:Array<{x:number;z:number}>;
 };
 const CHUNK_SIZE=480;
 const worldChunks=new Map<string,WorldChunkData>();
 function getWorldChunk(x:number,z:number):WorldChunkData{
   const key=getChunkKey(x,z,CHUNK_SIZE);let chunk=worldChunks.get(key);if(chunk)return chunk;
   const cx=Math.floor(x/CHUNK_SIZE),cz=Math.floor(z/CHUNK_SIZE);
   const group=new THREE.Group();group.name="world-chunk-"+key;
   chunk={key,centerX:cx*CHUNK_SIZE+CHUNK_SIZE/2,centerZ:cz*CHUNK_SIZE+CHUNK_SIZE/2,group,
     buildings:mats.map(()=>[]),windowFrames:[],windowGlass:[],roofMatrices:[],hvacMatrices:[],detailObjects:[],trees:[]};
   worldChunks.set(key,chunk);scene.add(group);return chunk;
 }
 const buildingGroups=mats.map(()=>[] as Array<{x:number;z:number;h:number;w:number;d:number}>);
 const buildingOccluders:Array<{x:number;y:number;z:number;width:number;height:number;depth:number}>=[];
 for(let x=-1350;x<=1350;x+=90)for(let z=-1350;z<=1350;z+=90){
   if(Math.hypot(x,z)>460||Math.abs(x)<145&&Math.abs(z)<145||Math.hypot(x-165,z-190)<58||missionGivers.some(g=>Math.hypot(x-g.x,z-g.z)<24)||isRoadCorridor(x,z,22)||nearScenicRoad(x,z,28)||random()<.22)continue;
   const h=18+random()*92;const width=22+random()*22;const depth=22+random()*22;const materialIndex=Math.floor(random()*mats.length);
   buildingGroups[materialIndex].push({x,z,h,w:width,d:depth});
   buildingOccluders.push({x,y:0,z,width,height:h,depth});
   world.createCollider(RAPIER.ColliderDesc.cuboid(width/2,h/2,depth/2).setTranslation(x,h/2,z).setFriction(.9),worldGeometryBody);
 }
 for(let materialIndex=0;materialIndex<buildingGroups.length;materialIndex++)for(const building of buildingGroups[materialIndex])getWorldChunk(building.x,building.z).buildings[materialIndex].push(building);
 const quantizeGeometry=(geometry:THREE.BufferGeometry)=>{const position=geometry.getAttribute("position") as THREE.BufferAttribute;for(let i=0;i<position.count;i++)position.setXYZ(i,quantizeAttributeValue(position.getX(i)),quantizeAttributeValue(position.getY(i)),quantizeAttributeValue(position.getZ(i)));position.needsUpdate=true;geometry.computeVertexNormals();};
 const unitBuilding=new RoundedBoxGeometry(1,1,1,3,.006);quantizeGeometry(unitBuilding);const buildingDummy=new THREE.Object3D();
 for(const chunk of worldChunks.values()){
   chunk.buildings.forEach((items,index)=>{if(!items.length)return;const batch=new THREE.InstancedMesh(unitBuilding,mats[index],items.length);items.forEach((item,i)=>{buildingDummy.position.set(item.x,item.h/2,item.z);buildingDummy.scale.set(item.w,item.h,item.d);buildingDummy.updateMatrix();batch.setMatrixAt(i,buildingDummy.matrix);});batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();batch.castShadow=true;batch.receiveShadow=true;chunk.group.add(batch);});
 }
 await setLoadingStage(43,"GENERATING CITY BLOCKS","Placing buildings and preparing collision");
 // Chunk-local facade batches keep window frames and glass out of the renderer until their chunk is in view.
 const facadeDummy=new THREE.Object3D();
 for(const chunk of worldChunks.values())for(const group of chunk.buildings)for(const building of group){
   facadeDummy.position.set(building.x,building.h+.32,building.z);facadeDummy.rotation.set(0,0,0);facadeDummy.scale.set(building.w+1,.64,building.d+1);facadeDummy.updateMatrix();chunk.roofMatrices.push(facadeDummy.matrix.clone());
   const floors=Math.max(2,Math.floor(building.h/4.2));
   const addWindow=(x:number,y:number,z:number,rotation:number)=>{
     facadeDummy.position.set(x,y,z);facadeDummy.rotation.set(0,rotation,0);facadeDummy.scale.set(1,1,1);facadeDummy.updateMatrix();chunk.windowFrames.push(facadeDummy.matrix.clone());
     const offset=new THREE.Vector3(0,0,rotation===0?.085:0).applyAxisAngle(new THREE.Vector3(0,1,0),rotation);
     facadeDummy.position.set(x+offset.x,y,z+offset.z);facadeDummy.scale.set(1,1,1);facadeDummy.updateMatrix();chunk.windowGlass.push(facadeDummy.matrix.clone());
   };
   for(let floor=0;floor<floors;floor++){const y=2.4+floor*3.8;if(y>building.h-1.4)continue;
     for(let x=-building.w/2+3;x<building.w/2-1;x+=5.8){addWindow(building.x+x,y,building.z+building.d/2+.07,0);addWindow(building.x+x,y,building.z-building.d/2-.07,Math.PI);}
     for(let z=-building.d/2+3;z<building.d/2-1;z+=5.8){addWindow(building.x+building.w/2+.07,y,building.z+z,Math.PI/2);addWindow(building.x-building.w/2-.07,y,building.z+z,-Math.PI/2);}
   }
   if(random()>.38){facadeDummy.position.set(building.x+(random()-.5)*building.w*.35,building.h+.9,building.z+(random()-.5)*building.d*.35);facadeDummy.scale.set(2.2,1.2,2.2);facadeDummy.rotation.set(0,0,0);facadeDummy.updateMatrix();chunk.hvacMatrices.push(facadeDummy.matrix.clone());}
 }
 const frameShape=new THREE.Shape();frameShape.moveTo(-1.1,-.9);frameShape.lineTo(1.1,-.9);frameShape.lineTo(1.1,.9);frameShape.lineTo(-1.1,.9);frameShape.closePath();
 const frameHole=new THREE.Path();frameHole.moveTo(-.99,-.79);frameHole.lineTo(-.99,.79);frameHole.lineTo(.99,.79);frameHole.lineTo(.99,-.79);frameHole.closePath();frameShape.holes.push(frameHole);
 const frameGeometry=new THREE.ShapeGeometry(frameShape);
 const frameMaterial=new THREE.MeshStandardMaterial({color:0x26323b,metalness:.72,roughness:.32});
 const glassGeometry=new THREE.BoxGeometry(1.86,1.46,.07);
 const glassMaterial=new THREE.MeshPhysicalMaterial({color:0x5b8b9e,metalness:.32,roughness:.075,clearcoat:1,clearcoatRoughness:.04,envMapIntensity:1.8,emissive:0x102c3a,emissiveIntensity:.08});
 const roofGeometry=new THREE.BoxGeometry(1,1,1);const roofMaterial=new THREE.MeshStandardMaterial({color:0x424d55,roughness:.8});
 const hvacGeometry=new THREE.BoxGeometry(1,1,1);const hvacMaterial=new THREE.MeshStandardMaterial({color:0x78858b,metalness:.45,roughness:.62});
 for(const chunk of worldChunks.values()){
   if(chunk.windowFrames.length){const batch=new THREE.InstancedMesh(frameGeometry,frameMaterial,chunk.windowFrames.length);chunk.windowFrames.forEach((matrix,i)=>batch.setMatrixAt(i,matrix));batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();batch.castShadow=true;chunk.group.add(batch);chunk.detailObjects.push(batch);}
   if(chunk.windowGlass.length){const batch=new THREE.InstancedMesh(glassGeometry,glassMaterial,chunk.windowGlass.length);chunk.windowGlass.forEach((matrix,i)=>batch.setMatrixAt(i,matrix));batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();chunk.group.add(batch);chunk.detailObjects.push(batch);}
   if(chunk.roofMatrices.length){const batch=new THREE.InstancedMesh(roofGeometry,roofMaterial,chunk.roofMatrices.length);chunk.roofMatrices.forEach((matrix,i)=>batch.setMatrixAt(i,matrix));batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();batch.castShadow=true;chunk.group.add(batch);chunk.detailObjects.push(batch);}
   if(chunk.hvacMatrices.length){const batch=new THREE.InstancedMesh(hvacGeometry,hvacMaterial,chunk.hvacMatrices.length);chunk.hvacMatrices.forEach((matrix,i)=>batch.setMatrixAt(i,matrix));batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();chunk.group.add(batch);chunk.detailObjects.push(batch);}
 }
 await setLoadingStage(62,"ADDING BUILDING DETAILS","Creating windows, rooftops and city details");
  const hillGeometry=new THREE.IcosahedronGeometry(1,2);const hillPos=hillGeometry.getAttribute("position") as THREE.BufferAttribute;for(let i=0;i<hillPos.count;i++){const x=hillPos.getX(i),y=hillPos.getY(i),z=hillPos.getZ(i);const n=Math.sin(x*7.1+z*4.3)*Math.cos(y*5.7-z*3.2);const k=1+n*.11;hillPos.setXYZ(i,x*k,y*k,z*k);}hillGeometry.computeVertexNormals();const hillMat=new THREE.MeshStandardMaterial({color:0x596b58,roughness:1,flatShading:true});const hills=new THREE.InstancedMesh(hillGeometry,hillMat,90);const hillDummy=new THREE.Object3D();for(let i=0;i<90;i++){const angle=random()*Math.PI*2;const radius=1050+random()*420;const height=70+random()*180;hillDummy.position.set(Math.cos(angle)*radius,height*.25,Math.sin(angle)*radius);hillDummy.scale.set(90+random()*180,height,90+random()*180);hillDummy.rotation.y=random()*Math.PI;hillDummy.updateMatrix();hills.setMatrixAt(i,hillDummy.matrix);}hills.instanceMatrix.needsUpdate=true;hills.castShadow=true;scene.add(hills);const treeMat=new THREE.MeshPhysicalMaterial({color:0x28543b,roughness:.82,transmission:.08,ior:1.33,thickness:.35,attenuationColor:new THREE.Color(0x477b3d),attenuationDistance:5});treeMat.onBeforeCompile=(shader)=>{shader.vertexShader=shader.vertexShader.replace("#include <common>","#include <common>\nuniform float uWindTime;uniform float uWindStrength;").replace("#include <begin_vertex>",`#include <begin_vertex>\nfloat windPhase=position.x*.035+position.z*.021+uWindTime*.9;transformed.x+=sin(windPhase)*max(position.y,0.0)*.075*uWindStrength;transformed.z+=cos(windPhase*.73)*max(position.y,0.0)*.035*uWindStrength;`);shader.uniforms.uWindTime=windUniforms.time;shader.uniforms.uWindStrength=windUniforms.strength;};treeMat.customProgramCacheKey=()=>"motorverse-wind-canopy-v1";const trunkMat=new THREE.MeshStandardMaterial({color:0x574333});
 const trunkGeometry=new THREE.CylinderGeometry(.3,.45,3,8);const canopyGeometry=new THREE.SphereGeometry(2.8,10,8);quantizeGeometry(trunkGeometry);quantizeGeometry(canopyGeometry);
 const treeScatter=poissonDiskSample(900,900,47,20261227,22);let placedTrees=0;for(const point of treeScatter){if(placedTrees>=180)break;const x=point.x-450,z=point.y-450;if(Math.hypot(x,z)>420)continue;if((Math.abs(x)<170&&Math.abs(z)<170)||isRoadCorridor(x,z,19)||nearScenicRoad(x,z,20))continue;getWorldChunk(x,z).trees.push({x,z});world.createCollider(RAPIER.ColliderDesc.cylinder(1.5,.45).setTranslation(x,1.5,z).setFriction(.85),worldGeometryBody);placedTrees++;}
 const treeShape=new THREE.Shape();treeShape.moveTo(0,1);treeShape.lineTo(-.58,.48);treeShape.lineTo(-.25,.48);treeShape.lineTo(-.82,.12);treeShape.lineTo(-.32,.12);treeShape.lineTo(-.95,-.2);treeShape.lineTo(.95,-.2);treeShape.lineTo(.32,.12);treeShape.lineTo(.82,.12);treeShape.lineTo(.25,.48);treeShape.lineTo(.58,.48);treeShape.closePath();
 const billboardGeometry=new THREE.ShapeGeometry(treeShape);
 const billboardMaterial=new THREE.MeshBasicMaterial({color:0x28543b,side:THREE.DoubleSide});
 const treeLodChunks:Array<{chunk:WorldChunkData;positions:Array<{x:number;z:number}>;trunk:THREE.InstancedMesh;canopy:THREE.InstancedMesh;billboards:THREE.InstancedMesh}>=[];
 const treeDummy=new THREE.Object3D();
 for(const chunk of worldChunks.values())if(chunk.trees.length){
   const trunk=new THREE.InstancedMesh(trunkGeometry,trunkMat,chunk.trees.length);
   const canopy=new THREE.InstancedMesh(canopyGeometry,treeMat,chunk.trees.length);
   const billboards=new THREE.InstancedMesh(billboardGeometry,billboardMaterial,chunk.trees.length);
   chunk.trees.forEach((tree,i)=>{
     treeDummy.position.set(tree.x,1.5,tree.z);treeDummy.scale.set(1,1,1);treeDummy.updateMatrix();trunk.setMatrixAt(i,treeDummy.matrix);
     treeDummy.position.set(tree.x,4,tree.z);treeDummy.updateMatrix();canopy.setMatrixAt(i,treeDummy.matrix);
     treeDummy.position.set(tree.x,3.5,tree.z);treeDummy.scale.set(0,0,0);treeDummy.updateMatrix();billboards.setMatrixAt(i,treeDummy.matrix);
   });
   for(const batch of [trunk,canopy,billboards]){batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();}
   trunk.castShadow=true;canopy.castShadow=true;chunk.group.add(trunk,canopy,billboards);
   treeLodChunks.push({chunk,positions:chunk.trees,trunk,canopy,billboards});
 }
 await setLoadingStage(78,"GROWING THE ENVIRONMENT","Preparing trees and world detail");
 const lodDummy=new THREE.Object3D();const hiddenScale=new THREE.Vector3(0,0,0);let lastLodUpdate=0;
 function updateTreeLod(now:number,quality:string,distanceLimit:number){
   if(now-lastLodUpdate<220)return;lastLodUpdate=now;
   const origin={x:camera.position.x,y:camera.position.y,z:camera.position.z};
   for(const entry of treeLodChunks)for(let i=0;i<entry.positions.length;i++){
     const p=entry.positions[i];const dx=camera.position.x-p.x,dz=camera.position.z-p.z;const distance=Math.hypot(dx,dz);
     const tier=Math.max(getLodTier(distance,quality as "low"|"medium"|"high"|"ultra"|"extreme"),getChunkLodTier(distance,distanceLimit));
     const blocked=tier>=2&&isOccludedByAabb(origin,{x:p.x,y:3.5,z:p.z},buildingOccluders);
     const showFull=tier<=1&&!blocked;
     lodDummy.rotation.set(0,0,0);lodDummy.position.set(p.x,1.5,p.z);lodDummy.scale.copy(showFull?new THREE.Vector3(1,1,1):hiddenScale);lodDummy.updateMatrix();entry.trunk.setMatrixAt(i,lodDummy.matrix);
     lodDummy.position.set(p.x,4,p.z);lodDummy.updateMatrix();entry.canopy.setMatrixAt(i,lodDummy.matrix);
     const showBillboard=tier===2&&!blocked&&distance<distanceLimit;
     lodDummy.position.set(p.x,3.5,p.z);lodDummy.rotation.set(0,Math.atan2(camera.position.x-p.x,camera.position.z-p.z),0);lodDummy.scale.set(showBillboard?8:0,showBillboard?9:0,1);lodDummy.updateMatrix();entry.billboards.setMatrixAt(i,lodDummy.matrix);
   }
   for(const entry of treeLodChunks)for(const batch of [entry.trunk,entry.canopy,entry.billboards])batch.instanceMatrix.needsUpdate=true;
 }
 const worldFrustum=new THREE.Frustum();const worldProjectionView=new THREE.Matrix4();const chunkSphere=new THREE.Sphere(new THREE.Vector3(),CHUNK_SIZE*.72);let lastWorldStreamUpdate=0;
 function updateWorldStreaming(now:number,distanceLimit:number){
   if(now-lastWorldStreamUpdate<100)return;lastWorldStreamUpdate=now;
   camera.updateMatrixWorld(true);worldProjectionView.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);worldFrustum.setFromProjectionMatrix(worldProjectionView);
   const cameraPoint={x:camera.position.x,z:camera.position.z};
   for(const chunk of worldChunks.values()){
     chunkSphere.center.set(chunk.centerX,35,chunk.centerZ);
     const distance=Math.hypot(chunk.centerX-camera.position.x,chunk.centerZ-camera.position.z);
     const inRange=isChunkWithinRenderDistance(cameraPoint,{x:chunk.centerX,z:chunk.centerZ},CHUNK_SIZE,distanceLimit);
     const inView=worldFrustum.intersectsSphere(chunkSphere);
     const nearby=distance<CHUNK_SIZE*.72;
     chunk.group.visible=inRange&&(inView||distance<CHUNK_SIZE*1.35);
     const facadeDetailVisible=distance<distanceLimit*.62;
     for(const detail of chunk.detailObjects)detail.visible=facadeDetailVisible;
   }
 }

 // Remaining city chunks are generated after the player can already drive.
 // Only one chunk is built per task, allowing the render loop to keep running.
 async function streamDistantWorld(){
   const pending:Array<{cx:number;cz:number}>=[];
   for(let cx=-3;cx<=2;cx++)for(let cz=-3;cz<=2;cz++){
     const centerX=cx*CHUNK_SIZE+CHUNK_SIZE/2,centerZ=cz*CHUNK_SIZE+CHUNK_SIZE/2;
     if(Math.hypot(centerX,centerZ)+CHUNK_SIZE*.72<=460)continue;
     pending.push({cx,cz});
   }
   let completed=0;
   streamStatus.hidden=false;
   streamStatus.textContent="CITY STREAMING · 0 / "+pending.length;
   while(pending.length){
     pending.sort((a,b)=>Math.hypot(a.cx*CHUNK_SIZE+CHUNK_SIZE/2-car.position.x,a.cz*CHUNK_SIZE+CHUNK_SIZE/2-car.position.z)-Math.hypot(b.cx*CHUNK_SIZE+CHUNK_SIZE/2-car.position.x,b.cz*CHUNK_SIZE+CHUNK_SIZE/2-car.position.z));
     const next=pending.shift()!;
     const chunk=getWorldChunk(next.cx*CHUNK_SIZE+CHUNK_SIZE/2,next.cz*CHUNK_SIZE+CHUNK_SIZE/2);
     const perMaterial=mats.map(()=>[] as Array<{x:number;z:number;h:number;w:number;d:number}>);
     for(let x=-1350;x<=1350;x+=90)for(let z=-1350;z<=1350;z+=90){
       if(Math.floor(x/CHUNK_SIZE)!==next.cx||Math.floor(z/CHUNK_SIZE)!==next.cz||Math.hypot(x,z)<=460)continue;
       if(Math.abs(x)<145&&Math.abs(z)<145||Math.hypot(x-165,z-190)<58||missionGivers.some(g=>Math.hypot(x-g.x,z-g.z)<24)||isRoadCorridor(x,z,22)||nearScenicRoad(x,z,28)||random()<.22)continue;
       const height=18+random()*92,width=22+random()*22,depth=22+random()*22,materialIndex=Math.floor(random()*mats.length);
       const building={x,z,h:height,w:width,d:depth};perMaterial[materialIndex].push(building);chunk.buildings[materialIndex].push(building);
       buildingOccluders.push({x,y:0,z,width,height:height,depth});
       world.createCollider(RAPIER.ColliderDesc.cuboid(width/2,height/2,depth/2).setTranslation(x,height/2,z).setFriction(.9),worldGeometryBody);
     }
     for(let materialIndex=0;materialIndex<perMaterial.length;materialIndex++){
       const items=perMaterial[materialIndex];if(!items.length)continue;
       const batch=new THREE.InstancedMesh(unitBuilding,mats[materialIndex],items.length);
       items.forEach((item,index)=>{buildingDummy.position.set(item.x,item.h/2,item.z);buildingDummy.scale.set(item.w,item.h,item.d);buildingDummy.updateMatrix();batch.setMatrixAt(index,buildingDummy.matrix);});
       batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();batch.castShadow=true;batch.receiveShadow=true;chunk.group.add(batch);
     }
     // A modest local tree batch is cheaper than preparing the entire forest before play.
     for(let attempt=0;attempt<18;attempt++){
       const x=next.cx*CHUNK_SIZE+random()*CHUNK_SIZE,z=next.cz*CHUNK_SIZE+random()*CHUNK_SIZE;
       if(x< -1350||x>1350||z< -1350||z>1350||Math.hypot(x,z)<=420||isRoadCorridor(x,z,19)||nearScenicRoad(x,z,20))continue;
       chunk.trees.push({x,z});
       world.createCollider(RAPIER.ColliderDesc.cylinder(1.5,.45).setTranslation(x,1.5,z).setFriction(.85),worldGeometryBody);
     }
     if(chunk.trees.length){
       const trunk=new THREE.InstancedMesh(trunkGeometry,trunkMat,chunk.trees.length);
       const canopy=new THREE.InstancedMesh(canopyGeometry,treeMat,chunk.trees.length);
       const billboards=new THREE.InstancedMesh(billboardGeometry,billboardMaterial,chunk.trees.length);
       chunk.trees.forEach((tree,index)=>{
         treeDummy.position.set(tree.x,1.5,tree.z);treeDummy.scale.set(1,1,1);treeDummy.updateMatrix();trunk.setMatrixAt(index,treeDummy.matrix);
         treeDummy.position.set(tree.x,4,tree.z);treeDummy.updateMatrix();canopy.setMatrixAt(index,treeDummy.matrix);
         treeDummy.position.set(tree.x,3.5,tree.z);treeDummy.scale.set(0,0,0);treeDummy.updateMatrix();billboards.setMatrixAt(index,treeDummy.matrix);
       });
       for(const batch of [trunk,canopy,billboards]){batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();}
       trunk.castShadow=true;canopy.castShadow=true;chunk.group.add(trunk,canopy,billboards);
       treeLodChunks.push({chunk,positions:chunk.trees,trunk,canopy,billboards});
     }
     completed++;
     streamStatus.textContent="CITY STREAMING · "+completed+" / "+(completed+pending.length);
     await new Promise<void>(resolve=>window.setTimeout(resolve,18));
   }
   streamStatus.hidden=true;
 }
 const car=new THREE.Group();scene.add(car);const shadowPixels=new Uint8Array(64*64*4);for(let y=0;y<64;y++)for(let x=0;x<64;x++){const dx=(x-31.5)/31.5,dy=(y-31.5)/31.5;const a=Math.max(0,1-(dx*dx+dy*dy));const i=(y*64+x)*4;shadowPixels[i]=5;shadowPixels[i+1]=8;shadowPixels[i+2]=12;shadowPixels[i+3]=Math.round(a*a*105);}const contactTexture=new THREE.DataTexture(shadowPixels,64,64,THREE.RGBAFormat);contactTexture.needsUpdate=true;const contactShadow=new THREE.Mesh(new THREE.PlaneGeometry(3.5,5.4),new THREE.MeshBasicMaterial({map:contactTexture,transparent:true,depthWrite:false,toneMapped:false}));contactShadow.rotation.x=-Math.PI/2;contactShadow.position.y=.025;contactShadow.renderOrder=1;car.add(contactShadow);
 const smokeMaterial=new THREE.MeshBasicMaterial({color:0x858b90,transparent:true,opacity:.24,depthWrite:false});const smokeBatch=new THREE.InstancedMesh(new THREE.SphereGeometry(.28,6,5),smokeMaterial,32);smokeBatch.frustumCulled=false;scene.add(smokeBatch);const smokePool=Array.from({length:32},()=>({position:new THREE.Vector3(),life:0}));const smokeDummy=new THREE.Object3D();const smokeLocal=new THREE.Vector3();let smokeCursor=0,smokeTimer=0;
 function updateSmoke(dt:number,drifting:boolean){smokeTimer+=dt;if(drifting&&smokeTimer>.085){smokeTimer=0;for(const side of [-.82,.82]){const particle=smokePool[smokeCursor];smokeCursor=(smokeCursor+1)%smokePool.length;smokeLocal.set(side,.35,-1.72).applyQuaternion(car.quaternion);particle.position.copy(car.position).add(smokeLocal);particle.life=1;}}for(let i=0;i<smokePool.length;i++){const particle=smokePool[i];particle.life=Math.max(0,particle.life-dt*.72);smokeDummy.position.copy(particle.position);const scale=particle.life*1.8;smokeDummy.scale.setScalar(scale);smokeDummy.updateMatrix();smokeBatch.setMatrixAt(i,smokeDummy.matrix);}smokeBatch.instanceMatrix.needsUpdate=true;}
 const paint=new THREE.MeshPhysicalMaterial({color:0xb81724,metalness:.72,roughness:.22,clearcoat:1,clearcoatRoughness:.08,envMapIntensity:1.7});const dark=new THREE.MeshStandardMaterial({color:0x101820,metalness:.35,roughness:.72});const glass=new THREE.MeshPhysicalMaterial({color:0x183849,metalness:.32,roughness:.08,clearcoat:1,clearcoatRoughness:.025,envMapIntensity:1.8});const rimMat=new THREE.MeshStandardMaterial({color:0xb8c2ca,metalness:.85,roughness:.25});const trimMat=new THREE.MeshStandardMaterial({color:0x171b20,metalness:.45,roughness:.35});const pillarMat=new THREE.MeshStandardMaterial({color:0x111a22,metalness:.65,roughness:.3});const bodyShape=new THREE.Shape();bodyShape.moveTo(-.62,-2.2);bodyShape.lineTo(.62,-2.2);bodyShape.lineTo(.92,-1.55);bodyShape.lineTo(1.02,-.75);bodyShape.lineTo(1.02,1.35);bodyShape.lineTo(.82,2.05);bodyShape.lineTo(-.82,2.05);bodyShape.lineTo(-1.02,1.35);bodyShape.lineTo(-1.02,-.75);bodyShape.lineTo(-.92,-1.55);bodyShape.closePath();const bodyGeometry=new THREE.ExtrudeGeometry(bodyShape,{depth:.55,bevelEnabled:true,bevelSegments:4,steps:1,bevelSize:.075,bevelThickness:.07});bodyGeometry.rotateX(Math.PI/2);bodyGeometry.computeVertexNormals();const body=new THREE.Mesh(bodyGeometry,paint);body.position.y=1.04;body.castShadow=true;body.receiveShadow=true;car.add(body);const cabinShape=new THREE.Shape();cabinShape.moveTo(-.77,0);cabinShape.lineTo(.77,0);cabinShape.lineTo(.67,.34);cabinShape.lineTo(.49,.72);cabinShape.lineTo(-.49,.72);cabinShape.lineTo(-.69,.34);cabinShape.closePath();const cabinGeometry=new THREE.ExtrudeGeometry(cabinShape,{depth:1.52,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.035,bevelThickness:.035});const cabin=new THREE.Mesh(cabinGeometry,glass);cabin.position.set(0,1.02,-.94);cabin.castShadow=true;car.add(cabin);const sideWindowShape=new THREE.Shape();sideWindowShape.moveTo(-.57,.02);sideWindowShape.lineTo(.57,.02);sideWindowShape.lineTo(.43,.34);sideWindowShape.lineTo(-.42,.34);sideWindowShape.closePath();const sideWindowGeo=new THREE.ShapeGeometry(sideWindowShape);const sideWindowMat=new THREE.MeshPhysicalMaterial({color:0x477084,metalness:.28,roughness:.08,clearcoat:1,clearcoatRoughness:.025,envMapIntensity:2,side:THREE.DoubleSide});for(const side of [-1,1]){const sideWindow=new THREE.Mesh(sideWindowGeo,sideWindowMat);sideWindow.rotation.y=side*Math.PI/2;sideWindow.position.set(side*.79,1.38,-.12);car.add(sideWindow);const windowTrim=new THREE.Mesh(new THREE.BoxGeometry(.035,.43,1.25),pillarMat);windowTrim.position.set(side*.805,1.39,-.12);car.add(windowTrim);}for(const side of [-1,1]){const pillar=new THREE.Mesh(new THREE.BoxGeometry(.075,.72,.09),pillarMat);pillar.position.set(side*.68,1.38,.36);pillar.rotation.x=-.25;car.add(pillar);const rearPillar=new THREE.Mesh(new THREE.BoxGeometry(.075,.65,.09),pillarMat);rearPillar.position.set(side*.57,1.35,-.83);rearPillar.rotation.x=.28;car.add(rearPillar);const sill=new THREE.Mesh(new THREE.BoxGeometry(.12,.18,2.1),trimMat);sill.position.set(side*.98,.52,-.12);car.add(sill);const doorLine=new THREE.Mesh(new THREE.BoxGeometry(.018,.34,1.12),pillarMat);doorLine.position.set(side*1.015,.78,-.12);car.add(doorLine);const handle=new THREE.Mesh(new THREE.BoxGeometry(.16,.035,.045),rimMat);handle.position.set(side*1.025,.94,-.28);car.add(handle);}const wheelGeo=new THREE.CylinderGeometry(.46,.46,.31,32);wheelGeo.rotateZ(Math.PI/2);const wheels:THREE.Mesh[]=[];const steeringPivots:THREE.Group[]=[];for(const x of [-1.12,1.12])for(const z of [-1.35,1.35]){const pivot=new THREE.Group();pivot.position.set(x,0,z);car.add(pivot);steeringPivots.push(pivot);const w=new THREE.Mesh(wheelGeo,dark);pivot.add(w);wheels.push(w);}
 for(const w of wheels){const rim=new THREE.Mesh(new THREE.CylinderGeometry(.285,.285,.325,32),rimMat);rim.rotation.z=Math.PI/2;w.add(rim);const hub=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,.34,20),new THREE.MeshStandardMaterial({color:0x303941,metalness:.9,roughness:.22}));hub.rotation.z=Math.PI/2;w.add(hub);const spokeMat=new THREE.MeshStandardMaterial({color:0xd4dbe0,metalness:.9,roughness:.2});for(let spoke=0;spoke<10;spoke++){const bar=new THREE.Mesh(new THREE.BoxGeometry(.035,.255,.045),spokeMat);bar.position.set(0,Math.sin(spoke*Math.PI/5)*.14,Math.cos(spoke*Math.PI/5)*.14);bar.rotation.x=spoke*Math.PI/5;w.add(bar);}const brake=new THREE.Mesh(new THREE.CylinderGeometry(.235,.235,.035,28),new THREE.MeshStandardMaterial({color:0x606a72,metalness:.8,roughness:.35}));brake.rotation.z=Math.PI/2;brake.position.x=.02;w.add(brake);const caliper=new THREE.Mesh(new THREE.BoxGeometry(.11,.19,.13),new THREE.MeshStandardMaterial({color:0xb62925,metalness:.35,roughness:.5}));caliper.position.set(.17,.15,0);w.add(caliper);const sidewall=new THREE.Mesh(new THREE.TorusGeometry(.355,.035,8,32),dark);sidewall.rotation.y=Math.PI/2;w.add(sidewall);for(let tread=0;tread<24;tread++){const stripe=new THREE.Mesh(new THREE.BoxGeometry(.018,.018,.09),dark);stripe.position.set(0,.455*Math.sin(tread*Math.PI/12),.455*Math.cos(tread*Math.PI/12));w.add(stripe);}}
 const spoiler=new THREE.Mesh(new THREE.BoxGeometry(1.8,.09,.32),trimMat);spoiler.position.set(0,1.48,-2.02);car.add(spoiler);
 for(const x of [-.67,.67]){const support=new THREE.Mesh(new THREE.BoxGeometry(.07,.3,.08),trimMat);support.position.set(x,1.31,-1.94);car.add(support);}
 const lampMat=new THREE.MeshStandardMaterial({color:0xfff1c9,emissive:0xffd78a,emissiveIntensity:1.2});
 const tailMat=new THREE.MeshStandardMaterial({color:0x9f0713,emissive:0x6d0008,emissiveIntensity:.45});
 const tailLamps:THREE.Mesh[]=[];
 for(const x of [-.72,.72]){
   const head=new THREE.Mesh(new THREE.BoxGeometry(.52,.15,.055),new THREE.MeshPhysicalMaterial({color:0xdcecff,metalness:.2,roughness:.08,clearcoat:1,emissive:0x9bbde8,emissiveIntensity:.22}));head.position.set(x,.91,2.19);car.add(head);const led=new THREE.Mesh(new THREE.BoxGeometry(.4,.025,.025),lampMat);led.position.set(x,.94,2.225);car.add(led);
   const tail=new THREE.Mesh(new THREE.BoxGeometry(.48,.17,.045),tailMat);tail.position.set(x,.91,-2.19);car.add(tail);tailLamps.push(tail);
 }
 for(const x of [-.72,.72]){const mirror=new THREE.Mesh(new THREE.BoxGeometry(.22,.13,.3),paint);mirror.position.set(x*1.42,1.28,.72);car.add(mirror);const mirrorGlass=new THREE.Mesh(new THREE.BoxGeometry(.16,.075,.012),new THREE.MeshPhysicalMaterial({color:0x91b4c6,metalness:.8,roughness:.12,clearcoat:1}));mirrorGlass.position.set(x*1.42,1.29,.87);car.add(mirrorGlass);const arch=new THREE.Mesh(new THREE.TorusGeometry(.5,.065,8,36,Math.PI),trimMat);arch.rotation.y=Math.PI/2;arch.position.set(x*1.4,.02,1.35);car.add(arch);const rearArch=arch.clone();rearArch.position.z=-1.35;car.add(rearArch);}const splitter=new THREE.Mesh(new THREE.BoxGeometry(2.05,.09,.38),trimMat);splitter.position.set(0,.39,2.08);car.add(splitter);const grille=new THREE.Mesh(new THREE.BoxGeometry(.8,.2,.035),new THREE.MeshStandardMaterial({color:0x080c10,metalness:.25,roughness:.8}));grille.position.set(0,.62,2.205);car.add(grille);const diffuser=new THREE.Mesh(new THREE.BoxGeometry(1.5,.12,.38),trimMat);diffuser.position.set(0,.37,-2.05);car.add(diffuser);
 const exhaustMat=new THREE.MeshStandardMaterial({color:0x9ba4aa,metalness:.9,roughness:.2});
 for(const x of [-.62,.62]){const ex=new THREE.Mesh(new THREE.CylinderGeometry(.075,.09,.22,10),exhaustMat);ex.rotation.x=Math.PI/2;ex.position.set(x,.48,-2.2);car.add(ex);}
 const rb=world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(0,.45,12).setLinearDamping(.12).setAngularDamping(.75).setCcdEnabled(true));rb.setAdditionalMass(1150,true);world.createCollider(RAPIER.ColliderDesc.cuboid(1.02,.52,2.02).setTranslation(0,.12,0).setFriction(1.05).setRestitution(.01),rb);
 await setLoadingStage(89,"PREPARING YOUR CAR","Setting up vehicle physics and controls");
 const keys=new Set<string>();
 const preventCodes=new Set(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space","ShiftLeft","ShiftRight"]);
 function resetCar(){rb.setTranslation({x:0,y:.45,z:12},true);rb.setRotation({x:0,y:0,z:0,w:1},true);rb.setLinvel({x:0,y:0,z:0},true);rb.setAngvel({x:0,y:0,z:0},true);vehicle.reset();driveSpeed=0;steeringAngle=0;visualPitch=0;visualRoll=0;keys.clear();}
 resetButton.addEventListener("click",resetCar);
 addEventListener("keydown",e=>{keys.add(e.code);if(e.code==="KeyC")toggleCamera();if(e.code==="KeyR")resetCar();if(e.code==="KeyE")interactNearby();if(preventCodes.has(e.code))e.preventDefault();},{passive:false});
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
 let fpsFrames=0,fpsLast=performance.now();let minimapLast=0;
 let physicsAccumulator=0;
 const physicsStep=1/240;
 let driveSpeed=0;
 let steeringAngle=0;
 const vehicle=new ArcadeVehicleController(world,rb);
 const gltfLoader=new GLTFLoader();
 const tweenGroup=new TweenGroup();
 const carModelCache=new Map<string,{root:THREE.Group;mixer:THREE.AnimationMixer|null}>();
 let activeCarModel:THREE.Group|null=null;
 let activeModelMixer:THREE.AnimationMixer|null=null;
 function applyCarPerformance(carInfo:{power:number;grip:number;handling:number}){vehicle.setPerformance({power:carInfo.power,grip:carInfo.grip,handling:carInfo.handling});}
 async function loadCarModel(carId:string){
   const carInfo=CAR_CATALOG.find(item=>item.id===carId)||CAR_CATALOG[0];
   try{
     let cached=carModelCache.get(carId);
     if(!cached){
       let gltf;
       try{gltf=await gltfLoader.loadAsync(carInfo.model);}
       catch(primaryError){
         console.warn("Primary CC0 drivable model host failed; trying the CC0 static fallback.",primaryError);
         gltf=await gltfLoader.loadAsync("https://cdn.mint.gg/owned-artifacts/a60a5a2cef62fb81063937cdadca51d8dce06bd6f2336c466f22bbfd9282a922");
       }
       const modelRoot=gltf.scene;
       const originalBounds=new THREE.Box3().setFromObject(modelRoot);
       const originalSize=originalBounds.getSize(new THREE.Vector3());
       const longest=Math.max(originalSize.x,originalSize.z);
       if(longest<.01)throw new Error("Car model has invalid dimensions");
       modelRoot.scale.setScalar(4.5/longest);
       const scaledBounds=new THREE.Box3().setFromObject(modelRoot);
       const center=scaledBounds.getCenter(new THREE.Vector3());
       modelRoot.position.set(-center.x,-.43-scaledBounds.min.y+.025,-center.z);
       modelRoot.traverse(object=>{object.visible=true;const mesh=object as THREE.Mesh;if(!mesh.isMesh)return;mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;const materials=Array.isArray(mesh.material)?mesh.material:[mesh.material];const upgraded=materials.map(material=>{const physical=new THREE.MeshPhysicalMaterial().copy(material as THREE.MeshStandardMaterial);physical.clearcoat=Math.max(physical.clearcoat,.72);physical.clearcoatRoughness=.12;physical.normalMap=physical.normalMap||normalTexture;physical.roughnessMap=physical.roughnessMap||roughnessTexture;physical.normalScale.set(.035,.035);physical.envMapIntensity=1.35;if(physical.color)physical.color.set(carInfo.paintColor);return physical;});mesh.material=Array.isArray(mesh.material)?upgraded:upgraded[0];});
       const mixer=gltf.animations.length?new THREE.AnimationMixer(modelRoot):null;
       if(mixer){const drive=gltf.animations.find(clip=>clip.name.toLowerCase().includes("drive"))||gltf.animations[0];mixer.clipAction(drive).play();}
       cached={root:modelRoot,mixer};carModelCache.set(carId,cached);
     }
     if(activeCarModel&&activeCarModel.parent)activeCarModel.parent.remove(activeCarModel);
     const proceduralWheels=new Set<THREE.Object3D>(steeringPivots);for(const child of car.children)if(child!==contactShadow&&!proceduralWheels.has(child))child.visible=false;
     activeCarModel=cached.root;activeModelMixer=cached.mixer;car.add(activeCarModel);
     const targetScale=activeCarModel.scale.clone();activeCarModel.scale.setScalar(.001);new Tween(activeCarModel.scale,tweenGroup).to({x:targetScale.x,y:targetScale.y,z:targetScale.z},420).easing(Easing.Back.Out).start();
     garageStatus.textContent=carInfo.name+" 3D model loaded.";
   }catch(error){
     console.warn("Could not load external car model; keeping the built-in fallback.",error);
     garageStatus.textContent="3D model host unavailable. Built-in car remains active.";
   }
 }
 applyCarPerformance(CAR_CATALOG.find(item=>item.id===career.selectedCarId)||CAR_CATALOG[0]);
 void loadCarModel(career.selectedCarId);
 let visualPitch=0;
 let visualRoll=0;
 let previousCareerX=0,previousCareerZ=12;
 function drawWorldMap(ctx:CanvasRenderingContext2D,size:number,playerX:number,playerZ:number){
   const extent=1350,scale=size/(extent*2),toX=(x:number)=>(x+extent)*scale,toY=(z:number)=>(extent-z)*scale;
   ctx.clearRect(0,0,size,size);ctx.fillStyle="#182b2b";ctx.fillRect(0,0,size,size);
   ctx.fillStyle="#315244";ctx.fillRect(toX(-980),toY(850),270*scale,230*scale);ctx.fillRect(toX(720),toY(-470),320*scale,250*scale);
   ctx.fillStyle="#375d72";ctx.beginPath();ctx.ellipse(toX(445),toY(-420),75*scale,50*scale,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#6d8e9a";ctx.lineWidth=Math.max(1,size*.002);ctx.stroke();
   for(let x=-1260;x<1300;x+=72)for(let z=-1260;z<1300;z+=72){if(Math.abs(x)<145&&Math.abs(z)<145)continue;const nearRoad=[...roadLanes,-110,110].some(l=>Math.abs(x-l)<35||Math.abs(z-l)<35);if(nearRoad)continue;ctx.fillStyle=((Math.round(x/72)+Math.round(z/72))%2===0)?"#35444a":"#3c494d";ctx.fillRect(toX(x+7),toY(z+65),58*scale,58*scale);ctx.fillStyle="#46565a";ctx.fillRect(toX(x+15),toY(z+56),42*scale,42*scale);}
   const lanes=[...roadLanes,-110,110];ctx.lineCap="round";for(const lane of lanes){const width=(lane===-110||lane===110?18:lane===0?24:22)*scale;ctx.strokeStyle="#7a8587";ctx.lineWidth=width+5*scale;ctx.beginPath();ctx.moveTo(toX(-1350),toY(lane));ctx.lineTo(toX(1350),toY(lane));ctx.stroke();ctx.beginPath();ctx.moveTo(toX(lane),toY(-1350));ctx.lineTo(toX(lane),toY(1350));ctx.stroke();ctx.strokeStyle="#252f38";ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(toX(-1350),toY(lane));ctx.lineTo(toX(1350),toY(lane));ctx.stroke();ctx.beginPath();ctx.moveTo(toX(lane),toY(-1350));ctx.lineTo(toX(lane),toY(1350));ctx.stroke();ctx.strokeStyle="#b9b59b";ctx.lineWidth=Math.max(1,size*.0012);ctx.setLineDash([5*scale,7*scale]);ctx.beginPath();ctx.moveTo(toX(-1350),toY(lane));ctx.lineTo(toX(1350),toY(lane));ctx.stroke();ctx.beginPath();ctx.moveTo(toX(lane),toY(-1350));ctx.lineTo(toX(lane),toY(1350));ctx.stroke();ctx.setLineDash([]);}
   ctx.strokeStyle="#7a8587";ctx.lineWidth=15*scale;ctx.beginPath();ctx.moveTo(toX(165),toY(110));ctx.lineTo(toX(165),toY(164));ctx.stroke();ctx.strokeStyle="#252f38";ctx.lineWidth=10*scale;ctx.beginPath();ctx.moveTo(toX(165),toY(110));ctx.lineTo(toX(165),toY(164));ctx.stroke();
   ctx.fillStyle="#657b85";ctx.fillRect(toX(141),toY(210),48*scale,40*scale);ctx.fillStyle="#8fd8ff";ctx.fillRect(toX(148),toY(203),34*scale,26*scale);ctx.fillStyle="#f4fbff";ctx.font="bold "+Math.max(7,size*.014)+"px system-ui";ctx.textAlign="center";if(size>250)ctx.fillText("CHROME MOTORS",toX(165),toY(212));
   ctx.fillStyle="#ffca7a";ctx.strokeStyle="#fff1cf";ctx.lineWidth=Math.max(1,size*.002);ctx.beginPath();ctx.moveTo(toX(165),toY(195));ctx.lineTo(toX(172),toY(183));ctx.lineTo(toX(158),toY(183));ctx.closePath();ctx.fill();ctx.stroke();
   missionGivers.forEach(giver=>{ctx.fillStyle="#9c7ad7";ctx.strokeStyle="#f2eaff";ctx.lineWidth=Math.max(1,size*.0018);ctx.beginPath();ctx.arc(toX(giver.x),toY(giver.z),Math.max(3,size*.007),0,Math.PI*2);ctx.fill();ctx.stroke();if(size>250){ctx.fillStyle="#f1e9ff";ctx.font="bold 12px system-ui";ctx.textAlign="left";ctx.fillText(giver.name,toX(giver.x)+10,toY(giver.z)-7);}});
   ctx.fillStyle="#ff4c58";ctx.strokeStyle="#ffffff";ctx.lineWidth=Math.max(1.5,size*.0025);ctx.beginPath();ctx.arc(toX(playerX),toY(playerZ),Math.max(4,size*.009),0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle="#fff";ctx.font="bold "+Math.max(8,size*.013)+"px system-ui";ctx.textAlign="left";ctx.fillText("YOU",toX(playerX)+10,toY(playerZ)-8);ctx.strokeStyle="#d7e4e8";ctx.lineWidth=2;ctx.strokeRect(1,1,size-2,size-2);
 }
 function openMissionGiver(index:number){activeMissionGiverIndex=index;const giver=missionGivers[index];missionContactName.textContent=giver.name;missionContactRole.textContent=giver.role;missionContactIntro.textContent=giver.description;missionContactStatus.textContent="";missionPanel.hidden=false;dealershipPanel.hidden=true;careerPanel.hidden=true;mapPanel.hidden=true;updateCareerUI();const expected=Math.floor(career.missionIndex/20);if(career.missionIndex>=MISSIONS.length)missionContactStatus.textContent="The whole career is complete.";else if(index!==expected)missionContactStatus.textContent="This contact unlocks after you finish the current crew's jobs. Your next contact is "+missionGivers[expected].name+".";else if(career.missionComplete)missionContactStatus.textContent="Job complete. Collect your reward here.";else if(career.missionAccepted)missionContactStatus.textContent="You already accepted this job. Finish it, then return here.";else missionContactStatus.textContent="New job available. Accept it here to start tracking progress.";missionClaimButton.disabled=index!==expected||career.missionIndex>=MISSIONS.length||career.missionAccepted&&!career.missionComplete;missionClaimButton.textContent=career.missionComplete&&career.missionAccepted?"CLAIM ₹"+MISSIONS[career.missionIndex].reward.toLocaleString("en-IN"):career.missionAccepted?"MISSION IN PROGRESS":"ACCEPT MISSION";}
 function openDealership(){dealershipPanel.hidden=false;careerPanel.hidden=true;missionPanel.hidden=true;mapPanel.hidden=true;selectedGarageCarId=career.selectedCarId;updateCareerUI();}
 function interactNearby(){if(!nearbyInteraction)return;if(nearbyInteraction.type==="dealership")openDealership();else openMissionGiver(nearbyInteraction.index);}
 function animate(){
   requestAnimationFrame(animate);
   fpsFrames++;const fpsNow=performance.now();if(fpsNow-fpsLast>=500){const measuredFps=fpsFrames*1000/(fpsNow-fpsLast);if(!fpsCounter.hidden)fpsCounter.textContent="FPS: "+Math.round(measuredFps);fpsFrames=0;fpsLast=fpsNow;if(qualitySelect.value==="auto"){if(measuredFps<36){lowFpsStreak++;highFpsStreak=0;}else if(measuredFps>56){highFpsStreak++;lowFpsStreak=0;}else{lowFpsStreak=0;highFpsStreak=0;}const nextQuality=getAdaptiveQuality(activeQuality,measuredFps,lowFpsStreak,highFpsStreak);if(nextQuality!==activeQuality){activeQuality=nextQuality;lowFpsStreak=0;highFpsStreak=0;applyGraphicsSettings("auto");}}}
   const dt=Math.min(clock.getDelta(),.033);
   activeModelMixer?.update(dt);
   tweenGroup.update(performance.now());
   const throttle=(keys.has("ArrowUp")||keys.has("KeyW")?1:0)-(keys.has("ArrowDown")||keys.has("KeyS")?1:0);
   const steer=(keys.has("ArrowRight")||keys.has("KeyD")?1:0)-(keys.has("ArrowLeft")||keys.has("KeyA")?1:0);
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
   const careerSpeedKmh=Math.abs(driveSpeed)*3.6;
   const careerDistance=Math.hypot(p.x-previousCareerX,p.z-previousCareerZ);
   previousCareerX=p.x;previousCareerZ=p.z;
   tickCareer(career,{dt,distanceMeters:careerDistance,speedKmh:careerSpeedKmh,drifting:handbrake&&Math.abs(steer)>.12&&careerSpeedKmh>20});
   if(performance.now()-careerUiLast>150){careerUiLast=performance.now();updateCareerUI();}
   if(performance.now()-careerSaveLast>1200){careerSaveLast=performance.now();persistCareer();}
   if(performance.now()-minimapLast>120){minimapLast=performance.now();drawWorldMap(mapContext,minimap.width,p.x,p.z);if(mapOpen)drawWorldMap(worldMapContext,worldMap.width,p.x,p.z);}const dealerDistance=Math.hypot(p.x-165,p.z-190);let nearest:{type:"dealership"}|{type:"mission";index:number}|null=null;let nearestDistance=dealerDistance;if(dealerDistance<28)nearest={type:"dealership"};for(let index=0;index<missionGivers.length;index++){const giver=missionGivers[index];const d=Math.hypot(p.x-giver.x,p.z-giver.z);if(d<24&&d<nearestDistance){nearestDistance=d;nearest={type:"mission",index};}}nearbyInteraction=nearest;interactionButton.hidden=!nearest;if(nearest)interactionButton.textContent=nearest.type==="dealership"?"E · ENTER CHROME MOTORS":"E · TALK TO "+missionGivers[nearest.index].name;
   if(p.y< -5)resetCar();
   car.position.set(p.x,p.y,p.z);contactShadow.position.y=Math.max(.02,-p.y+.025);
   car.quaternion.set(r.x,r.y,r.z,r.w);
   updateSmoke(dt,handbrake&&Math.abs(steer)>0);
   steeringAngle=(vehicle.wheels[0].steering+vehicle.wheels[1].steering)*.5;
   wheels.forEach((w,i)=>{w.rotation.x=vehicle.wheels[[2,0,3,1][i]].spin;});
   steeringPivots.forEach((pivot,i)=>{const wheel=vehicle.wheels[[2,0,3,1][i]];pivot.position.y=-wheel.compression;pivot.rotation.y=wheel.steering;});
   tailLamps.forEach(l=>{(l.material as THREE.MeshStandardMaterial).emissiveIntensity=(braking||handbrake)?1.2:0.28;});
   const speedKmh=Math.abs(driveSpeed)*3.6;speedEl.textContent=String(Math.round(speedKmh)).padStart(3,"0");
   audio.update(speedKmh,Math.max(0,throttle),handbrake&&Math.abs(steer)>0);
   target.set(0,mode?2.15:5.3,mode?1:-10.5).applyQuaternion(car.quaternion).add(car.position);
   camera.position.lerp(target,mode?.24:1-Math.pow(.003,dt));
   const shake=getCameraShake(speedKmh,handbrake&&Math.abs(steer)>0,clock.elapsedTime);camera.position.x+=shake.x;camera.position.y+=shake.y;camera.position.z+=shake.z;
   look.copy(car.position).add(mode?forward.clone().multiplyScalar(18):new THREE.Vector3(0,1.1,0));
   camera.lookAt(look);
   camera.updateMatrixWorld(true);
   updateWorldStreaming(performance.now(),renderDistance);
   updateTreeLod(performance.now(),activeQuality,renderDistance);cinematicPass.uniforms.uSpeed.value=Math.min(1,Math.max(0,(Math.abs(driveSpeed)-22)/55));const sunScreen=sun.position.clone().project(camera);cinematicPass.uniforms.uSun.value.set((sunScreen.x+1)*.5,(sunScreen.y+1)*.5);
   (caustics.material as THREE.ShaderMaterial).uniforms.time.value=clock.elapsedTime;waterShader.uniforms.uTime.value=clock.elapsedTime;cloudUniforms.time.value=clock.elapsedTime;windUniforms.time.value=clock.elapsedTime;volumetricFogUniforms.time.value=clock.elapsedTime;for(const rig of npcArmRigs){const root={x:rig.side*.36,y:1.36,z:.02};const wave=Math.sin(clock.elapsedTime*1.8+rig.index)*.12;const target={x:rig.side*.72,y:rig.side>0?1.9+wave:1.02,z:rig.side>0?.34:.12};const solved=solveTwoBoneIK(root,target,.58,.54,{x:rig.side*.2,y:0,z:1});const shoulder=new THREE.Vector3(root.x,root.y,root.z),elbow=new THREE.Vector3(solved.joint.x,solved.joint.y,solved.joint.z),wrist=new THREE.Vector3(solved.end.x,solved.end.y,solved.end.z);placeBone(rig.upper,shoulder,elbow);placeBone(rig.lower,elbow,wrist);}
   if(isTouchDevice){renderer.render(scene,camera);}else{composer.render();}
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
 await setLoadingStage(96,"FINALIZING THE GAME","Finishing materials and preparing the first frame");
 if(!isTouchDevice)installVolumetricFog();const detailMaterials=new Set<THREE.Material>();scene.traverse(object=>{const mesh=object as THREE.Mesh;if(!mesh.isMesh)return;const materials=Array.isArray(mesh.material)?mesh.material:[mesh.material];for(const material of materials){if(detailMaterials.has(material))continue;detailMaterials.add(material);const standard=material as THREE.MeshStandardMaterial;if(standard.isMeshStandardMaterial){if(!standard.normalMap)standard.normalMap=normalTexture;if(!standard.roughnessMap)standard.roughnessMap=roughnessTexture;standard.normalScale.set(Math.min(standard.normalScale.x||.08,.08),Math.min(standard.normalScale.y||.08,.08));const previousCompile=standard.onBeforeCompile;standard.onBeforeCompile=(shader,activeRenderer)=>{previousCompile.call(standard,shader,activeRenderer);shader.fragmentShader=shader.fragmentShader.replace("#include <color_fragment>","#include <color_fragment>\\nfloat motorNoise=sin(vUv.x*913.0+sin(vUv.y*617.0))*sin(vUv.y*827.0);diffuseColor.rgb*=0.985+motorNoise*0.015;");};standard.customProgramCacheKey=()=>"motorverse-volumetric-fog-grain-v2";standard.needsUpdate=true;}}});
 animate();
 await setLoadingStage(100,"ENGINE READY","Your world is ready. Have a safe drive.");
  loading.classList.add("loading-done");
  window.setTimeout(()=>loading.remove(),260);
  void streamDistantWorld();
 addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.far=renderDistance;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);composer.setSize(innerWidth,innerHeight);ssaoPass.setSize(innerWidth,innerHeight);animePass.uniforms.uResolution.value.set(innerWidth*renderer.getPixelRatio(),innerHeight*renderer.getPixelRatio());});
}
boot().catch(e=>{console.error(e);loading.textContent="GAME FAILED TO START";});
