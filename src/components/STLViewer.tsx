import React, { useRef, useCallback, useEffect, useState, forwardRef, useImperativeHandle } from "react";
import { View, Text, PanResponder, StyleSheet, LayoutChangeEvent, PixelRatio } from "react-native";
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
  fitCameraToModel: () => void;
  resetCamera: () => void;
  centerModel: () => void;
  focusOnModel: () => void;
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
    const lastTouchCount = useRef(0);
    const lastTapRef = useRef(0);
    const boxHelperRef = useRef<THREE.BoxHelper | null>(null);
    const sphereHelperRef = useRef<THREE.Mesh | null>(null);
    const originHelperRef = useRef<THREE.Mesh | null>(null);

    const [width, setWidth] = useState(0);
    const [height, setHeight] = useState(0);
    const dimsRef = useRef({ width: 0, height: 0 });
    const sceneReadyRef = useRef(false);
    const [debugInfo, setDebugInfo] = useState({
      cameraPos: { x: 0, y: 0, z: 0 },
      targetPos: { x: 0, y: 0, z: 0 },
    });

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

      const { width: w, height: h } = dimsRef.current;
      const aspect = Math.max(w / Math.max(h, 1), 0.01);

      if (camera instanceof THREE.PerspectiveCamera) {
        camera.aspect = aspect;
        camera.updateProjectionMatrix();
      } else if (camera instanceof THREE.OrthographicCamera) {
        const fov = 50;
        const visibleHeight = 2 * radius * Math.tan((fov * Math.PI) / 360);
        const visibleWidth = visibleHeight * aspect;

        camera.left = -visibleWidth / 2;
        camera.right = visibleWidth / 2;
        camera.top = visibleHeight / 2;
        camera.bottom = -visibleHeight / 2;
        camera.updateProjectionMatrix();
      }

      if (settings.showDebug) {
        setDebugInfo({
          cameraPos: {
            x: parseFloat(camera.position.x.toFixed(1)),
            y: parseFloat(camera.position.y.toFixed(1)),
            z: parseFloat(camera.position.z.toFixed(1)),
          },
          targetPos: {
            x: parseFloat(target.x.toFixed(1)),
            y: parseFloat(target.y.toFixed(1)),
            z: parseFloat(target.z.toFixed(1)),
          },
        });
      }
    }, [settings.showDebug]);

    const getModelMaxDim = useCallback(() => {
      if (!geometry) return 50;
      if (!geometry.boundingBox) {
        geometry.computeBoundingBox();
      }
      const size = new THREE.Vector3();
      geometry.boundingBox!.getSize(size);
      return Math.max(size.x, size.y, size.z) || 50;
    }, [geometry]);

    const getModelSizeText = useCallback(() => {
      if (!geometry || !geometry.boundingBox) return "";
      const size = new THREE.Vector3();
      geometry.boundingBox.getSize(size);
      return `${size.x.toFixed(1)} x ${size.y.toFixed(1)} x ${size.z.toFixed(1)}`;
    }, [geometry]);

    const buildDebugHelpers = useCallback(() => {
      const scene = sceneRef.current;
      if (!scene) return;

      // Clean up previous debug helpers
      if (boxHelperRef.current) {
        scene.remove(boxHelperRef.current);
        boxHelperRef.current = null;
      }
      if (sphereHelperRef.current) {
        scene.remove(sphereHelperRef.current);
        sphereHelperRef.current.geometry.dispose();
        if (Array.isArray(sphereHelperRef.current.material)) {
          sphereHelperRef.current.material.forEach((m) => m.dispose());
        } else {
          sphereHelperRef.current.material.dispose();
        }
        sphereHelperRef.current = null;
      }
      if (originHelperRef.current) {
        scene.remove(originHelperRef.current);
        originHelperRef.current.geometry.dispose();
        if (Array.isArray(originHelperRef.current.material)) {
          originHelperRef.current.material.forEach((m) => m.dispose());
        } else {
          originHelperRef.current.material.dispose();
        }
        originHelperRef.current = null;
      }

      if (settings.showDebug && modelRef.current && geometry) {
        // 1. Bounding Box Helper (Green wireframe box)
        const boxHelper = new THREE.BoxHelper(modelRef.current, 0x22c55e);
        scene.add(boxHelper);
        boxHelperRef.current = boxHelper;

        // 2. Bounding Sphere Helper (Muted wireframe sphere)
        if (!geometry.boundingSphere) {
          geometry.computeBoundingSphere();
        }
        const sphere = geometry.boundingSphere!;
        const sphereGeom = new THREE.SphereGeometry(sphere.radius || 1, 16, 16);
        const sphereMat = new THREE.MeshBasicMaterial({
          color: 0x71717a,
          wireframe: true,
          transparent: true,
          opacity: 0.15,
        });
        const sphereMesh = new THREE.Mesh(sphereGeom, sphereMat);
        sphereMesh.position.set(0, 0, 0); // centered at origin
        scene.add(sphereMesh);
        sphereHelperRef.current = sphereMesh;

        // 3. World Origin Helper (Red solid sphere)
        const originGeom = new THREE.SphereGeometry(Math.max(getModelMaxDim() * 0.015, 0.2), 8, 8);
        const originMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
        const originMesh = new THREE.Mesh(originGeom, originMat);
        originMesh.position.set(0, 0, 0);
        scene.add(originMesh);
        originHelperRef.current = originMesh;
      }
    }, [settings.showDebug, geometry, getModelMaxDim]);

    const centerModel = useCallback(() => {
      if (!geometry) return;
      geometry.computeBoundingBox();
      const center = new THREE.Vector3();
      geometry.boundingBox!.getCenter(center);
      geometry.translate(-center.x, -center.y, -center.z);
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();

      if (modelRef.current) {
        modelRef.current.position.set(0, 0, 0);
      }
      if (edgesRef.current) {
        edgesRef.current.position.set(0, 0, 0);
      }

      if (gridRef.current && settings.showGrid && geometry.boundingBox) {
        const maxDim = getModelMaxDim();
        gridRef.current.position.y = geometry.boundingBox.min.y - (maxDim * 0.01);
      }

      buildDebugHelpers();
    }, [geometry, settings.showGrid, getModelMaxDim, buildDebugHelpers]);

    const fitCameraToModel = useCallback(() => {
      const mesh = modelRef.current;
      if (!mesh || !geometry) return;
      const { width: w, height: h } = dimsRef.current;
      if (w === 0 || h === 0) return;

      const maxDim = getModelMaxDim();
      if (maxDim === 0) return;

      const camera = cameraRef.current;
      if (!camera) return;

      orbitState.current.target.set(0, 0, 0);

      const fov = 50;
      const vFov = (fov * Math.PI) / 180;
      const aspect = Math.max(w / Math.max(h, 1), 0.01);

      if (!geometry.boundingSphere) {
        geometry.computeBoundingSphere();
      }
      const sphere = geometry.boundingSphere!;
      const radius = sphere.radius || (maxDim / 2);

      let distance;
      if (aspect >= 1) {
        distance = radius / Math.sin(vFov / 2);
      } else {
        const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);
        distance = radius / Math.sin(hFov / 2);
      }

      const fitRadius = Math.max(distance * 1.25, 5);
      orbitState.current.radius = fitRadius;

      if (camera instanceof THREE.PerspectiveCamera) {
        camera.fov = fov;
        camera.aspect = aspect;
        camera.near = Math.max(fitRadius / 100, 0.01);
        camera.far = Math.max(fitRadius * 10, 100);
        camera.updateProjectionMatrix();
      } else if (camera instanceof THREE.OrthographicCamera) {
        camera.near = Math.max(fitRadius / 100, 0.01);
        camera.far = Math.max(fitRadius * 10, 100);

        const visibleHeight = 2 * fitRadius * Math.tan((fov * Math.PI) / 360);
        const visibleWidth = visibleHeight * aspect;
        camera.left = -visibleWidth / 2;
        camera.right = visibleWidth / 2;
        camera.top = visibleHeight / 2;
        camera.bottom = -visibleHeight / 2;
        camera.updateProjectionMatrix();
      }

      updateCameraPosition();
    }, [geometry, getModelMaxDim, updateCameraPosition]);

    const resetCamera = useCallback(() => {
      orbitState.current.theta = Math.PI / 4;
      orbitState.current.phi = Math.PI / 4;
      fitCameraToModel();
    }, [fitCameraToModel]);

    const focusOnModel = useCallback(() => {
      fitCameraToModel();
    }, [fitCameraToModel]);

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
      fitToScreen: fitCameraToModel,
      fitCameraToModel,
      resetCamera,
      centerModel,
      focusOnModel,
    }));

    const panResponder = useRef(
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,

        onPanResponderGrant: (evt) => {
          const touch = evt.nativeEvent;
          const now = Date.now();
          if (now - lastTapRef.current < 300) {
            fitCameraToModel();
          }
          lastTapRef.current = now;

          orbitState.current.lastTouch = { x: touch.pageX, y: touch.pageY };
          orbitState.current.isPanning = false;
        },

        onPanResponderMove: (evt) => {
          const touches = evt.nativeEvent.touches;
          if (!touches) return;

          const touchCount = touches.length;

          // Prevent delta jump when adding/removing fingers
          if (touchCount !== lastTouchCount.current) {
            if (touchCount === 1) {
              const touch = touches[0];
              orbitState.current.lastTouch = { x: touch.pageX, y: touch.pageY };
            } else if (touchCount === 2) {
              const t1 = touches[0];
              const t2 = touches[1];
              orbitState.current.lastTouch = {
                x: (t1.pageX + t2.pageX) / 2,
                y: (t1.pageY + t2.pageY) / 2,
              };
              orbitState.current.lastPinchDist = Math.hypot(t2.pageX - t1.pageX, t2.pageY - t1.pageY);
            }
            lastTouchCount.current = touchCount;
            return;
          }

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

            const camera = cameraRef.current;
            if (camera) {
              // Calculate dynamic screen-space panning factor so model moves exactly with fingers
              let panningSpeed = 0.05;
              const currentRadius = orbitState.current.radius;
              const currentHeight = dimsRef.current.height || 1;
              if (camera instanceof THREE.PerspectiveCamera) {
                const fovInRad = (camera.fov * Math.PI) / 180;
                const visibleHeight = 2 * currentRadius * Math.tan(fovInRad / 2);
                panningSpeed = visibleHeight / currentHeight;
              } else if (camera instanceof THREE.OrthographicCamera) {
                const visibleHeight = camera.top - camera.bottom;
                panningSpeed = visibleHeight / currentHeight;
              }

              const dir = new THREE.Vector3();
              camera.getWorldDirection(dir);
              const right = new THREE.Vector3();
              right.crossVectors(camera.up, dir).normalize();
              const up = new THREE.Vector3();
              up.crossVectors(dir, right).normalize();

              orbitState.current.target.add(right.multiplyScalar(-dx * panningSpeed));
              orbitState.current.target.add(up.multiplyScalar(dy * panningSpeed));
              updateCameraPosition();
            }

            const dist = Math.hypot(t2.pageX - t1.pageX, t2.pageY - t1.pageY);
            if (orbitState.current.lastPinchDist > 0) {
              const scale = orbitState.current.lastPinchDist / dist;
              const maxDim = getModelMaxDim();
              const minRadius = Math.max(maxDim * 0.05, 0.1);
              const maxRadius = Math.max(maxDim * 10, 500);

              orbitState.current.radius = Math.max(
                minRadius,
                Math.min(maxRadius, orbitState.current.radius * scale)
              );
              updateCameraPosition();
            }
            orbitState.current.lastPinchDist = dist;
            orbitState.current.lastTouch = {
              x: (t1.pageX + t2.pageX) / 2,
              y: (t1.pageY + t2.pageY) / 2,
            };
          }
        },

        onPanResponderRelease: () => {
          orbitState.current.lastPinchDist = 0;
          orbitState.current.isPanning = false;
          lastTouchCount.current = 0;
        },

        onPanResponderTerminate: () => {
          orbitState.current.lastPinchDist = 0;
          orbitState.current.isPanning = false;
          lastTouchCount.current = 0;
        },
      })
    ).current;

    const disposeMesh = () => {
      const scene = sceneRef.current;
      if (modelRef.current) {
        if (scene) scene.remove(modelRef.current);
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

      if (boxHelperRef.current) {
        if (scene) scene.remove(boxHelperRef.current);
        boxHelperRef.current = null;
      }
      if (sphereHelperRef.current) {
        if (scene) scene.remove(sphereHelperRef.current);
        sphereHelperRef.current.geometry.dispose();
        if (Array.isArray(sphereHelperRef.current.material)) {
          sphereHelperRef.current.material.forEach((m) => m.dispose());
        } else {
          sphereHelperRef.current.material.dispose();
        }
        sphereHelperRef.current = null;
      }
      if (originHelperRef.current) {
        if (scene) scene.remove(originHelperRef.current);
        originHelperRef.current.geometry.dispose();
        if (Array.isArray(originHelperRef.current.material)) {
          originHelperRef.current.material.forEach((m) => m.dispose());
        } else {
          originHelperRef.current.material.dispose();
        }
        originHelperRef.current = null;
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
        if (geometry) geometry.dispose();
      };
    }, [geometry]);
    const buildModel = useCallback(() => {
      const scene = sceneRef.current;
      if (!scene) return;

      disposeMesh();
      if (!geometry) return;

      // 1. Center the geometry vertices around the local origin
      geometry.center();
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();

      const material = new THREE.MeshPhongMaterial({
        color: new THREE.Color(settings.modelColor),
        wireframe: settings.wireframe,
        side: THREE.DoubleSide,
        flatShading: true,
      });

      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(0, 0, 0);

      scene.add(mesh);
      modelRef.current = mesh;

      if (settings.showEdges && !settings.wireframe) {
        const edgesGeom = new THREE.EdgesGeometry(geometry, 15);
        const edgesMat = new THREE.LineBasicMaterial({
          color: new THREE.Color(settings.modelColor).multiplyScalar(0.5),
        });
        const edges = new THREE.LineSegments(edgesGeom, edgesMat);
        edges.position.set(0, 0, 0);
        scene.add(edges);
        edgesRef.current = edges;
      }

      // Dynamic light positioning based on model dimensions
      const maxDim = getModelMaxDim();
      scene.traverse((child) => {
        if (child instanceof THREE.SpotLight) {
          child.position.set(maxDim * 1.5, maxDim * 3, maxDim * 1.5);
        } else if (child instanceof THREE.DirectionalLight) {
          child.position.set(-maxDim * 1.5, maxDim * 1.5, -maxDim * 1.5);
        }
      });

      // Reset orbit angles and fit camera — modelRef is already set so this works
      orbitState.current.theta = Math.PI / 4;
      orbitState.current.phi = Math.PI / 4;
      fitCameraToModel();

      buildDebugHelpers();
    }, [geometry, settings, fitCameraToModel, getModelMaxDim, buildDebugHelpers]);

    const buildGrid = useCallback(() => {
      const scene = sceneRef.current;
      if (!scene) return;

      if (gridRef.current) {
        scene.remove(gridRef.current);
        gridRef.current = null;
      }

      if (settings.showGrid) {
        const maxDim = getModelMaxDim();
        const gridSize = Math.max(maxDim * 4, 20);
        const grid = new THREE.GridHelper(gridSize, 20, "#444444", "#222222");
        
        // Put grid slightly below the model's bottom boundary to prevent z-fighting
        if (geometry && geometry.boundingBox) {
          grid.position.y = geometry.boundingBox.min.y - (maxDim * 0.01);
        } else {
          grid.position.y = 0;
        }

        scene.add(grid);
        gridRef.current = grid;
      }
    }, [settings.showGrid, getModelMaxDim, geometry]);

    const buildAxes = useCallback(() => {
      const scene = sceneRef.current;
      if (!scene) return;

      if (axesRef.current) {
        scene.remove(axesRef.current);
        axesRef.current = null;
      }

      if (settings.showAxes) {
        const maxDim = getModelMaxDim();
        const axesSize = Math.max(maxDim * 0.8, 10);
        const axes = new THREE.AxesHelper(axesSize);
        scene.add(axes);
        axesRef.current = axes;
      }
    }, [settings.showAxes, getModelMaxDim]);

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

        const { width: initW, height: initH } = dimsRef.current;
        const safeAspect = Math.max(initW / Math.max(initH, 1), 0.01);
        const camera = new THREE.PerspectiveCamera(50, safeAspect, 0.1, 2000);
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
          const currentCamera = cameraRef.current;
          if (renderer && scene && currentCamera) {
            renderer.render(scene, currentCamera);
            gl.endFrameEXP();
          }
        };

        animate();
      },
      [settings.backgroundColor, settings.intensity, buildGrid, buildAxes, buildModel]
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
      buildDebugHelpers();
    }, [settings.showDebug, buildDebugHelpers]);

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
      const { width: w, height: h } = dimsRef.current;
      const safeAspect = Math.max(w / Math.max(h, 1), 0.01);

      if (isOrtho && current instanceof THREE.PerspectiveCamera) {
        const orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 2000);
        orthoCam.position.copy(current.position);
        orthoCam.lookAt(orbitState.current.target);
        cameraRef.current = orthoCam;
      } else if (!isOrtho && current instanceof THREE.OrthographicCamera) {
        const perspCam = new THREE.PerspectiveCamera(50, safeAspect, 0.1, 2000);
        perspCam.position.copy(current.position);
        perspCam.lookAt(orbitState.current.target);
        cameraRef.current = perspCam;
      }

      updateCameraPosition();
    }, [settings.orthographic, updateCameraPosition]);

    const onLayout = useCallback((e: LayoutChangeEvent) => {
      const { width: w, height: h } = e.nativeEvent.layout;
      dimsRef.current = { width: w, height: h };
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

      if (w > 0 && h > 0 && cameraRef.current && modelRef.current && geometry) {
        if (!sceneReadyRef.current) {
          sceneReadyRef.current = true;
        }
        fitCameraToModel();
      }
    }, [fitCameraToModel, geometry]);

    return (
      <View style={styles.container} onLayout={onLayout}>
        <GLView ref={glViewRef} style={styles.glView} onContextCreate={onContextCreate} />
        <View style={styles.gestureOverlay} {...panResponder.panHandlers} />
        {settings.showDebug && geometry && (
          <View style={styles.debugHud}>
            <Text style={styles.debugText}>CAM POS: {debugInfo.cameraPos.x}, {debugInfo.cameraPos.y}, {debugInfo.cameraPos.z}</Text>
            <Text style={styles.debugText}>TARGET: {debugInfo.targetPos.x}, {debugInfo.targetPos.y}, {debugInfo.targetPos.z}</Text>
            {geometry.boundingBox && (
              <Text style={styles.debugText}>SIZE: {getModelSizeText()}</Text>
            )}
            {geometry.boundingSphere && (
              <Text style={styles.debugText}>SPHERE R: {geometry.boundingSphere.radius.toFixed(1)}</Text>
            )}
          </View>
        )}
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
  debugHud: {
    position: "absolute",
    top: 110,
    left: 12,
    backgroundColor: "rgba(9, 9, 11, 0.75)",
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#27272a",
    zIndex: 30,
    pointerEvents: "none",
  },
  debugText: {
    fontFamily: "monospace",
    fontSize: 10,
    color: "#a1a1aa",
    lineHeight: 14,
  },
});
