export const GRAPHICS_PRESETS = {
  low: {
    label: 'منخفض',
    pixelRatioCap: 1.0,
    shadows: false,
    shadowMapSize: 512,
    toneMappingExposure: 1.0,
    fogDensity: 0.015
  },
  medium: {
    label: 'متوسط',
    pixelRatioCap: 1.5,
    shadows: true,
    shadowMapSize: 1024,
    toneMappingExposure: 1.08,
    fogDensity: 0.0105
  },
  high: {
    label: 'أعلى جرافيك (Ultra)',
    pixelRatioCap: 2.25,
    shadows: true,
    shadowMapSize: 2048,
    toneMappingExposure: 1.18,
    fogDensity: 0.007
  }
};
