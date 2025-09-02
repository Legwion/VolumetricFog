import { Component, ElementRef, ViewChild, AfterViewInit, OnDestroy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import * as THREE from 'three';
import { OrbitControls } from 'three-stdlib';
import { createNoise3D } from 'simplex-noise';
import { CSG } from 'three-csg-ts';
import { GridHelper } from './grid-helper.component';
import { FPSCounter } from './fps-counter';

@Component({
  selector: 'app-root',
  imports: [FormsModule, CommonModule],
  template: `
    <canvas #threeCanvas></canvas>
    
    <div class="debug-panel" [class.visible]="showDebug">
      <button class="toggle-button" (click)="toggleDebug()">
        Debug Panel
      </button>
      
      <div class="panel-content" *ngIf="showDebug">
        <!-- Información de FPS -->
        <div class="control-group info-section">
          <label style="color: #ffaa00; font-weight: bold;">📊 Performance:</label>
          <div class="info-item">FPS: {{currentFPS}}</div>
          <div class="info-item">Frame Time: {{averageFrameTime.toFixed(2)}}ms</div>
          <div class="info-item">Quality: {{adaptiveQuality}}/45 (Adaptive)</div>
        </div>

        <!-- Controles de visibilidad -->
        <div class="control-group">
          <label>
            <input type="checkbox" [(ngModel)]="showNoiseMaterial" (change)="toggleNoiseMaterial()">
            Mostrar material noise
          </label>
        </div>

        <div class="control-group">
          <label>
            <input type="checkbox" [(ngModel)]="showOriginalGeometry" (change)="toggleOriginalGeometry()">
            Mostrar geometría original
          </label>
        </div>

        <div class="control-group">
          <label>
            <input type="checkbox" [(ngModel)]="showBoundingBoxes" (change)="toggleBoundingBoxes()">
            Mostrar bounding boxes
          </label>
        </div>

        <div class="control-group">
          <label>
            <input type="checkbox" [(ngModel)]="showDebugGrid" (change)="toggleDebugGrid()">
            Mostrar grid de referencia
          </label>
        </div>

        <!-- Sliders de tiempo separados -->
        <div class="control-group">
          <label for="cubeTimeSpeed">Velocidad rotación cubos:</label>
          <input type="range" id="cubeTimeSpeed"
                 [(ngModel)]="cubeTimeSpeed" 
                 min="0" max="3" step="0.1">
          <span class="value">{{cubeTimeSpeed.toFixed(1)}}</span>
        </div>

        <div class="control-group">
          <label for="noiseTimeSpeed">Velocidad animación noise:</label>
          <input type="range" id="noiseTimeSpeed"
                 [(ngModel)]="noiseTimeSpeed" 
                 min="0" max="10" step="0.1">
          <span class="value">{{noiseTimeSpeed.toFixed(1)}}</span>
        </div>

        <!-- Control de densidad del Perlin Noise -->
        <div class="control-group">
          <div style="display: flex; gap: 10px; margin: 5px 0; align-items: center;">
            <label style="color: #00aaff; font-weight: bold;">Perlin Noise:</label>
            <input type="checkbox" [(ngModel)]="showPerlinNoise" (change)="togglePerlinNoise()">
          </div>
          <div style="display: flex; gap: 10px; margin: 5px 0; align-items: center;">
            <div style="flex: 1;">
              <label for="minDensity" style="font-size: 12px; display: block;">Base:</label>
              <input type="number" id="minDensity"
                     [(ngModel)]="minDensityThreshold" 
                     min="-20" max="20" step="0.01"
                     style="width: 60px; font-size: 12px;"
                     (input)="validateAndUpdateDensity()">
            </div>
            <div style="flex: 1;">
              <label for="baseGrid" style="font-size: 12px; display: block;">Grid Base:</label>
              <input type="number" id="baseGrid"
                     [(ngModel)]="baseGridSize" 
                     min="-20" max="20" step="0.1"
                     style="width: 60px; font-size: 12px;"
                     (input)="updateDensityThresholds()">
            </div>
          </div>
          <!-- Solo controles de escala base -->
          <div style="display: flex; gap: 5px; margin: 5px 0; align-items: center;">
            <label style="font-size: 11px; color: #888;">Escala X:</label>
            <input type="number" [(ngModel)]="baseScaleX" min="-20" max="20" step="0.05" style="width: 50px; font-size: 10px;" (input)="updateDensityThresholds()">
            <label style="font-size: 11px; color: #888;">Y:</label>
            <input type="number" [(ngModel)]="baseScaleY" min="-20" max="20" step="0.1" style="width: 50px; font-size: 10px;" (input)="updateDensityThresholds()">
            <label style="font-size: 11px; color: #888;">Z:</label>
            <input type="number" [(ngModel)]="baseScaleZ" min="-20" max="20" step="0.05" style="width: 50px; font-size: 10px;" (input)="updateDensityThresholds()">
          </div>
        </div>

        <!-- Información del Perlin Noise -->
        <div class="control-group info-section">
          <label style="color: #ffaa00; font-weight: bold;">Perlin Noise Info:</label>
          <div class="info-item">Tamaño: {{baseSizeX}}x{{baseSizeY}}x{{baseSizeZ}} metros</div>
          <div class="info-item">Visible: {{(showNoiseMaterial && showPerlinNoise) ? 'Sí' : 'No'}} (Material: {{showNoiseMaterial ? 'ON' : 'OFF'}}, Control: {{showPerlinNoise ? 'ON' : 'OFF'}})</div>
          <div class="info-item">Densidad threshold: {{minDensityThreshold.toFixed(2)}}</div>
          <div class="info-item">Grid size: {{baseGridSize.toFixed(1)}}</div>
          <div class="info-item">Escala X:{{baseScaleX.toFixed(2)}} Y:{{baseScaleY.toFixed(1)}} Z:{{baseScaleZ.toFixed(2)}}</div>
          <div class="info-item">Posición: Y+4 (centrado en altura 4)</div>
        </div>

        <!-- Controles de Tamaño Perlin Base -->
        <div class="control-group">
          <label style="color: #00ff00; font-weight: bold;">📏 Tamaño Base (0-3m):</label>
          <div class="control-row">
            <span style="color: #ccc; font-size: 11px;">X:</span>
            <input type="number" [(ngModel)]="baseSizeX" min="-20" max="200" step="1" style="width: 50px; font-size: 10px;" (input)="updatePerlinSizes()">
            <span style="color: #ccc; font-size: 11px;">Y:</span>
            <input type="number" [(ngModel)]="baseSizeY" min="-20" max="200" step="1" style="width: 50px; font-size: 10px;" (input)="updatePerlinSizes()">
            <span style="color: #ccc; font-size: 11px;">Z:</span>
            <input type="number" [(ngModel)]="baseSizeZ" min="-20" max="200" step="1" style="width: 50px; font-size: 10px;" (input)="updatePerlinSizes()">
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host ::ng-deep html, :host ::ng-deep body
      margin: 0
      padding: 0

    .debug-panel
      position: fixed
      top: 20px
      left: 20px
      padding: 0
      min-width: 280px
      z-index: 1000
      font-family: Arial, sans-serif

    .debug-panel.visible
      background: rgba(0, 0, 0, 1)

    .toggle-button
      background: #000
      color: #fff
      border: 1px solid #fff
      padding: 8px 12px
      cursor: pointer
      font-size: 1.1rem
      
      &:hover
        background: #333

    .panel-content
      margin-top: 15px
      padding: 15px
      border-top: 1px solid #444

    .control-group
      margin-bottom: 15px

    input[type="checkbox"]
      margin-right: 8px

    label
      color: #ccc
      font-size: 0.9rem
      display: block
      margin-bottom: 5px

    input[type="range"]
      width: 100%
      margin: 5px 0

    .value
      color: #fff
      font-size: 0.9rem
      margin-left: 10px

    .info-section
      border-top: 1px solid #555
      padding-top: 10px
      margin-top: 10px

    .info-item
      color: #ccc
      font-size: 0.8rem
      margin: 2px 0
      padding-left: 10px
  `]
})
export class AppComponent implements AfterViewInit, OnDestroy {
  @ViewChild('threeCanvas', { static: true }) canvasRef!: ElementRef<HTMLCanvasElement>;
  
  // Three.js básico
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private renderer!: THREE.WebGLRenderer;
  private controls!: OrbitControls;
  
  // Geometrías
  private cubeBaseMesh!: THREE.Mesh;
  private cubeBaseMeshLeft!: THREE.Mesh;
  private cubeBaseMeshRight!: THREE.Mesh;
  private cube!: THREE.Mesh;
  private cubeLeft!: THREE.Mesh;
  private cubeRight!: THREE.Mesh;
  
  // Geometrías de diferencia (original MENOS perlin noise)
  private cubeDifference!: THREE.Mesh;
  private cubeDifferenceLeft!: THREE.Mesh;
  private cubeDifferenceRight!: THREE.Mesh;
  
  // Cubo base del suelo
  private floorCube!: THREE.Mesh;
  
  // Debug meshes
  private debugMesh!: THREE.Mesh;
  private debugMeshLeft!: THREE.Mesh;
  private debugMeshRight!: THREE.Mesh;
  private boundingBoxMesh!: THREE.LineSegments;
  private boundingBoxMeshLeft!: THREE.LineSegments;
  private boundingBoxMeshRight!: THREE.LineSegments;
  
  // Bounding boxes para Perlin Noise
  private perlinBaseBoundingBox!: THREE.LineSegments;
  private perlinTopBoundingBox!: THREE.LineSegments;
  
  // Bounding boxes de conos
  private coneBoundingBoxes: THREE.LineSegments[] = [];
  
  // Ruido volumétrico
  private noiseMesh!: THREE.Mesh;
  private noiseMaterial!: THREE.MeshStandardMaterial;
  private debugMaterial!: THREE.MeshStandardMaterial;
  private originalVertices!: Float32Array;
  
  // Conos
  private cones: THREE.Mesh[] = [];
  private coneIntersections: THREE.Mesh[] = [];
  
  // Animación
  private animationId!: number;
  private noise3D = createNoise3D();
  private cubeRotationX = 0;
  private cubeRotationY = 0;
  private noiseTime = 0;
  
  // Variables de debug UI
  showDebug = false;
  showNoiseMaterial = true;    // Cambiado a true para ver el Perlin noise por defecto
  showOriginalGeometry = false;
  showBoundingBoxes = false;
  showDebugGrid = false;
  
  // FPS Counter
  private fpsCounter: FPSCounter = new FPSCounter();
  currentFPS: number = 0;
  averageFrameTime: number = 0;
  
  // Optimización de rendimiento
  adaptiveQuality: number = 32; // Resolución equilibrada entre detalle y rendimiento
  private lastPerformanceCheck: number = 0;
  
  // Grid de referencia
  private gridHelper!: GridHelper;
  
  // Sliders de tiempo separados
  cubeTimeSpeed = 1.0;
  noiseTimeSpeed = 1.0;
  gridScale = 0.40;
  
  // Control de densidad del Perlin noise (INVERTIDO: valores más altos = más material)
  minDensityThreshold = 0.01;    // Densidad muy muy baja para formas más dispersas
  maxDensityThreshold = 2;     // Densidad superior (-20 a +20) - menos material arriba
  
  // Control de tamaño de grid unificado
  baseGridSize = 0.4;          // Grid size (-20 a +20) - valor estable
  
  // Control de escala por ejes para cada zona
  baseScaleX = 0.25;           // Escala X base (-20 a +20)
  baseScaleY = 3.0;            // Escala Y base (-20 a +20) - valor que funcionaba
  baseScaleZ = 1.0;            // Escala Z base (-20 a +20)
  
  // Control de tamaño del Perlin noise (unificado)
  baseSizeX = 25;              // Tamaño X - nuevo tamaño más compacto
  baseSizeY = 8;               // Tamaño Y - altura más baja
  baseSizeZ = 25;              // Tamaño Z - mismo que X
  
  // Visibilidad del Perlin noise
  showPerlinNoise = true;

  ngAfterViewInit(): void {
    if (this.canvasRef) {
      this.initThree();
      this.createScene();
      this.animate();
    }
  }

  ngOnDestroy(): void {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
    }
    if (this.controls) {
      this.controls.dispose();
    }
    if (this.renderer) {
      this.renderer.dispose();
    }
    // Limpiar conos
    this.cones.forEach(cone => {
      this.scene.remove(cone);
      cone.geometry.dispose();
      if (cone.material instanceof THREE.Material) {
        cone.material.dispose();
      }
    });
    this.coneIntersections.forEach(coneIntersection => {
      this.scene.remove(coneIntersection);
      coneIntersection.geometry.dispose();
      if (coneIntersection.material instanceof THREE.Material) {
        coneIntersection.material.dispose();
      }
    });
    this.coneBoundingBoxes.forEach(boundingBox => {
      this.scene.remove(boundingBox);
      boundingBox.geometry.dispose();
      if (boundingBox.material instanceof THREE.Material) {
        boundingBox.material.dispose();
      }
    });
    // Limpiar cubo base
    if (this.floorCube) {
      this.scene.remove(this.floorCube);
      this.floorCube.geometry.dispose();
      if (this.floorCube.material instanceof THREE.Material) {
        this.floorCube.material.dispose();
      }
    }
    // Limpiar grid de referencia
    if (this.gridHelper) {
      this.gridHelper.dispose();
    }
    window.removeEventListener('resize', () => this.onWindowResize());
  }

  private initThree(): void {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x222222);

    this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    this.camera.position.set(0, 4, 12);
    
    // Inclinar la cámara 10 grados hacia abajo (convertir a radianes)
    this.camera.rotation.x = -10 * Math.PI / 180;

    this.renderer = new THREE.WebGLRenderer({ 
      canvas: this.canvasRef.nativeElement,
      antialias: true,
      powerPreference: "high-performance"
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    
    window.addEventListener('resize', () => this.onWindowResize());
  }

  private createScene(): void {
    // Crear materiales
    this.noiseMaterial = new THREE.MeshStandardMaterial({ 
      color: 0xffffff,
      transparent: true,
      opacity: 0.2,        // Valor intermedio que funciona bien
      side: THREE.DoubleSide
    });

    this.debugMaterial = new THREE.MeshStandardMaterial({ 
      color: 0xff0000,      // Rojo para geometría original
      transparent: true,
      opacity: 0.2,         // 20% de opacidad
      side: THREE.DoubleSide
    });

    // Crear cubos base (con material rojo 20% para debug)
    const cubeGeometry = new THREE.BoxGeometry(2.6, 2.6, 0.65);
    const baseMaterial = new THREE.MeshStandardMaterial({ 
      color: 0xff0000,
      transparent: true,
      opacity: 0.2
    });
    
    this.cubeBaseMesh = new THREE.Mesh(cubeGeometry, baseMaterial);
    this.cubeBaseMesh.visible = false; // Oculto por defecto
    
    this.cubeBaseMeshLeft = new THREE.Mesh(cubeGeometry.clone(), baseMaterial.clone());
    this.cubeBaseMeshLeft.position.x = -4;
    this.cubeBaseMeshLeft.visible = false; // Oculto por defecto
    
    this.cubeBaseMeshRight = new THREE.Mesh(cubeGeometry.clone(), baseMaterial.clone());
    this.cubeBaseMeshRight.position.x = 4;
    this.cubeBaseMeshRight.visible = false; // Oculto por defecto

    // Añadir cubos base a la escena para poder mostrarlos/ocultarlos
    this.scene.add(this.cubeBaseMesh, this.cubeBaseMeshLeft, this.cubeBaseMeshRight);

    // Crear meshes de debug
    this.debugMesh = new THREE.Mesh(cubeGeometry.clone(), this.debugMaterial);
    this.debugMesh.visible = false;
    
    this.debugMeshLeft = new THREE.Mesh(cubeGeometry.clone(), this.debugMaterial);
    this.debugMeshLeft.position.x = -4;
    this.debugMeshLeft.visible = false;
    
    this.debugMeshRight = new THREE.Mesh(cubeGeometry.clone(), this.debugMaterial);
    this.debugMeshRight.position.x = 4;
    this.debugMeshRight.visible = false;
    
    this.scene.add(this.debugMesh, this.debugMeshLeft, this.debugMeshRight);

    // Crear bounding boxes
    const boundingMaterial = new THREE.LineBasicMaterial({ color: 0xffff00, linewidth: 2 });
    
    this.boundingBoxMesh = new THREE.LineSegments(new THREE.EdgesGeometry(cubeGeometry), boundingMaterial);
    this.boundingBoxMesh.visible = false;
    
    this.boundingBoxMeshLeft = new THREE.LineSegments(new THREE.EdgesGeometry(cubeGeometry.clone()), boundingMaterial);
    this.boundingBoxMeshLeft.position.x = -4;
    this.boundingBoxMeshLeft.visible = false;
    
    this.boundingBoxMeshRight = new THREE.LineSegments(new THREE.EdgesGeometry(cubeGeometry.clone()), boundingMaterial);
    this.boundingBoxMeshRight.position.x = 4;
    this.boundingBoxMeshRight.visible = false;
    
    this.scene.add(this.boundingBoxMesh, this.boundingBoxMeshLeft, this.boundingBoxMeshRight);

    // Crear ruido volumétrico
    this.createVolumetricNoise();

    // Crear conos
    this.createCones();

    // Crear cubo base del suelo
    this.createFloorCube();

    // Crear iluminación
    const ambientLight = new THREE.AmbientLight(0x404040, 0.4);
    const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
    directionalLight.position.set(5, 5, 5);
    this.scene.add(ambientLight, directionalLight);

    // Crear grid de referencia
    this.gridHelper = new GridHelper(this.scene);

    // Realizar operaciones CSG iniciales
    this.updateCSGOperations();
  }

  private createVolumetricNoise(): void {
    const geometry = this.generateVolumetricGeometry(this.baseSizeX, this.baseSizeY, this.baseSizeZ, this.adaptiveQuality, this.noiseTime);
    
    this.originalVertices = new Float32Array(geometry.attributes['position'].array.length);
    for (let i = 0; i < this.originalVertices.length; i++) {
      this.originalVertices[i] = geometry.attributes['position'].array[i];
    }
    
    this.noiseMesh = new THREE.Mesh(geometry, this.noiseMaterial);
    this.noiseMesh.visible = this.showNoiseMaterial && this.showPerlinNoise;
    
    // Posicionar el noise mesh centrado en altura 4 (8/2 = 4m desde el suelo)
    this.noiseMesh.position.y = 4;
    
    // Crear bounding boxes para las zonas de Perlin noise
    this.createPerlinBoundingBoxes();
    
    this.scene.add(this.noiseMesh);
  }

  private createCones(): void {
    // Geometría del cono (radio base, radio punta, altura, segmentos radiales)
    const coneGeometry = new THREE.ConeGeometry(0.5, 10, 8);
    
    // Material para conos base (rojo 20% opacidad)
    const coneBaseMaterial = new THREE.MeshStandardMaterial({ 
      color: 0xff0000,
      transparent: true,
      opacity: 0.2,
      metalness: 0.1,
      roughness: 0.8
    });
    
    // Material para las intersecciones de conos (rojo 80% opacidad)
    const coneIntersectionMaterial = new THREE.MeshStandardMaterial({ 
      color: 0xffffff,      // Cambiado a blanco
      transparent: false,   // Sólido, no transparente
      opacity: 1.0,         // Completamente opaco
      metalness: 0.1,
      roughness: 0.8
    });

    // Material para bounding boxes
    const boundingMaterial = new THREE.LineBasicMaterial({ color: 0x00ffff, transparent: true, opacity: 0.3 });
    
    // Crear 12 conos en 2 filas de 6
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 6; col++) {
        // Cono base (parte exterior del perlin noise) - material blanco semitransparente
        const cone = new THREE.Mesh(coneGeometry, coneBaseMaterial);
        
        // Cono intersección (parte interior del perlin noise) - material blanco sólido
        const coneIntersection = new THREE.Mesh(coneGeometry, coneIntersectionMaterial);
        
        // Bounding box del cono
        const boundingBox = new THREE.LineSegments(new THREE.EdgesGeometry(coneGeometry), boundingMaterial);
        
        // Posicionamiento:
        // X: separados por 4 metros, centrados en 0
        const x = (col - 2.5) * 4; // -10, -6, -2, 2, 6, 10
        
        // Z: 5 metros delante y detrás de los cubos (que están en z=0)
        const z = row === 0 ? -5 : 5;
        
        // Y: base en altura 0, punta en altura 10, pero el centro del cono está en y=5
        const y = 5;
        
        cone.position.set(x, y, z);
        coneIntersection.position.set(x, y, z);
        boundingBox.position.set(x, y, z);
        
        // Los conos base son visibles solo en modo debug
        cone.visible = this.showOriginalGeometry;
        
        // Las bounding boxes están ocultas por defecto
        boundingBox.visible = this.showBoundingBoxes;
        
        this.cones.push(cone);
        this.coneIntersections.push(coneIntersection);
        this.coneBoundingBoxes.push(boundingBox);
        
        this.scene.add(cone);
        this.scene.add(coneIntersection);
        this.scene.add(boundingBox);
      }
    }
  }

  private createFloorCube(): void {
    // Crear geometría del cubo base (40x30x1)
    const floorGeometry = new THREE.BoxGeometry(40, 1, 30);
    
    // Material para el cubo base
    const floorMaterial = new THREE.MeshStandardMaterial({ 
      color: 0x2c2c2c,
      metalness: 0.1,
      roughness: 0.8
    });
    
    this.floorCube = new THREE.Mesh(floorGeometry, floorMaterial);
    
    // Posicionar: cara superior en altura 0, centro del cubo en -0.5
    this.floorCube.position.set(0, -0.5, 0);
    
    this.floorCube.castShadow = false;
    this.floorCube.receiveShadow = true;
    
    this.scene.add(this.floorCube);
  }

  private generateVolumetricGeometry(width: number, height: number, depth: number, resolution: number, timeOffset: number): THREE.BufferGeometry {
    const vertices: number[] = [];
    const indices: number[] = [];
    
    const stepX = width / resolution;
    const stepY = height / resolution;
    const stepZ = depth / resolution;
    
    const noiseVolume: boolean[][][] = [];
    for (let x = 0; x <= resolution; x++) {
      noiseVolume[x] = [];
      for (let y = 0; y <= resolution; y++) {
        noiseVolume[x][y] = [];
        for (let z = 0; z <= resolution; z++) {
          const worldX = (x - resolution/2) * stepX;
          const worldY = (y - resolution/2) * stepY;
          const worldZ = (z - resolution/2) * stepZ;
          
          // Calcular gradiente de densidad basado en altura - SIMPLIFICADO
          // worldY va de -height/2 a +height/2, convertir a altura desde el suelo (0 a height)
          const heightFromBottom = worldY + height/2;
          const normalizedHeight = Math.max(0, Math.min(1, heightFromBottom / height));
          
          // Usar solo parámetros base (sin zonas)
          const zoneGridSize = this.baseGridSize;
          const scaleX = this.baseScaleX;
          const scaleY = this.baseScaleY;
          const scaleZ = this.baseScaleZ;
          
          // Recalcular el noise con escalas unificadas
          const noise = this.noise3D(
            worldX * zoneGridSize * scaleX, // Escala X unificada
            worldY * zoneGridSize * scaleY, // Escala Y unificada 
            worldZ * zoneGridSize * scaleZ + timeOffset * 0.3 // Escala Z unificada
          );
          
          // Densidad unificada: gradiente suave desde la base hacia arriba
          const densityMultiplier = 0.04 * (1 - normalizedHeight * 0.7); // Decremento gradual
          
          // Threshold simple basado en la densidad base
          const userThreshold = this.minDensityThreshold;
          
          // Material sólido donde el noise es menor al threshold
          noiseVolume[x][y][z] = noise < userThreshold;
        }
      }
    }
    
    // Convertir volumen a geometría
    let vertexIndex = 0;
    const vertexMap: Map<string, number> = new Map();
    
    for (let x = 0; x < resolution; x++) {
      for (let y = 0; y < resolution; y++) {
        for (let z = 0; z < resolution; z++) {
          if (noiseVolume[x][y][z]) {
            const worldX = (x - resolution/2) * stepX;
            const worldY = (y - resolution/2) * stepY;
            const worldZ = (z - resolution/2) * stepZ;
            
            const addedVertices = this.addVoxelFaces(
              worldX, worldY, worldZ, 
              stepX, stepY, stepZ, 
              vertices, indices, vertexMap, vertexIndex,
              noiseVolume, x, y, z, resolution
            );
            vertexIndex += addedVertices;
          }
        }
      }
    }
    
    const geometry = new THREE.BufferGeometry();
    geometry.setIndex(indices);
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.computeVertexNormals();
    
    return geometry;
  }

  private addVoxelFaces(
    x: number, y: number, z: number,
    sizeX: number, sizeY: number, sizeZ: number,
    vertices: number[], indices: number[], vertexMap: Map<string, number>, startVertexIndex: number,
    noiseVolume: boolean[][][], gridX: number, gridY: number, gridZ: number, resolution: number
  ): number {
    let addedVertices = 0;
    
    const faces = [
      { vertices: [[x-sizeX/2, y-sizeY/2, z+sizeZ/2], [x+sizeX/2, y-sizeY/2, z+sizeZ/2], [x+sizeX/2, y+sizeY/2, z+sizeZ/2], [x-sizeX/2, y+sizeY/2, z+sizeZ/2]], neighbor: [gridX, gridY, gridZ+1] },
      { vertices: [[x+sizeX/2, y-sizeY/2, z-sizeZ/2], [x-sizeX/2, y-sizeY/2, z-sizeZ/2], [x-sizeX/2, y+sizeY/2, z-sizeZ/2], [x+sizeX/2, y+sizeY/2, z-sizeZ/2]], neighbor: [gridX, gridY, gridZ-1] },
      { vertices: [[x+sizeX/2, y-sizeY/2, z+sizeZ/2], [x+sizeX/2, y-sizeY/2, z-sizeZ/2], [x+sizeX/2, y+sizeY/2, z-sizeZ/2], [x+sizeX/2, y+sizeY/2, z+sizeZ/2]], neighbor: [gridX+1, gridY, gridZ] },
      { vertices: [[x-sizeX/2, y-sizeY/2, z-sizeZ/2], [x-sizeX/2, y-sizeY/2, z+sizeZ/2], [x-sizeX/2, y+sizeY/2, z+sizeZ/2], [x-sizeX/2, y+sizeY/2, z-sizeZ/2]], neighbor: [gridX-1, gridY, gridZ] },
      { vertices: [[x-sizeX/2, y+sizeY/2, z+sizeZ/2], [x+sizeX/2, y+sizeY/2, z+sizeZ/2], [x+sizeX/2, y+sizeY/2, z-sizeZ/2], [x-sizeX/2, y+sizeY/2, z-sizeZ/2]], neighbor: [gridX, gridY+1, gridZ] },
      { vertices: [[x-sizeX/2, y-sizeY/2, z-sizeZ/2], [x+sizeX/2, y-sizeY/2, z-sizeZ/2], [x+sizeX/2, y-sizeY/2, z+sizeZ/2], [x-sizeX/2, y-sizeY/2, z+sizeZ/2]], neighbor: [gridX, gridY-1, gridZ] }
    ];
    
    faces.forEach(face => {
      const [nX, nY, nZ] = face.neighbor;
      const hasNeighbor = nX >= 0 && nX <= resolution && nY >= 0 && nY <= resolution && nZ >= 0 && nZ <= resolution
                         && noiseVolume[nX] && noiseVolume[nX][nY] && noiseVolume[nX][nY][nZ];
      
      if (!hasNeighbor) {
        const faceVertices: number[] = [];
        
        face.vertices.forEach(vertex => {
          const key = `${vertex[0].toFixed(3)},${vertex[1].toFixed(3)},${vertex[2].toFixed(3)}`;
          if (!vertexMap.has(key)) {
            vertexMap.set(key, startVertexIndex + addedVertices);
            vertices.push(vertex[0], vertex[1], vertex[2]);
            addedVertices++;
          }
          faceVertices.push(vertexMap.get(key)!);
        });
        
        indices.push(faceVertices[0], faceVertices[1], faceVertices[2]);
        indices.push(faceVertices[0], faceVertices[2], faceVertices[3]);
      }
    });
    
    return addedVertices;
  }

  private animate(): void {
    this.animationId = requestAnimationFrame(() => this.animate());
    
    // Actualizar contador de FPS
    this.currentFPS = this.fpsCounter.update();
    this.averageFrameTime = this.fpsCounter.getAverageFrameTime();
    
    // Control de calidad adaptativo cada 2 segundos
    const now = performance.now();
    if (now - this.lastPerformanceCheck > 2000) {
      this.adjustAdaptiveQuality();
      this.lastPerformanceCheck = now;
    }
    
    // Actualizar rotaciones de cubos con su propio timeSpeed
    this.cubeRotationX += 0.01 * this.cubeTimeSpeed;
    this.cubeRotationY += 0.01 * this.cubeTimeSpeed;
    
    // Aplicar rotaciones a cubos base
    if (this.cubeBaseMesh) {
      this.cubeBaseMesh.rotation.x = this.cubeRotationX;
      this.cubeBaseMesh.rotation.y = this.cubeRotationY;
    }
    if (this.cubeBaseMeshLeft) {
      this.cubeBaseMeshLeft.rotation.x = this.cubeRotationX + Math.PI * 2 / 3;
      this.cubeBaseMeshLeft.rotation.y = this.cubeRotationY + Math.PI * 2 / 3;
    }
    if (this.cubeBaseMeshRight) {
      this.cubeBaseMeshRight.rotation.x = this.cubeRotationX + Math.PI * 4 / 3;
      this.cubeBaseMeshRight.rotation.y = this.cubeRotationY + Math.PI * 4 / 3;
    }

    // Aplicar rotaciones a meshes de debug
    if (this.debugMesh) {
      this.debugMesh.rotation.x = this.cubeRotationX;
      this.debugMesh.rotation.y = this.cubeRotationY;
    }
    if (this.debugMeshLeft) {
      this.debugMeshLeft.rotation.x = this.cubeRotationX + Math.PI * 2 / 3;
      this.debugMeshLeft.rotation.y = this.cubeRotationY + Math.PI * 2 / 3;
    }
    if (this.debugMeshRight) {
      this.debugMeshRight.rotation.x = this.cubeRotationX + Math.PI * 4 / 3;
      this.debugMeshRight.rotation.y = this.cubeRotationY + Math.PI * 4 / 3;
    }

    // Aplicar rotaciones a bounding boxes
    if (this.boundingBoxMesh) {
      this.boundingBoxMesh.rotation.x = this.cubeRotationX;
      this.boundingBoxMesh.rotation.y = this.cubeRotationY;
    }
    if (this.boundingBoxMeshLeft) {
      this.boundingBoxMeshLeft.rotation.x = this.cubeRotationX + Math.PI * 2 / 3;
      this.boundingBoxMeshLeft.rotation.y = this.cubeRotationY + Math.PI * 2 / 3;
    }
    if (this.boundingBoxMeshRight) {
      this.boundingBoxMeshRight.rotation.x = this.cubeRotationX + Math.PI * 4 / 3;
      this.boundingBoxMeshRight.rotation.y = this.cubeRotationY + Math.PI * 4 / 3;
    }

    // Actualizar animación de ruido con su propio timeSpeed
    this.noiseTime += 0.005 * this.noiseTimeSpeed;
    
    // Actualizar textura de noise menos frecuentemente para mejor rendimiento (~20fps)
    if (Math.floor(performance.now()) % 50 < 16) {
      this.updateNoiseTexture();
    }

    // Actualizar operaciones CSG mucho menos frecuentemente (~3fps)
    if (Math.floor(performance.now()) % 333 < 16) {
      this.updateCSGOperations();
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  private adjustAdaptiveQuality(): void {
    if (this.currentFPS < 25 && this.adaptiveQuality > 15) {
      // FPS muy bajo, reducir calidad más agresivamente
      this.adaptiveQuality = Math.max(15, this.adaptiveQuality - 3);
      console.log(`FPS bajo (${this.currentFPS}), reduciendo calidad a ${this.adaptiveQuality}`);
    } else if (this.currentFPS < 40 && this.adaptiveQuality > 20) {
      // FPS moderadamente bajo, reducir calidad gradualmente
      this.adaptiveQuality = Math.max(20, this.adaptiveQuality - 1);
      console.log(`FPS moderado (${this.currentFPS}), ajustando calidad a ${this.adaptiveQuality}`);
    } else if (this.currentFPS > 55 && this.adaptiveQuality < 45) {
      // FPS alto, aumentar calidad hasta 45 (más razonable)
      this.adaptiveQuality = Math.min(45, this.adaptiveQuality + 1);
      console.log(`FPS alto (${this.currentFPS}), aumentando calidad a ${this.adaptiveQuality}`);
    }
  }

  private updateNoiseTexture(): void {
    // Regenerar completamente la geometría con el nuevo tiempo para que la forma evolucione
    if (this.noiseMesh) {
      const newGeometry = this.generateVolumetricGeometry(this.baseSizeX, this.baseSizeY, this.baseSizeZ, this.adaptiveQuality, this.noiseTime);
      
      if (this.noiseMesh.geometry) {
        this.noiseMesh.geometry.dispose();
      }
      this.noiseMesh.geometry = newGeometry;
      
      // Actualizar vértices originales
      this.originalVertices = new Float32Array(newGeometry.attributes['position'].array.length);
      for (let i = 0; i < this.originalVertices.length; i++) {
        this.originalVertices[i] = newGeometry.attributes['position'].array[i];
      }
    }
  }

  private updateCSGOperations(): void {
    this.updateBooleanOperation();
    this.updateBooleanOperationLeft();
    this.updateBooleanOperationRight();
    this.updateConeOperations();
  }

  private updateBooleanOperation(): void {
    try {
      this.cubeBaseMesh.updateMatrixWorld();
      this.noiseMesh.updateMatrixWorld();
      
      const cubeCSG = CSG.fromMesh(this.cubeBaseMesh);
      const noiseCSG = CSG.fromMesh(this.noiseMesh);
      
      // Intersección (partes donde coinciden - BLANCO)
      const resultCSG = cubeCSG.intersect(noiseCSG);
      
      // Diferencia (geometría original MENOS perlin noise - ROJO)
      const differenceCSG = cubeCSG.subtract(noiseCSG);
      
      if (this.cube) {
        this.scene.remove(this.cube);
        if (this.cube.geometry) {
          this.cube.geometry.dispose();
        }
      }
      
      if (this.cubeDifference) {
        this.scene.remove(this.cubeDifference);
        if (this.cubeDifference.geometry) {
          this.cubeDifference.geometry.dispose();
        }
      }
      
      // Crear intersección (blanco sólido)
      this.cube = CSG.toMesh(resultCSG, this.cubeBaseMesh.matrix);
      this.cube.material = new THREE.MeshStandardMaterial({ 
        color: 0xffffff,      // Cambiado a blanco
        transparent: false,   // Sólido, no transparente
        opacity: 1.0          // Completamente opaco
      });
      this.cube.castShadow = true;
      this.cube.receiveShadow = true;
      this.scene.add(this.cube);
      
      // Crear diferencia (rojo transparente, oculto por defecto)
      this.cubeDifference = CSG.toMesh(differenceCSG, this.cubeBaseMesh.matrix);
      this.cubeDifference.material = new THREE.MeshStandardMaterial({ 
        color: 0xff0000,      // Rojo
        transparent: true,    // Transparente
        opacity: 0.2          // 20% de opacidad
      });
      this.cubeDifference.castShadow = true;
      this.cubeDifference.receiveShadow = true;
      this.cubeDifference.visible = false; // Oculto por defecto
      this.scene.add(this.cubeDifference);
    } catch (error) {
      console.warn('Error en CSG centro:', error);
    }
  }

  private updateBooleanOperationLeft(): void {
    try {
      this.cubeBaseMeshLeft.updateMatrixWorld();
      this.noiseMesh.updateMatrixWorld();
      
      const cubeCSG = CSG.fromMesh(this.cubeBaseMeshLeft);
      const noiseCSG = CSG.fromMesh(this.noiseMesh);
      
      // Intersección (partes donde coinciden - BLANCO)
      const resultCSG = cubeCSG.intersect(noiseCSG);
      
      // Diferencia (geometría original MENOS perlin noise - ROJO)
      const differenceCSG = cubeCSG.subtract(noiseCSG);
      
      if (this.cubeLeft) {
        this.scene.remove(this.cubeLeft);
        if (this.cubeLeft.geometry) {
          this.cubeLeft.geometry.dispose();
        }
      }
      
      if (this.cubeDifferenceLeft) {
        this.scene.remove(this.cubeDifferenceLeft);
        if (this.cubeDifferenceLeft.geometry) {
          this.cubeDifferenceLeft.geometry.dispose();
        }
      }
      
      // Crear intersección (blanco sólido)
      this.cubeLeft = CSG.toMesh(resultCSG, this.cubeBaseMeshLeft.matrix);
      this.cubeLeft.material = new THREE.MeshStandardMaterial({ 
        color: 0xffffff,      // Cambiado a blanco
        transparent: false,   // Sólido, no transparente
        opacity: 1.0          // Completamente opaco
      });
      this.cubeLeft.castShadow = true;
      this.cubeLeft.receiveShadow = true;
      this.scene.add(this.cubeLeft);
      
      // Crear diferencia (rojo transparente, oculto por defecto)
      this.cubeDifferenceLeft = CSG.toMesh(differenceCSG, this.cubeBaseMeshLeft.matrix);
      this.cubeDifferenceLeft.material = new THREE.MeshStandardMaterial({ 
        color: 0xff0000,      // Rojo
        transparent: true,    // Transparente
        opacity: 0.2          // 20% de opacidad
      });
      this.cubeDifferenceLeft.castShadow = true;
      this.cubeDifferenceLeft.receiveShadow = true;
      this.cubeDifferenceLeft.visible = false; // Oculto por defecto
      this.scene.add(this.cubeDifferenceLeft);
    } catch (error) {
      console.warn('Error en CSG izquierda:', error);
    }
  }

  private updateBooleanOperationRight(): void {
    try {
      this.cubeBaseMeshRight.updateMatrixWorld();
      this.noiseMesh.updateMatrixWorld();
      
      const cubeCSG = CSG.fromMesh(this.cubeBaseMeshRight);
      const noiseCSG = CSG.fromMesh(this.noiseMesh);
      
      // Intersección (partes donde coinciden - BLANCO)
      const resultCSG = cubeCSG.intersect(noiseCSG);
      
      // Diferencia (geometría original MENOS perlin noise - ROJO)
      const differenceCSG = cubeCSG.subtract(noiseCSG);
      
      if (this.cubeRight) {
        this.scene.remove(this.cubeRight);
        if (this.cubeRight.geometry) {
          this.cubeRight.geometry.dispose();
        }
      }
      
      if (this.cubeDifferenceRight) {
        this.scene.remove(this.cubeDifferenceRight);
        if (this.cubeDifferenceRight.geometry) {
          this.cubeDifferenceRight.geometry.dispose();
        }
      }
      
      // Crear intersección (blanco sólido)
      this.cubeRight = CSG.toMesh(resultCSG, this.cubeBaseMeshRight.matrix);
      this.cubeRight.material = new THREE.MeshStandardMaterial({ 
        color: 0xffffff,      // Cambiado a blanco
        transparent: false,   // Sólido, no transparente
        opacity: 1.0          // Completamente opaco
      });
      this.cubeRight.castShadow = true;
      this.cubeRight.receiveShadow = true;
      this.scene.add(this.cubeRight);
      
      // Crear diferencia (rojo transparente, oculto por defecto)
      this.cubeDifferenceRight = CSG.toMesh(differenceCSG, this.cubeBaseMeshRight.matrix);
      this.cubeDifferenceRight.material = new THREE.MeshStandardMaterial({ 
        color: 0xff0000,      // Rojo
        transparent: true,    // Transparente
        opacity: 0.2          // 20% de opacidad
      });
      this.cubeDifferenceRight.castShadow = true;
      this.cubeDifferenceRight.receiveShadow = true;
      this.cubeDifferenceRight.visible = false; // Oculto por defecto
      this.scene.add(this.cubeDifferenceRight);
    } catch (error) {
      console.warn('Error en CSG derecha:', error);
    }
  }

  private updateConeOperations(): void {
    try {
      // Actualizar todos los conos con intersección del ruido
      this.coneIntersections.forEach((coneIntersection, index) => {
        const baseCone = this.cones[index];
        
        baseCone.updateMatrixWorld();
        this.noiseMesh.updateMatrixWorld();
        
        const coneCSG = CSG.fromMesh(baseCone);
        const noiseCSG = CSG.fromMesh(this.noiseMesh);
        const resultCSG = coneCSG.intersect(noiseCSG);
        
        if (coneIntersection.geometry) {
          coneIntersection.geometry.dispose();
        }
        
        const newMesh = CSG.toMesh(resultCSG, baseCone.matrix);
        coneIntersection.geometry = newMesh.geometry;
        coneIntersection.castShadow = true;
        coneIntersection.receiveShadow = true;
      });
    } catch (error) {
      console.warn('Error en CSG conos:', error);
    }
  }

  // Event handlers
  toggleDebug(): void {
    this.showDebug = !this.showDebug;
  }

  toggleNoiseMaterial(): void {
    if (this.noiseMesh) {
      // El noise es visible solo si ambos controles están activados
      this.noiseMesh.visible = this.showNoiseMaterial && this.showPerlinNoise;
    }
  }

  toggleOriginalGeometry(): void {
    // Ya no mostramos los debugMesh ni cubeBaseMesh completos
    // En su lugar, mostramos las geometrías de diferencia CSG
    
    // Mostrar/ocultar geometrías de diferencia (partes que NO interseccionan)
    if (this.cubeDifference) this.cubeDifference.visible = this.showOriginalGeometry;
    if (this.cubeDifferenceLeft) this.cubeDifferenceLeft.visible = this.showOriginalGeometry;
    if (this.cubeDifferenceRight) this.cubeDifferenceRight.visible = this.showOriginalGeometry;
    
    // Mostrar/ocultar conos base
    this.cones.forEach(cone => {
      cone.visible = this.showOriginalGeometry;
    });
  }

  toggleBoundingBoxes(): void {
    if (this.boundingBoxMesh) this.boundingBoxMesh.visible = this.showBoundingBoxes;
    if (this.boundingBoxMeshLeft) this.boundingBoxMeshLeft.visible = this.showBoundingBoxes;
    if (this.boundingBoxMeshRight) this.boundingBoxMeshRight.visible = this.showBoundingBoxes;
    // Mostrar/ocultar bounding boxes de conos
    this.coneBoundingBoxes.forEach(boundingBox => {
      boundingBox.visible = this.showBoundingBoxes;
    });
    // Mostrar/ocultar bounding boxes de Perlin noise
    if (this.perlinBaseBoundingBox) this.perlinBaseBoundingBox.visible = this.showBoundingBoxes;
    if (this.perlinTopBoundingBox) this.perlinTopBoundingBox.visible = this.showBoundingBoxes;
  }

  private createPerlinBoundingBoxes(): void {
    // Remover bounding boxes existentes si existen
    if (this.perlinBaseBoundingBox) {
      this.scene.remove(this.perlinBaseBoundingBox);
    }
    if (this.perlinTopBoundingBox) {
      this.scene.remove(this.perlinTopBoundingBox);
    }

    // Crear bounding box única para todo el volumen del Perlin noise
    const baseGeometry = new THREE.BoxGeometry(this.baseSizeX, this.baseSizeY, this.baseSizeZ);
    const baseEdges = new THREE.EdgesGeometry(baseGeometry);
    this.perlinBaseBoundingBox = new THREE.LineSegments(
      baseEdges,
      new THREE.LineBasicMaterial({ color: 0x00ff00, linewidth: 2 }) // Verde para el volumen completo
    );
    this.perlinBaseBoundingBox.position.set(0, 12, 0); // Centrado igual que el noiseMesh
    this.scene.add(this.perlinBaseBoundingBox);

    // Aplicar visibilidad actual
    this.perlinBaseBoundingBox.visible = this.showBoundingBoxes;
  }

  toggleDebugGrid(): void {
    if (this.gridHelper) {
      this.gridHelper.setVisible(this.showDebugGrid);
    }
  }

  updateGridScale(): void {
    // Regenerar ruido con nueva escala
    if (this.noiseMesh) {
      const newGeometry = this.generateVolumetricGeometry(this.baseSizeX, this.baseSizeY, this.baseSizeZ, this.adaptiveQuality, this.noiseTime);
      
      if (this.noiseMesh.geometry) {
        this.noiseMesh.geometry.dispose();
      }
      this.noiseMesh.geometry = newGeometry;
      
      // Actualizar vértices originales
      this.originalVertices = new Float32Array(newGeometry.attributes['position'].array.length);
      for (let i = 0; i < this.originalVertices.length; i++) {
        this.originalVertices[i] = newGeometry.attributes['position'].array[i];
      }
    }
  }

  updateDensityThresholds(): void {
    // Asegurar que el mínimo no sea mayor que el máximo
    if (this.minDensityThreshold > this.maxDensityThreshold) {
      this.maxDensityThreshold = this.minDensityThreshold;
    }
    
    // Regenerar ruido con nuevos thresholds
    if (this.noiseMesh) {
      const newGeometry = this.generateVolumetricGeometry(this.baseSizeX, this.baseSizeY, this.baseSizeZ, this.adaptiveQuality, this.noiseTime);
      
      if (this.noiseMesh.geometry) {
        this.noiseMesh.geometry.dispose();
      }
      this.noiseMesh.geometry = newGeometry;
      
      // Actualizar vértices originales
      this.originalVertices = new Float32Array(newGeometry.attributes['position'].array.length);
      for (let i = 0; i < this.originalVertices.length; i++) {
        this.originalVertices[i] = newGeometry.attributes['position'].array[i];
      }
    }
  }

  updatePerlinSizes(): void {
    // Validar rangos de tamaño (-20 a +200)
    this.baseSizeX = Math.max(-20, Math.min(200, this.baseSizeX));
    this.baseSizeY = Math.max(-20, Math.min(200, this.baseSizeY));
    this.baseSizeZ = Math.max(-20, Math.min(200, this.baseSizeZ));
    
    // Resetear calidad adaptativa cuando el usuario hace cambios
    this.adaptiveQuality = 32;
    this.fpsCounter.reset();
    
    // Regenerar ruido con nuevos tamaños
    if (this.noiseMesh) {
      const newGeometry = this.generateVolumetricGeometry(this.baseSizeX, this.baseSizeY, this.baseSizeZ, this.adaptiveQuality, this.noiseTime);
      
      if (this.noiseMesh.geometry) {
        this.noiseMesh.geometry.dispose();
      }
      this.noiseMesh.geometry = newGeometry;
      
      // Actualizar vértices originales
      this.originalVertices = new Float32Array(newGeometry.attributes['position'].array.length);
      for (let i = 0; i < this.originalVertices.length; i++) {
        this.originalVertices[i] = newGeometry.attributes['position'].array[i];
      }
    }
    
    // Recrear bounding box con el nuevo tamaño
    this.createPerlinBoundingBoxes();
  }

  validateAndUpdateDensity(): void {
    // Validar rangos de densidad (-20 a +20)
    this.minDensityThreshold = Math.max(-20, Math.min(20, this.minDensityThreshold));
    this.maxDensityThreshold = Math.max(-20, Math.min(20, this.maxDensityThreshold));
    
    // Validar rangos de grid (-20 a +20)  
    this.baseGridSize = Math.max(-20, Math.min(20, this.baseGridSize));
    
    // Validar escalas por ejes (-20 a +20)
    this.baseScaleX = Math.max(-20, Math.min(20, this.baseScaleX));
    this.baseScaleY = Math.max(-20, Math.min(20, this.baseScaleY));
    this.baseScaleZ = Math.max(-20, Math.min(20, this.baseScaleZ));
    
    // Aplicar la actualización
    this.updateDensityThresholds();
  }

  togglePerlinNoise(): void {
    if (this.noiseMesh) {
      // El noise es visible solo si ambos controles están activados
      this.noiseMesh.visible = this.showNoiseMaterial && this.showPerlinNoise;
    }
  }

  onWindowResize(): void {
    if (this.camera && this.renderer) {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    }
  }
}
