export const GRAPHICS_PRESETS = ["low", "medium", "high", "ultra", "extreme"];

const PRESETS = {
  low:     { pixelRatio: 0.75, shadowMapSize: 256, bloom: 0, ambientOcclusion: false, fogDensity: 0.0008, reflectionSize: 0 },
  medium:  { pixelRatio: 1, shadowMapSize: 512, bloom: 0.16, ambientOcclusion: false, fogDensity: 0.0012, reflectionSize: 128 },
  high:    { pixelRatio: 1.35, shadowMapSize: 1024, bloom: 0.32, ambientOcclusion: true, fogDensity: 0.00155, reflectionSize: 256 },
  ultra:   { pixelRatio: 1.8, shadowMapSize: 2048, bloom: 0.62, ambientOcclusion: true, fogDensity: 0.0019, reflectionSize: 512 },
  extreme: { pixelRatio: 2.5, shadowMapSize: 4096, bloom: 0.9, ambientOcclusion: true, fogDensity: 0.0022, reflectionSize: 1024 }
};

export function getGraphicsPreset(name) {
  return PRESETS[name] ?? PRESETS.high;
}
