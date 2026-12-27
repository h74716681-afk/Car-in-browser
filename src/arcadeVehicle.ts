import * as RAPIER from "@dimforge/rapier3d-compat";
import {
  calculateAntiRollForce,
  calculateSuspensionForce,
  clampFrictionCircle,
  getAckermannAngles,
  getAirStabilization,
} from "./arcadeVehicleMath.js";
import { getDriveForce, getSteeringLimit, getDriftGrip, getHandbrakeBrakeForce, getDriftYawTorque } from "./vehicleTuning.js";

export interface ArcadeVehicleInput {
  throttle: number;
  steering: number;
  brake: boolean;
  handbrake: boolean;
}
export interface ArcadeWheelState {
  compression: number;
  steering: number;
  spin: number;
  grounded: boolean;
}
const WHEEL_ANCHORS = [
  { x: -1.0, y: 0, z: 1.42, front: true, left: true },
  { x: 1.0, y: 0, z: 1.42, front: true, left: false },
  { x: -1.0, y: 0, z: -1.42, front: false, left: true },
  { x: 1.0, y: 0, z: -1.42, front: false, left: false },
] as const;
const REST_LENGTH = 0.45;
const MAX_TRAVEL = 0.42;
const RAY_LENGTH = REST_LENGTH + MAX_TRAVEL + 0.18;
const SPRING_RATE = 17500;
const DAMPER_RATE = 2100;
const ANTI_ROLL = 2800;
const TYRE_GRIP = 1.45;
const BRAKE_FORCE = 10500;
const DOWNFORCE = 28;
const AIR_STABILIZE = 3.2;

function rotate(v: {x:number;y:number;z:number}, q: {x:number;y:number;z:number;w:number}) {
  const ix=q.w*v.x+q.y*v.z-q.z*v.y, iy=q.w*v.y+q.z*v.x-q.x*v.z;
  const iz=q.w*v.z+q.x*v.y-q.y*v.x, iw=-q.x*v.x-q.y*v.y-q.z*v.z;
  return {x:ix*q.w+iw*-q.x+iy*-q.z-iz*-q.y,y:iy*q.w+iw*-q.y+iz*-q.x-ix*-q.z,z:iz*q.w+iw*-q.z+ix*-q.y-iy*-q.x};
}
const cross=(a:{x:number;y:number;z:number},b:{x:number;y:number;z:number})=>({x:a.y*b.z-a.z*b.y,y:a.z*b.x-a.x*b.z,z:a.x*b.y-a.y*b.x});
const dot=(a:{x:number;y:number;z:number},b:{x:number;y:number;z:number})=>a.x*b.x+a.y*b.y+a.z*b.z;
const add=(a:{x:number;y:number;z:number},b:{x:number;y:number;z:number})=>({x:a.x+b.x,y:a.y+b.y,z:a.z+b.z});
const scale=(a:{x:number;y:number;z:number},s:number)=>({x:a.x*s,y:a.y*s,z:a.z*s});

export class ArcadeVehicleController {
  readonly wheels: ArcadeWheelState[] = WHEEL_ANCHORS.map(() => ({compression:0,steering:0,spin:0,grounded:false}));
  private previousCompression = [0,0,0,0];
  private speed = 0;
  private driftAmount = 0;
  private performance = { power: 1, grip: 1, handling: 1 };
  constructor(private world: RAPIER.World, private body: RAPIER.RigidBody) {}

  setPerformance(performance: { power?: number; grip?: number; handling?: number }) {
    this.performance = {
      power: Math.max(.65, Math.min(1.5, performance.power ?? 1)),
      grip: Math.max(.7, Math.min(1.4, performance.grip ?? 1)),
      handling: Math.max(.7, Math.min(1.35, performance.handling ?? 1)),
    };
  }

  step(input: ArcadeVehicleInput, dt: number) {
    const q=this.body.rotation(), p=this.body.translation(), lin=this.body.linvel(), ang=this.body.angvel();
    const up=rotate({x:0,y:1,z:0},q), down=scale(up,-1), forward=rotate({x:0,y:0,z:1},q);
    const right=rotate({x:1,y:0,z:0},q);
    const speed=dot(lin,forward); this.speed=speed;
    this.driftAmount=Math.max(0,Math.min(1,this.driftAmount+(input.handbrake&&Math.abs(speed)>4?dt*2.8:-dt*.42)));
    const driftActive=this.driftAmount>.12;
    const steerAngle=input.steering*getSteeringLimit(speed)*this.performance.handling;
    const ack=getAckermannAngles(steerAngle,2.84,2.0);
    const hits: Array<{point:{x:number;y:number;z:number};normal:{x:number;y:number;z:number};distance:number;compression:number}|null>=[];
    let grounded=0;
    for(let i=0;i<WHEEL_ANCHORS.length;i++){
      const a=WHEEL_ANCHORS[i], local={x:a.x,y:a.y,z:a.z};
      const offset=rotate(local,q), origin=add(p,add(offset,scale(up,0.12)));
      const hit=this.world.castRayAndGetNormal(new RAPIER.Ray(origin,down),RAY_LENGTH,true,undefined,undefined,undefined,this.body);
      if(!hit || dot(hit.normal,up)<0.25){hits.push(null);this.wheels[i].grounded=false;this.wheels[i].compression=0;continue;}
      const distance=Math.max(0,hit.timeOfImpact-0.12);
      const compression=Math.max(0,Math.min(MAX_TRAVEL,REST_LENGTH-distance));
      const point=add(origin,scale(down,hit.timeOfImpact));
      hits.push({point,normal:hit.normal,distance,compression});grounded++;
      this.wheels[i].grounded=true;this.wheels[i].compression=compression;
    }
    const antiFront=calculateAntiRollForce(hits[0]?.compression??0,hits[1]?.compression??0,ANTI_ROLL);
    const antiRear=calculateAntiRollForce(hits[2]?.compression??0,hits[3]?.compression??0,ANTI_ROLL);
    const anti=[antiFront.left,antiFront.right,antiRear.left,antiRear.right];
    for(let i=0;i<4;i++){
      const hit=hits[i], a=WHEEL_ANCHORS[i]; if(!hit)continue;
      const wheelVelocity=add(lin,cross(ang,{x:hit.point.x-p.x,y:hit.point.y-p.y,z:hit.point.z-p.z}));
      const compressionVelocity=(hit.compression-this.previousCompression[i])/Math.max(dt,1e-4);
      this.previousCompression[i]=hit.compression;
      const spring=2800+calculateSuspensionForce(hit.compression,compressionVelocity,SPRING_RATE,DAMPER_RATE,28000);
      const normalForce=Math.max(0,spring+anti[i]);
      if(normalForce>0)this.body.addForceAtPoint(scale(up,normalForce),hit.point,true);
      const isInner=input.steering>=0?!a.left:a.left;
      const steering=a.front?(isInner?ack.inner:ack.outer):0;
      this.wheels[i].steering=steering;
      const wheelForward=rotate({x:Math.sin(steering),y:0,z:Math.cos(steering)},q);
      const wheelRight=rotate({x:Math.cos(steering),y:0,z:-Math.sin(steering)},q);
      const vLong=dot(wheelVelocity,wheelForward), vLat=dot(wheelVelocity,wheelRight);
      const grip=getDriftGrip(!a.front,input.handbrake,TYRE_GRIP)*normalForce;
      let drive=getDriveForce(input.throttle,speed)/4;
      if(input.brake)drive-=Math.sign(vLong)*Math.min(BRAKE_FORCE/4,Math.abs(vLong)*1800);
      if(input.handbrake&&!a.front)drive-=Math.sign(vLong)*getHandbrakeBrakeForce(vLong);
      const lateralResponse=driftActive&&!a.front?540:1450;
      const tyre=clampFrictionCircle(drive,-vLat*lateralResponse,grip);
      this.body.addForceAtPoint(add(scale(wheelForward,tyre.longitudinal),scale(wheelRight,tyre.lateral)),hit.point,true);
      this.wheels[i].spin+=vLong*dt/0.43;
    }
    if(grounded>=2){
      const worldUp={x:0,y:1,z:0};
      let levelAxis=cross(up,worldUp);
      let tiltAmount=Math.acos(Math.max(-1,Math.min(1,dot(up,worldUp))));
      const axisLength=Math.hypot(levelAxis.x,levelAxis.y,levelAxis.z);
      if(axisLength<0.001 && up.y<0){levelAxis=right;tiltAmount=Math.PI;}
      else if(axisLength>0.001)levelAxis=scale(levelAxis,1/axisLength);
      const rollPitchRate={x:ang.x,y:0,z:ang.z};
      const assist=add(scale(levelAxis,Math.min(7000,tiltAmount*4200)),scale(rollPitchRate,-1450));
      this.body.addTorque(assist,true);
      const yawTorque=getDriftYawTorque(input.steering,speed,driftActive,grounded);
      if(yawTorque!==0)this.body.addTorque(scale(up,yawTorque),true);
    }
    if(grounded===0){
      const air=getAirStabilization(0,ang,AIR_STABILIZE);
      this.body.addTorque(air,true);
    } else {
      const downforce=Math.min(15000,Math.abs(speed)*Math.abs(speed)*DOWNFORCE);
      this.body.addForce(scale(up,-downforce),true);
    }
    // Gentle lateral damping prevents endless ice-like side-slip without overriding the rigid-body solver.
    if(grounded>0){
      const lateral=dot(lin,right);
      this.body.addForce(scale(right,-lateral*(driftActive?18:45)),true);
    }
  }

  reset() {
    this.previousCompression.fill(0);this.speed=0;this.driftAmount=0;
    for(const w of this.wheels){w.compression=0;w.steering=0;w.spin=0;w.grounded=false;}
  }
}
