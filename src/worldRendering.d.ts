export type RenderQuality = "low" | "medium" | "high" | "ultra" | "extreme";
export declare function getLodTier(distance: number, quality?: RenderQuality): 0 | 1 | 2;
export declare function quantizeAttributeValue(value: number, step?: number): number;
export declare function createSeededRandom(seed: number): () => number;
export interface OcclusionBox { x: number; y: number; z: number; width: number; height: number; depth: number; }
export declare function isOccludedByAabb(origin: {x:number;y:number;z:number}, target: {x:number;y:number;z:number}, occluders: OcclusionBox[]): boolean;
