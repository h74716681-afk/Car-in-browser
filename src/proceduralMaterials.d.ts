export interface ProceduralSurfaceMaps {
  size: number;
  normal: Uint8Array;
  roughness: Uint8Array;
  ao: Uint8Array;
}
export declare function createProceduralSurfaceMaps(size?: number, seed?: number): ProceduralSurfaceMaps;

export interface ProceduralAtlas {
  size: number;
  tiles: number;
  pixels: Uint8Array;
}
export declare function createProceduralAtlas(size?: number, tiles?: number, seed?: number): ProceduralAtlas;
