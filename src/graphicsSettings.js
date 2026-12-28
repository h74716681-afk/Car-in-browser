export const GRAPHICS_PRESETS = ["low", "medium", "high", "ultra", "extreme"];

const PRESETS = {
  low:     { pixelRatio: 0.8, shadowMapSize: 512, bloom: 0, ambientOcclusion: false, fogDensity: 0.00065, reflectionSize: 0, volumetricFog: 0, motionBlur: false },
  medium:  { pixelRatio: 1, shadowMapSize: 768, bloom: 0.1, ambientOcclusion: false, fogDensity: 0.0008, reflectionSize: 128, volumetricFog: 0.18, motionBlur: false },
  high:    { pixelRatio: 1.2, shadowMapSize: 1536, bloom: 0.14, ambientOcclusion: true, fogDensity: 0.0010, reflectionSize: 256, volumetricFog: 0.3, motionBlur: true },
  ultra:   { pixelRatio: 1.45, shadowMapSize: 2048, bloom: 0.19, ambientOcclusion: true, fogDensity: 0.00125, reflectionSize: 384, volumetricFog: 0.48, motionBlur: true },
  extreme: { pixelRatio: 1.6, shadowMapSize: 2048, bloom: 0.24, ambientOcclusion: true, fogDensity: 0.00145, reflectionSize: 512, volumetricFog: 0.62, motionBlur: true }
};

export function getGraphicsPreset(name) {
  return PRESETS[name] ?? PRESETS.high;
}

const QUALITY_ORDER = ["low", "medium", "high", "ultra", "extreme"];

export function getAdaptiveQuality(currentQuality, fps, lowFpsFrames = 0, highFpsFrames = 0) {
  const currentIndex = QUALITY_ORDER.indexOf(currentQuality);
  if (currentIndex < 0) return "medium";
  if (!Number.isFinite(fps)) return currentQuality;

  if (fps < 36 && lowFpsFrames >= 3) {
    return QUALITY_ORDER[Math.max(0, currentIndex - 1)];
  }
  if (fps > 56 && highFpsFrames >= 8) {
    return QUALITY_ORDER[Math.min(QUALITY_ORDER.length - 1, currentIndex + 1)];
  }
  return currentQuality;
}
