export class FPSCounter {
  private frames: number = 0;
  private lastTime: number = performance.now();
  private fps: number = 0;
  private frameTimeHistory: number[] = [];
  private maxHistorySize: number = 60; // Mantener 60 frames para promedio suave

  constructor() {}

  update(): number {
    const currentTime = performance.now();
    const deltaTime = currentTime - this.lastTime;
    
    this.frames++;
    this.frameTimeHistory.push(deltaTime);
    
    // Mantener solo los últimos frames
    if (this.frameTimeHistory.length > this.maxHistorySize) {
      this.frameTimeHistory.shift();
    }
    
    // Calcular FPS cada segundo aproximadamente
    if (deltaTime >= 16.67) { // ~60 FPS
      // Usar promedio de frame times para FPS más estable
      const avgFrameTime = this.frameTimeHistory.reduce((a, b) => a + b, 0) / this.frameTimeHistory.length;
      this.fps = Math.round(1000 / avgFrameTime);
      this.lastTime = currentTime;
    }
    
    return this.fps;
  }

  getFPS(): number {
    return this.fps;
  }

  getAverageFrameTime(): number {
    if (this.frameTimeHistory.length === 0) return 0;
    return this.frameTimeHistory.reduce((a, b) => a + b, 0) / this.frameTimeHistory.length;
  }

  reset(): void {
    this.frames = 0;
    this.lastTime = performance.now();
    this.fps = 0;
    this.frameTimeHistory = [];
  }
}
