const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function createSeededRandom(seed=1){let s=(seed>>>0)||1;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
export function poissonDiskSample(width,height,minDistance,seed=1,attempts=24){
  const w=Math.max(1,width),h=Math.max(1,height),r=Math.max(1,minDistance),cell=r/Math.SQRT2,cols=Math.ceil(w/cell),rows=Math.ceil(h/cell),grid=new Int32Array(cols*rows).fill(-1),points=[],active=[],random=createSeededRandom(seed);
  const add=(x,y)=>{const id=points.length;points.push({x,y});active.push(id);grid[Math.floor(y/cell)*cols+Math.floor(x/cell)]=id;};
  add(random()*w,random()*h);
  while(active.length){const slot=Math.floor(random()*active.length),base=points[active[slot]];let found=false;
    for(let n=0;n<attempts;n++){const angle=random()*Math.PI*2,dist=r*(1+random()),x=base.x+Math.cos(angle)*dist,y=base.y+Math.sin(angle)*dist;if(x<0||y<0||x>=w||y>=h)continue;
      const gx=Math.floor(x/cell),gy=Math.floor(y/cell);let valid=true;
      for(let yy=Math.max(0,gy-2);yy<=Math.min(rows-1,gy+2)&&valid;yy++)for(let xx=Math.max(0,gx-2);xx<=Math.min(cols-1,gx+2);xx++){const id=grid[yy*cols+xx];if(id>=0&&Math.hypot(points[id].x-x,points[id].y-y)<r){valid=false;break;}}
      if(valid){add(x,y);found=true;break;}
    }
    if(!found)active.splice(slot,1);
  }
  return points;
}
export function solveTwoBoneIK(root,target,lengthA,lengthB,pole={x:0,y:0,z:1}){
  const a=Math.max(.001,lengthA),b=Math.max(.001,lengthB),dx=target.x-root.x,dy=target.y-root.y,dz=target.z-root.z;
  const raw=Math.hypot(dx,dy,dz),distance=clamp(raw,.001,a+b-.001),ux=dx/(raw||1),uy=dy/(raw||1),uz=dz/(raw||1);
  const along=(a*a-b*b+distance*distance)/(2*distance),height=Math.sqrt(Math.max(0,a*a-along*along));
  let px=pole.x-ux*(pole.x*ux+pole.y*uy+pole.z*uz),py=pole.y-uy*(pole.x*ux+pole.y*uy+pole.z*uz),pz=pole.z-uz*(pole.x*ux+pole.y*uy+pole.z*uz),plen=Math.hypot(px,py,pz)||1;
  px/=plen;py/=plen;pz/=plen;
  const joint={x:root.x+ux*along+px*height,y:root.y+uy*along+py*height,z:root.z+uz*along+pz*height};
  const end={x:root.x+ux*distance,y:root.y+uy*distance,z:root.z+uz*distance};
  return {joint,end,reach:raw<=a+b,clamped:Math.abs(raw-distance)>1e-6};
}
export function sampleCatmullRom(points,segments=12){
  if(points.length<2)return points.map(p=>({...p}));
  const out=[],count=Math.max(1,Math.floor(segments));
  for(let i=0;i<points.length-1;i++){const p0=points[Math.max(0,i-1)],p1=points[i],p2=points[i+1],p3=points[Math.min(points.length-1,i+2)];
    for(let j=0;j<count;j++){const t=j/count,t2=t*t,t3=t2*t;const calc=k=>.5*((2*p1[k])+(-p0[k]+p2[k])*t+(2*p0[k]-5*p1[k]+4*p2[k]-p3[k])*t2+(-p0[k]+3*p1[k]-3*p2[k]+p3[k])*t3);out.push({x:calc("x"),y:calc("y"),z:calc("z")});}
  }
  out.push({...points[points.length-1]});return out;
}
export function getSplatWeights(height,slope){
  const rock=clamp((slope-.18)*3.2,0,1),snow=clamp((height-115)/75,0,1)*(1-rock),wet=clamp((.12-slope)*2,0,1)*clamp((height+15)/80,0,1),grass=Math.max(0,1-rock-snow-wet),sum=grass+rock+snow+wet||1;
  return {grass:grass/sum,dirt:wet/sum,rock:rock/sum,snow:snow/sum};
}
export function getWindDisplacement(x,y,z,time,strength=1){
  const phase=time*.9+x*.035+z*.021;return {x:Math.sin(phase)*Math.max(0,y)*.075*strength,y:0,z:Math.cos(phase*.73)*Math.max(0,y)*.035*strength};
}
