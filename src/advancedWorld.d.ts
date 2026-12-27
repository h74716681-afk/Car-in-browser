export interface Vec3Like {x:number;y:number;z:number;}
export declare function createSeededRandom(seed?:number):()=>number;
export declare function poissonDiskSample(width:number,height:number,minDistance:number,seed?:number,attempts?:number):Array<{x:number;y:number}>;
export declare function solveTwoBoneIK(root:Vec3Like,target:Vec3Like,lengthA:number,lengthB:number,pole?:Vec3Like):{joint:Vec3Like;end:Vec3Like;reach:boolean;clamped:boolean};
export declare function sampleCatmullRom(points:Vec3Like[],segments?:number):Vec3Like[];
export declare function getSplatWeights(height:number,slope:number):{grass:number;dirt:number;rock:number;snow:number};
export declare function getWindDisplacement(x:number,y:number,z:number,time:number,strength?:number):Vec3Like;
