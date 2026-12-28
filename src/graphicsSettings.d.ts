export type GraphicsPresetName = "low" | "medium" | "high" | "ultra" | "extreme";
export interface GraphicsPreset {
  pixelRatio: number;
  shadowMapSize: number;
  bloom: number;
  ambientOcclusion: boolean;
  fogDensity: number;
  reflectionSize: number;
  volumetricFog: number;
  motionBlur: boolean;
}
export declare const GRAPHICS_PRESETS: readonly GraphicsPresetName[];
export declare function getGraphicsPreset(name: string): GraphicsPreset;

export declare function getAdaptiveQuality(currentQuality: string, fps: number, lowFpsFrames?: number, highFpsFrames?: number): GraphicsPresetName;
