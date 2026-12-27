export const GRAPHICS_PRESETS = ["low", "medium", "high", "ultra", "extreme"];

const PRESETS = {
  low:     { pixelRatio: 0.8, shadowMapSize: 512, bloom: 0, ambientOcclusion: false, fogDensity: 0.00065, reflectionSize: 0, volumetricFog: 0 },
  medium:  { pixelRatio: 1, shadowMapSize: 768, bloom: 0.18, ambientOcclusion: false, fogDensity: 0.0008, reflectionSize: 128, volumetricFog: 0.18 },
  high:    { pixelRatio: 1.2, shadowMapSize: 1536, bloom: 0.28, ambientOcclusion: true, fogDensity: 0.0010, reflectionSize: 256, volumetricFog: 0.3 },
  ultra:   { pixelRatio: 1.45, shadowMapSize: 2048, bloom: 0.42, ambientOcclusion: true, fogDensity: 0.00125, reflectionSize: 384, volumetricFog: 0.48 },
  extreme: { pixelRatio: 1.6, shadowMapSize: 2048, bloom: 0.55, ambientOcclusion: true, fogDensity: 0.00145, reflectionSize: 512, volumetricFog: 0.62 }
};

export function getGraphicsPreset(name) {
  return PRESETS[name] ?? PRESETS.high;
}
