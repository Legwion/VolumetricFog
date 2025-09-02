// CONFIGURACIÓN DE RESPALDO - VALORES QUE FUNCIONABAN BIEN
// Fecha: 2 de septiembre de 2025
// Estado: Perlin noise funcionando correctamente

export const BACKUP_CONFIG = {
  // Densidad del Perlin noise
  minDensityThreshold: 8,
  maxDensityThreshold: 2,
  
  // Grid y escalas
  baseGridSize: 0.4,
  baseScaleX: 0.25,
  baseScaleY: 3.0,
  baseScaleZ: 1.0,
  
  // Tamaños
  baseSizeX: 60,
  baseSizeY: 24,
  baseSizeZ: 15,
  
  // Material
  noiseMaterialOpacity: 0.2,
  noiseMaterialColor: 0xffffff,
  
  // Posicionamiento
  noiseMeshPositionY: 12,
  
  // Visibilidad por defecto
  showNoiseMaterial: true,
  showOriginalGeometry: false,
  showBoundingBoxes: false,
  showDebugGrid: false,
  
  // Performance
  adaptiveQuality: 25,
  cubeTimeSpeed: 1.0,
  noiseTimeSpeed: 1.0
};

// INSTRUCCIONES DE RESTAURACIÓN:
// 1. Copia estos valores al app.component.ts
// 2. Reinicia el servidor de desarrollo
// 3. El Perlin noise debería funcionar correctamente
