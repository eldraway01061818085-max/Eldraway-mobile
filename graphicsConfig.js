export const GRAPHICS_PRESETS = {
  low: {
    label: 'منخفض',
    pixelRatioCap: 1.0,
    shadows: false,
    shadowMapSize: 512,
    toneMappingExposure: 1.05,
    fogDensity: 0.0085
  },
  medium: {
    label: 'متوسط',
    pixelRatioCap: 1.5,
    shadows: true,
    shadowMapSize: 1024,
    toneMappingExposure: 1.14,
    fogDensity: 0.006
  },
  high: {
    label: 'أعلى جرافيك (Ultra)',
    pixelRatioCap: 2.25,
    shadows: true,
    shadowMapSize: 2048,
    toneMappingExposure: 1.24,
    fogDensity: 0.0042
  }
};
