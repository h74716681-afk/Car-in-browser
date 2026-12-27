export type GraphicsPresetName = "low" | "medium" | "high" | "ultra" | "extreme";
export interface GraphicsPreset {
  pixelRatio: number;
  shadowMapSize: number;
  bloom: number;
  ambientOcclusion: boolean;
  fogDensity: number;
  reflectionSize: number;\n  volumetricFog: number;
}
export declare const GRAPHICS_PRESETS: readonly GraphicsPresetName[];
export declare function getGraphicsPreset(name: string): GraphicsPreset;
