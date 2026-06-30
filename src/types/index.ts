export interface ModelStats {
  name: string;
  size: number;
  triangles: number;
  vertices: number;
  dimensions: {
    x: number;
    y: number;
    z: number;
  };
  volume: number;
  area: number;
  lastOpened: number;
  uri: string;
}

export interface ViewerSettings {
  wireframe: boolean;
  showEdges: boolean;
  showGrid: boolean;
  showAxes: boolean;
  orthographic: boolean;
  backgroundColor: string;
  modelColor: string;
  intensity: number;
  showDebug?: boolean;
}

export type FileFormat = "stl" | "obj" | "gltf" | "glb" | "3mf" | "step" | "iges" | "fbx" | "ply";
