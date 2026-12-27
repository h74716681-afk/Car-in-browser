export interface ChunkBounds { minX:number; maxX:number; minZ:number; maxZ:number; centerX:number; centerZ:number; }
export declare function getChunkKey(x:number,z:number,chunkSize?:number): string;
export declare function getChunkBounds(chunkX:number,chunkZ:number,chunkSize?:number): ChunkBounds;
export declare function isChunkWithinRenderDistance(camera:{x:number;z:number},center:{x:number;z:number},chunkSize:number,renderDistance:number): boolean;
export declare function getChunkLodTier(distance:number,renderDistance:number): 0|1|2|3;
