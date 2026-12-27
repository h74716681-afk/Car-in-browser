export interface ProceduralSurfaceMaps {
  size: number;
  normal: Uint8Array;
  roughness: Uint8Array;
}
export declare function createProceduralSurfaceMaps(size?: number, seed?: number): ProceduralSurfaceMaps;
