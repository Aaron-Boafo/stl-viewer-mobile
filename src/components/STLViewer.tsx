import React, { useRef, useCallback, useEffect, useState, forwardRef, useImperativeHandle } from "react";
import { View, PanResponder, StyleSheet, LayoutChangeEvent, PixelRatio } from "react-native";
import { GLView, ExpoWebGLRenderingContext, SnapshotOptions } from "expo-gl";
import { Renderer } from "expo-three";
import * as THREE from "three";
import { ViewerSettings } from "../types";

interface STLViewerProps {
  geometry: THREE.BufferGeometry | null;
  settings: ViewerSettings;
}

export interface STLViewerHandle {
  takeScreenshot: () => Promise<string | null>;
  fitToScreen: () => void;
  resetCamera: () => void;
}

export const STLViewer = forwardRef<STLViewerHandle, STLViewerProps>(
  ({ geometry, settings }, ref) => {
    const sceneRef = useRef<THREE.Scene | null>(null);
    const cameraRef = useRef<THREE.PerspectiveCamera | THREE.OrthographicCamera | null>(null);
    const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
    const modelRef = useRef<THREE.Mesh | null>(null);
    const edgesRef = useRef<THREE.LineSegments | null>(null);
    const gridRef = useRef<THREE.GridHelper | null>(null);
    const axesRef = useRef<THREE.AxesHelper | null>(null);
    const glViewRef = useRef<GLView>(null);
    const rafRef = useRef<number>(0);

    const [width, setWidth] = useState(0);
    const [height, setHeight] = useState(0);

    const orbitState = useRef({
      theta: Math.PI / 4,
      phi: Math.PI / 4,
      radius: 100,
      target: new THREE.Vector3(0, 0, 0),
      lastTouch: { x: 0, y: 0 },
      lastPinchDist: 0,
      isPanning: false,
    });

    const updateCameraPosition = useCallback(() => {
      const { theta, phi, radius, target } = orbitState.current;
      const camera = cameraRef.current;
      if (!camera) return;

      const x = target.x + radius * Math.sin(phi) * Math.cos(theta);
      const y = target.y + radius * Math.cos(phi);
      const z = target.z + radius * Math.sin(phi) * Math.sin(theta);

      camera.position.set(x, y, z);
      camera.lookAt(target);
      if (camera instanceof THREE.PerspectiveCamera) {
        camera.updateProjectionMatrix();
      }
    }, []);

    const resetView = useCallback((customRadius?: number) => {
      orbitState.current = {
        theta: Math.PI / 4,
        phi: Math.PI / 4,
        radius: customRadius ?? 100,
        target: new THREE.Vector3(0, 0, 0),
        lastTouch: { x: 0, y: 0 },
        lastPinchDist: 0,
        isPanning: false,
      };
      updateCameraPosition();
    }, [updateCameraPosition]);

    const fitToScreen = useCallback(() => {
      const mesh = modelRef.current;
      if (!mesh) return;

      const bbox = new THREE.Box3().setFromObject(mesh);
      const size = new THREE.Vector3();
      bbox.getSize(size);
      const maxDim = Math.max(size.x, size.y, size.z);
      if (maxDim === 0) return;

      const camera = cameraRef.current;
      if (!camera) return;

      const vFov = camera instanceof THREE.PerspectiveCamera
        ? (camera.fov * Math.PI) / 180
        : 0.5;
      const distance = maxDim / (2 * Math.tan(vFov / 2));
      const fitRadius = Math.max(distance * 1.5, 5);

      orbitState.current.radius = fitRadius;
      orbitState.current.target.set(0, 0, 0);

      if (camera instanceof THREE.PerspectiveCamera) {
        camera.near = Math.max(fitRadius / 100, 0.01);
        camera.far = Math.max(fitRadius * 10, 100);
        camera.updateProjectionMatrix();
      }

      updateCameraPosition();
    }, [updateCameraPosition]);

    useImperativeHandle(ref, () => ({
      takeScreenshot: async () => {
        try {
          const opts: SnapshotOptions = { format: "png" };
          const snapshot = await glViewRef.current?.takeSnapshotAsync(opts);
          if (snapshot?.localUri) {
            return snapshot.localUri;
          }
          return null;
        } catch {
          return null;
        }
      },
      fitToScreen,
      resetCamera: () => resetView(orbitState.current.radius),
    }));

    const panResponder = useRef(
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,

        onPanResponderGrant: (evt) => {
          const touch = evt.nativeEvent;
          orbitState.current.lastTouch = { x: touch.pageX, y: touch.pageY };
          orbitState.current.isPanning = false;
        },

        onPanResponderMove: (evt) => {
          const touches = evt.nativeEvent.touches;
          if (!touches) return;

          if (touches.length === 1) {
            const touch = touches[0];
            const dx = touch.pageX - orbitState.current.lastTouch.x;
            const dy = touch.pageY - orbitState.current.lastTouch.y;

            orbitState.current.theta -= dx * 0.008;
            orbitState.current.phi = Math.max(
              0.1,
              Math.min(Math.PI - 0.1, orbitState.current.phi + dy * 0.008)
            );
            orbitState.current.lastTouch = { x: touch.pageX, y: touch.pageY };
            updateCameraPosition();
          } else if (touches.length === 2) {
            const t1 = touches[0];
            const t2 = touches[1];
            const dx = (t1.pageX + t2.pageX) / 2 - orbitState.current.lastTouch.x;
            const dy = (t1.pageY + t2.pageY) / 2 - orbitState.current.lastTouch.y;

            if (orbitState.current.isPanning) {
              const camera = cameraRef.current;
              if (camera) {
                const dir = new THREE.Vector3();
                camera.getWorldDirection(dir);
                const right = new THREE.Vector3();
                right.crossVectors(camera.up, dir).normalize();
                const up = new THREE.Vector3();
                up.crossVectors(dir, right).normalize();
                orbitState.current.target.add(right.multiplyScalar(-dx * 0.05));
                orbitState.current.target.add(up.multiplyScalar(dy * 0.05));
                updateCameraPosition();
              }
            }

            const dist = Math.hypot(t2.pageX - t1.pageX, t2.pageY - t1.pageY);
            if (orbitState.current.lastPinchDist > 0) {
              const scale = orbitState.current.lastPinchDist / dist;
              orbitState.current.radius = Math.max(
                5,
                Math.min(500, orbitState.current.radius * scale)
              );
              updateCameraPosition();
            }
            orbitState.current.lastPinchDist = dist;
            orbitState.current.lastTouch = {
              x: (t1.pageX + t2.pageX) / 2,
              y: (t1.pageY + t2.pageY) / 2,
            };
            orbitState.current.isPanning = true;
          }
        },

        onPanResponderRelease: () => {
          orbitState.current.lastPinchDist = 0;
          orbitState.current.isPanning = false;
        },

        onPanResponderTerminate: () => {
          orbitState.current.lastPinchDist = 0;
          orbitState.current.isPanning = false;
        },
      })
    ).current;

    const disposeMesh = () => {
      const scene = sceneRef.current;
      if (modelRef.current) {
        if (scene) scene.remove(modelRef.current);
        modelRef.current.geometry.dispose();
        if (Array.isArray(modelRef.current.material)) {
          modelRef.current.material.forEach((m) => m.dispose());
        } else {
          modelRef.current.material.dispose();
        }
        modelRef.current = null;
      }
      if (edgesRef.current) {
        if (scene) scene.remove(edgesRef.current);
        edgesRef.current.geometry.dispose();
        edgesRef.current = null;
      }
    };

    useEffect(() => {
      return () => {
        if (rafRef.current) {
          cancelAnimationFrame(rafRef.current);
        }
        if (rendererRef.current) {
          rendererRef.current.dispose();
        }
        disposeMesh();
      };
    }, []);

    const buildModel = useCallback(() => {
      const scene = sceneRef.current;
      if (!scene) return;

      disposeMesh();
      if (!geometry) return;

      const material = new THREE.MeshPhongMaterial({
        color: new THREE.Color(settings.modelColor),
        wireframe: settings.wireframe,
        side: THREE.DoubleSide,
        flatShading: true,
      });

      const mesh = new THREE.Mesh(geometry, material);
      const bbox = new THREE.Box3().setFromObject(mesh);
      const center = new THREE.Vector3();
      bbox.getCenter(center);
      mesh.position.sub(center);

      const size = new THREE.Vector3();
      bbox.getSize(size);
      const maxDim = Math.max(size.x, size.y, size.z);
      const fitRadius = Math.max(maxDim * 1.5, 10);

      resetView(fitRadius);

      scene.add(mesh);
      modelRef.current = mesh;

      if (settings.showEdges && !settings.wireframe) {
        const edgesGeom = new THREE.EdgesGeometry(geometry, 15);
        const edgesMat = new THREE.LineBasicMaterial({
          color: new THREE.Color(settings.modelColor).multiplyScalar(0.5),
        });
        const edges = new THREE.LineSegments(edgesGeom, edgesMat);
        edges.position.copy(mesh.position);
        scene.add(edges);
        edgesRef.current = edges;
      }

      const camera = cameraRef.current;
      if (camera instanceof THREE.PerspectiveCamera) {
        camera.near = Math.max(fitRadius / 100, 0.01);
        camera.far = Math.max(fitRadius * 10, 100);
        camera.updateProjectionMatrix();
      }
    }, [geometry, settings, resetView, updateCameraPosition]);

    const buildGrid = useCallback(() => {
      const scene = sceneRef.current;
      if (!scene) return;

      if (gridRef.current) {
        scene.remove(gridRef.current);
        gridRef.current = null;
      }

      if (settings.showGrid) {
        const grid = new THREE.GridHelper(100, 20, "#444444", "#222222");
        grid.position.y = 0;
        scene.add(grid);
        gridRef.current = grid;
      }
    }, [settings.showGrid]);

    const buildAxes = useCallback(() => {
      const scene = sceneRef.current;
      if (!scene) return;

      if (axesRef.current) {
        scene.remove(axesRef.current);
        axesRef.current = null;
      }

      if (settings.showAxes) {
        const axes = new THREE.AxesHelper(50);
        scene.add(axes);
        axesRef.current = axes;
      }
    }, [settings.showAxes]);

    const onContextCreate = useCallback(
      async (gl: ExpoWebGLRenderingContext) => {
        const renderer = new Renderer({ gl });
        renderer.setPixelRatio(PixelRatio.get());
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        rendererRef.current = renderer;

        const scene = new THREE.Scene();
        scene.background = new THREE.Color(settings.backgroundColor);
        sceneRef.current = scene;

        const camera = new THREE.PerspectiveCamera(50, width / Math.max(height, 1), 0.1, 2000);
        camera.position.set(50, 50, 50);
        camera.lookAt(0, 0, 0);
        cameraRef.current = camera;

        const ambientLight = new THREE.AmbientLight(0xffffff, settings.intensity / 2);
        scene.add(ambientLight);

        const spotLight = new THREE.SpotLight(0xffffff, settings.intensity);
        spotLight.position.set(50, 100, 50);
        spotLight.angle = 0.3;
        spotLight.penumbra = 0.5;
        spotLight.castShadow = true;
        scene.add(spotLight);

        const fillLight = new THREE.DirectionalLight(0xffffff, settings.intensity / 3);
        fillLight.position.set(-50, 30, -50);
        scene.add(fillLight);

        buildGrid();
        buildAxes();
        buildModel();

        const animate = () => {
          rafRef.current = requestAnimationFrame(animate);
          if (renderer && scene && camera) {
            renderer.render(scene, camera);
            gl.endFrameEXP();
          }
        };

        animate();
      },
      [settings.backgroundColor, settings.intensity, width, height, buildGrid, buildAxes, buildModel]
    );

    useEffect(() => {
      buildModel();
    }, [geometry, settings.wireframe, settings.showEdges, settings.modelColor, buildModel]);

    useEffect(() => {
      buildGrid();
    }, [settings.showGrid, buildGrid]);

    useEffect(() => {
      buildAxes();
    }, [settings.showAxes, buildAxes]);

    useEffect(() => {
      if (sceneRef.current) {
        sceneRef.current.background = new THREE.Color(settings.backgroundColor);
      }
    }, [settings.backgroundColor]);

    useEffect(() => {
      const scene = sceneRef.current;
      if (!scene) return;

      const lights: THREE.Light[] = [];
      scene.traverse((child) => {
        if ((child as THREE.Light).isLight) lights.push(child as THREE.Light);
      });

      if (lights.length >= 2) {
        (lights[0] as THREE.AmbientLight).intensity = settings.intensity / 2;
        if (lights[1] instanceof THREE.SpotLight) {
          lights[1].intensity = settings.intensity;
        }
      }
    }, [settings.intensity]);

    useEffect(() => {
      if (!cameraRef.current) return;

      const isOrtho = settings.orthographic;
      const current = cameraRef.current;

      if (isOrtho && current instanceof THREE.PerspectiveCamera) {
        const orthoCam = new THREE.OrthographicCamera(
          -width / 10,
          width / 10,
          height / 10,
          -height / 10,
          0.1,
          2000
        );
        orthoCam.position.copy(current.position);
        orthoCam.lookAt(orbitState.current.target);
        cameraRef.current = orthoCam;
      } else if (!isOrtho && current instanceof THREE.OrthographicCamera) {
        const perspCam = new THREE.PerspectiveCamera(50, width / Math.max(height, 1), 0.1, 2000);
        perspCam.position.copy(current.position);
        perspCam.lookAt(orbitState.current.target);
        cameraRef.current = perspCam;
      }

      updateCameraPosition();
    }, [settings.orthographic, width, height, updateCameraPosition]);

    const onLayout = useCallback((e: LayoutChangeEvent) => {
      const { width: w, height: h } = e.nativeEvent.layout;
      setWidth(w);
      setHeight(h);

      if (rendererRef.current) {
        rendererRef.current.setSize(w, h);
      }
      if (cameraRef.current) {
        if (cameraRef.current instanceof THREE.PerspectiveCamera) {
          cameraRef.current.aspect = w / Math.max(h, 1);
          cameraRef.current.updateProjectionMatrix();
        }
      }
    }, []);

    return (
      <View style={styles.container} onLayout={onLayout}>
        <GLView ref={glViewRef} style={styles.glView} onContextCreate={onContextCreate} />
        <View style={styles.gestureOverlay} {...panResponder.panHandlers} />
      </View>
    );
  }
);

STLViewer.displayName = "STLViewer";

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  glView: {
    flex: 1,
  },
  gestureOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 10,
  },
});
