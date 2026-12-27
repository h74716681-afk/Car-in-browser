import test from "node:test";
import assert from "node:assert/strict";
import {poissonDiskSample,solveTwoBoneIK,sampleCatmullRom,getSplatWeights,getWindDisplacement} from "../src/advancedWorld.js";
test("Poisson scatter is deterministic and keeps minimum spacing",()=>{const a=poissonDiskSample(100,100,12,42),b=poissonDiskSample(100,100,12,42);assert.deepEqual(a,b);for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++)assert.ok(Math.hypot(a[i].x-a[j].x,a[i].y-a[j].y)>=11.999);});
test("two bone IK returns a joint at the requested upper limb length",()=>{const r=solveTwoBoneIK({x:0,y:0,z:0},{x:1,y:1,z:0},1,1);assert.ok(Math.abs(Math.hypot(r.joint.x,r.joint.y,r.joint.z)-1)<1e-6);assert.ok(r.reach);});
test("two bone IK clamps unreachable targets",()=>{const r=solveTwoBoneIK({x:0,y:0,z:0},{x:8,y:0,z:0},1,1);assert.equal(r.clamped,true);assert.ok(Math.abs(Math.hypot(r.end.x,r.end.y,r.end.z)-1.999)<1e-6);});
test("Catmull-Rom samples produce smooth intermediate road points",()=>{const p=sampleCatmullRom([{x:0,y:0,z:0},{x:10,y:0,z:0},{x:10,y:0,z:10}],8);assert.equal(p.length,17);assert.ok(p.some(v=>v.x>10&&v.z>0));});
test("splat weights are normalized",()=>{for(const [h,s] of [[0,.02],[80,.1],[180,.4]]){const w=getSplatWeights(h,s);assert.ok(Math.abs(w.grass+w.dirt+w.rock+w.snow-1)<1e-9);}});
test("wind displacement is deterministic and increases with strength",()=>{const a=getWindDisplacement(2,4,5,1,1),b=getWindDisplacement(2,4,5,1,2);assert.deepEqual(a.x*2,b.x);});
