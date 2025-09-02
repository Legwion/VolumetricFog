import * as THREE from 'three';

export class GridHelper {
  private gridGroup: THREE.Group;
  private scene: THREE.Scene;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.gridGroup = new THREE.Group();
    this.gridGroup.name = 'DebugGrid';
    this.gridGroup.visible = false;
    
    this.createGrid();
    this.scene.add(this.gridGroup);
  }

  private createGrid(): void {
    // Crear material para las líneas de la grid
    const gridMaterial = new THREE.LineBasicMaterial({ 
      color: 0x888888,
      transparent: true,
      opacity: 0.5
    });

    // Crear material para las etiquetas de ejes
    const textMaterial = new THREE.MeshBasicMaterial({ 
      color: 0xffffff,
      transparent: true
    });

    // Grid en el plano XZ (horizontal)
    this.createPlaneGrid('XZ', gridMaterial, textMaterial);
    
    // Grid en el plano XY (vertical frontal)
    this.createPlaneGrid('XY', gridMaterial, textMaterial);
    
    // Grid en el plano YZ (vertical lateral)
    this.createPlaneGrid('YZ', gridMaterial, textMaterial);

    // Crear etiquetas de ejes en el origen
    this.createAxisLabels(textMaterial);
  }

  private createPlaneGrid(plane: string, gridMaterial: THREE.LineBasicMaterial, textMaterial: THREE.MeshBasicMaterial): void {
    const gridSize = 40; // Grid de 80x80 metros (40 en cada dirección desde 0)
    const step = 2; // Cada 2 metros

    const geometry = new THREE.BufferGeometry();
    const vertices: number[] = [];

    for (let i = 0; i <= gridSize; i += step) {
      if (plane === 'XZ') {
        // Líneas paralelas al eje X
        vertices.push(-gridSize, 0, i, gridSize, 0, i);
        if (i > 0) vertices.push(-gridSize, 0, -i, gridSize, 0, -i);
        
        // Líneas paralelas al eje Z
        vertices.push(i, 0, -gridSize, i, 0, gridSize);
        if (i > 0) vertices.push(-i, 0, -gridSize, -i, 0, gridSize);
      } else if (plane === 'XY') {
        // Solo mostrar una sección en Z=0 para no saturar
        if (i <= 20) { // Solo hasta 20 metros en altura
          // Líneas paralelas al eje X
          vertices.push(-gridSize, i, 0, gridSize, i, 0);
          
          // Líneas paralelas al eje Y
          vertices.push(i, 0, 0, i, 20, 0);
          if (i > 0) vertices.push(-i, 0, 0, -i, 20, 0);
        }
      } else if (plane === 'YZ') {
        // Solo mostrar una sección en X=0
        if (i <= 20) { // Solo hasta 20 metros en altura
          // Líneas paralelas al eje Z
          vertices.push(0, i, -gridSize, 0, i, gridSize);
          
          // Líneas paralelas al eje Y
          vertices.push(0, 0, i, 0, 20, i);
          if (i > 0) vertices.push(0, 0, -i, 0, 20, -i);
        }
      }
    }

    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    const gridMesh = new THREE.LineSegments(geometry, gridMaterial);
    gridMesh.name = `Grid${plane}`;
    
    this.gridGroup.add(gridMesh);
  }

  private createAxisLabels(textMaterial: THREE.MeshBasicMaterial): void {
    // Crear geometrías simples para las etiquetas (usando pequeños cubos como indicadores)
    const labelGeometry = new THREE.BoxGeometry(0.5, 0.5, 0.5);

    // Eje X - Rojo
    const xLabel = new THREE.Mesh(labelGeometry, new THREE.MeshBasicMaterial({ color: 0xff0000 }));
    xLabel.position.set(5, 1, 0);
    xLabel.name = 'AxisX';
    this.gridGroup.add(xLabel);

    // Eje Y - Verde  
    const yLabel = new THREE.Mesh(labelGeometry, new THREE.MeshBasicMaterial({ color: 0x00ff00 }));
    yLabel.position.set(0, 5, 0);
    yLabel.name = 'AxisY';
    this.gridGroup.add(yLabel);

    // Eje Z - Azul
    const zLabel = new THREE.Mesh(labelGeometry, new THREE.MeshBasicMaterial({ color: 0x0000ff }));
    zLabel.position.set(0, 1, 5);
    zLabel.name = 'AxisZ';
    this.gridGroup.add(zLabel);

    // Origen - Blanco
    const origin = new THREE.Mesh(labelGeometry, new THREE.MeshBasicMaterial({ color: 0xffffff }));
    origin.position.set(0, 0, 0);
    origin.name = 'Origin';
    this.gridGroup.add(origin);

    // Crear etiquetas de texto usando sprites
    this.createTextLabels();
  }

  private createTextLabels(): void {
    // Función para crear una etiqueta de texto
    const createTextSprite = (text: string, color: string, position: THREE.Vector3): THREE.Sprite => {
      // Crear canvas único para cada etiqueta
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d')!;
      canvas.width = 64;
      canvas.height = 64;
      
      // Limpiar canvas
      context.clearRect(0, 0, 64, 64);
      
      // Configurar texto
      context.font = 'Bold 32px Arial';
      context.fillStyle = color;
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      
      // Dibujar texto
      context.fillText(text, 32, 32);
      
      // Crear textura y material
      const texture = new THREE.CanvasTexture(canvas);
      texture.needsUpdate = true;
      
      const material = new THREE.SpriteMaterial({ 
        map: texture,
        transparent: true,
        opacity: 0.8
      });
      
      const sprite = new THREE.Sprite(material);
      sprite.position.copy(position);
      sprite.scale.set(2, 2, 1); // Escala del sprite
      
      return sprite;
    };

    // Crear etiquetas para cada eje
    const xSprite = createTextSprite('X', '#ff0000', new THREE.Vector3(5, 2, 0));
    const ySprite = createTextSprite('Y', '#00ff00', new THREE.Vector3(0, 6, 0));
    const zSprite = createTextSprite('Z', '#0000ff', new THREE.Vector3(0, 2, 5));
    
    this.gridGroup.add(xSprite, ySprite, zSprite);
  }

  public setVisible(visible: boolean): void {
    this.gridGroup.visible = visible;
  }

  public dispose(): void {
    this.gridGroup.traverse((child) => {
      if (child instanceof THREE.Mesh || child instanceof THREE.LineSegments) {
        if (child.geometry) child.geometry.dispose();
        if (child.material instanceof THREE.Material) {
          child.material.dispose();
        }
      }
    });
    
    this.scene.remove(this.gridGroup);
  }
}
