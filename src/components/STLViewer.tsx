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
  setModelRotation: (x: number, y: number, z: number) => void;
  setModelPosition: (x: number, y: number, z: number) => void;
  resetModelTransform: () => void;
}

// ─── Default orbit angles ──────────────────────────────────────────
// These defaults start the camera looking at the model from a centered,
// slightly elevated front view so it appears in the middle of the viewport.
const DEFAULT_THETA = -Math.PI / 2;
const DEFAULT_PHI = Math.PI / 2.2;
const DEFAULT_FOV = 50;
const FIT_PADDING = 1.4; // 40 % padding around bounding sphere

export const STLViewer = forwardRef<STLViewerHandle, STLViewerProps>(
  ({ geometry, settings }, ref) => {
    // ── Three.js scene objects ─────────────────────────────────────
    const sceneRef = useRef<THREE.Scene | null>(null);
    const cameraRef = useRef<THREE.PerspectiveCamera | THREE.OrthographicCamera | null>(null);
    const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
    const modelRef = useRef<THREE.Mesh | null>(null);
    const edgesRef = useRef<THREE.LineSegments | null>(null);
    const gridRef = useRef<THREE.GridHelper | null>(null);
    const axesRef = useRef<THREE.AxesHelper | null>(null);
    const glViewRef = useRef<GLView>(null);
    const rafRef = useRef<number>(0);

    // ── Debug helpers ──────────────────────────────────────────────
    const boxHelperRef = useRef<THREE.BoxHelper | null>(null);
    const sphereHelperRef = useRef<THREE.Mesh | null>(null);
    const originHelperRef = useRef<THREE.Mesh | null>(null);

    // ── Layout dimensions ──────────────────────────────────────────
    const [width, setWidth] = useState(0);
    const [height, setHeight] = useState(0);
    const dimsRef = useRef({ width: 0, height: 0 });

    // ── Model Transform (User applied overrides) ───────────────────
    const modelTransformRef = useRef({
      pos: { x: 0, y: 0, z: 0 },
      rot: { x: 0, y: 0, z: 0 },
    });

    // ── Fit-pending flag: ensures we fit after BOTH GL + layout are ready
    const needsFitRef = useRef(false);

    // ── Touch tracking ─────────────────────────────────────────────
    const lastTouchCount = useRef(0);
    const lastTapRef = useRef(0);

    // ── Reusable vectors for gesture hot-path ─────────────────────
    const _dir = useRef(new THREE.Vector3()).current;
    const _right = useRef(new THREE.Vector3()).current;
    const _up = useRef(new THREE.Vector3()).current;

    // ── Debug HUD state ────────────────────────────────────────────
    const [debugInfo, setDebugInfo] = useState({
      cameraPos: { x: 0, y: 0, z: 0 },
      targetPos: { x: 0, y: 0, z: 0 },
      cameraStats: { fov: 0, aspect: 0, near: 0, far: 0 },
    });

    // ── Orbit state (mutable ref, not React state) ─────────────────
    const orbitState = useRef({
      theta: DEFAULT_THETA,
      phi: DEFAULT_PHI,
      radius: 100,
      target: new THREE.Vector3(0, 0, 0),
      lastTouch: { x: 0, y: 0 },
      lastPinchDist: 0,
      isPanning: false,
    });

    // ═══════════════════════════════════════════════════════════════
    //  CAMERA POSITIONING
    // ═══════════════════════════════════════════════════════════════
    const updateCameraPosition = useCallback(() => {
      const { theta, phi, radius, target } = orbitState.current;
      const camera = cameraRef.current;
      if (!camera) return;

      // Spherical → Cartesian, offset by orbit target
      const x = target.x + radius * Math.sin(phi) * Math.cos(theta);
      const y = target.y + radius * Math.cos(phi);
      const z = target.z + radius * Math.sin(phi) * Math.sin(theta);

      camera.position.set(x, y, z);
      camera.lookAt(target);

      // Update projection
      const { width: w, height: h } = dimsRef.current;
      const aspect = Math.max(w / Math.max(h, 1), 0.01);

      if (camera instanceof THREE.PerspectiveCamera) {
        camera.aspect = aspect;
        camera.updateProjectionMatrix();
      } else if (camera instanceof THREE.OrthographicCamera) {
        const vFov = DEFAULT_FOV;
        const visibleHeight = 2 * radius * Math.tan((vFov * Math.PI) / 360);
        const visibleWidth = visibleHeight * aspect;
        camera.left = -visibleWidth / 2;
        camera.right = visibleWidth / 2;
        camera.top = visibleHeight / 2;
        camera.bottom = -visibleHeight / 2;
        camera.updateProjectionMatrix();
      }

      // Debug HUD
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
          cameraStats: camera instanceof THREE.PerspectiveCamera ? {
            fov: camera.fov,
            aspect: parseFloat(camera.aspect.toFixed(2)),
            near: camera.near,
            far: camera.far
          } : { fov: 0, aspect: 0, near: 0, far: 0 }
        });
      }
    }, [settings.showDebug]);

    // ═══════════════════════════════════════════════════════════════
    //  MODEL METRICS
    // ═══════════════════════════════════════════════════════════════
    const getModelMaxDim = useCallback(() => {
      if (!geometry) return 50;
      if (!geometry.boundingBox) geometry.computeBoundingBox();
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

    // ═══════════════════════════════════════════════════════════════
    //  DEBUG HELPERS
    // ═══════════════════════════════════════════════════════════════
    const buildDebugHelpers = useCallback(() => {
      const scene = sceneRef.current;
      if (!scene) return;

      // Tear down old helpers
      if (boxHelperRef.current) { scene.remove(boxHelperRef.current); boxHelperRef.current = null; }
      if (sphereHelperRef.current) {
        scene.remove(sphereHelperRef.current);
        sphereHelperRef.current.geometry.dispose();
        (sphereHelperRef.current.material as THREE.Material).dispose();
        sphereHelperRef.current = null;
      }
      if (originHelperRef.current) {
        scene.remove(originHelperRef.current);
        originHelperRef.current.geometry.dispose();
        (originHelperRef.current.material as THREE.Material).dispose();
        originHelperRef.current = null;
      }

      if (settings.showDebug && modelRef.current && geometry) {
        // "Placeholder Strategy" (from article) - A purple wireframe box independent of the complex geometry
        // to verify that the camera is correctly pointed at the right location and clipping planes are okay.
        if (!geometry.boundingSphere) geometry.computeBoundingSphere();
        const bSphere = geometry.boundingSphere!;
        
        const phSize = bSphere.radius * 1.5;
        const placeholderGeom = new THREE.BoxGeometry(phSize, phSize, phSize);
        const placeholderMat = new THREE.MeshBasicMaterial({ color: 0xff00ff, wireframe: true });
        const placeholder = new THREE.Mesh(placeholderGeom, placeholderMat);
        scene.add(placeholder);
        boxHelperRef.current = placeholder as any;

        // Bounding sphere (muted wireframe)
        if (!geometry.boundingSphere) geometry.computeBoundingSphere();
        const bs2 = geometry.boundingSphere!;
        const sGeom = new THREE.SphereGeometry(bs2.radius || 1, 16, 16);
        const sMat = new THREE.MeshBasicMaterial({
          color: 0x71717a, wireframe: true, transparent: true, opacity: 0.15,
        });
        const sMesh = new THREE.Mesh(sGeom, sMat);
        sMesh.position.copy(bs2.center); // should be (0,0,0)
        scene.add(sMesh);
        sphereHelperRef.current = sMesh;

        // World origin marker (red sphere)
        const oGeom = new THREE.SphereGeometry(Math.max(getModelMaxDim() * 0.015, 0.2), 8, 8);
        const oMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
        const oMesh = new THREE.Mesh(oGeom, oMat);
        oMesh.position.set(0, 0, 0);
        scene.add(oMesh);
        originHelperRef.current = oMesh;
      }
    }, [settings.showDebug, geometry, getModelMaxDim]);

    // ═══════════════════════════════════════════════════════════════
    //  CENTER MODEL (translate geometry vertices to origin)
    // ═══════════════════════════════════════════════════════════════
    const centerModel = useCallback(() => {
      if (!geometry) return;

      // Compute fresh bounding box → get its centre → shift vertices
      geometry.computeBoundingBox();
      const center = new THREE.Vector3();
      geometry.boundingBox!.getCenter(center);

      // Only translate if the centre is significantly off-origin
      if (center.lengthSq() > 0.0001) {
        geometry.translate(-center.x, -center.y, -center.z);
      }

      // Recompute bounds after translation
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();

      // Reset mesh world-space position to origin
      if (modelRef.current) modelRef.current.position.set(0, 0, 0);
      if (edgesRef.current) edgesRef.current.position.set(0, 0, 0);

      // Snap grid to bottom of model
      if (gridRef.current && settings.showGrid && geometry.boundingBox) {
        const maxDim = getModelMaxDim();
        gridRef.current.position.y = geometry.boundingBox.min.y - maxDim * 0.01;
      }

      buildDebugHelpers();
    }, [geometry, settings.showGrid, getModelMaxDim, buildDebugHelpers]);

    // ═══════════════════════════════════════════════════════════════
    //  FIT CAMERA TO MODEL (CAD-style "Zoom Extents")
    // ═══════════════════════════════════════════════════════════════
    const fitCameraToModel = useCallback(() => {
      if (!modelRef.current || !geometry) return;

      const { width: w, height: h } = dimsRef.current;
      if (w === 0 || h === 0) {
        // Layout isn't ready yet — mark pending so onLayout will re-call
        needsFitRef.current = true;
        return;
      }

      // 1. Make sure bounding data is fresh
      if (!geometry.boundingBox) geometry.computeBoundingBox();
      if (!geometry.boundingSphere) geometry.computeBoundingSphere();

      const sphere = geometry.boundingSphere!;
      const sphereRadius = sphere.radius || 1;

      // 2. Camera target = sphere centre (should be ≈ (0,0,0) after centering)
      orbitState.current.target.copy(sphere.center);

      // 3. Compute ideal camera distance from FOV + sphere radius
      const aspect = Math.max(w / Math.max(h, 1), 0.01);
      const vFovRad = (DEFAULT_FOV * Math.PI) / 180;

      let distance: number;
      if (aspect >= 1) {
        // Landscape or square — vertical FOV is the constraining dimension
        distance = sphereRadius / Math.sin(vFovRad / 2);
      } else {
        // Portrait — horizontal FOV is narrower
        const hFovRad = 2 * Math.atan(Math.tan(vFovRad / 2) * aspect);
        distance = sphereRadius / Math.sin(hFovRad / 2);
      }

      const fitRadius = Math.max(distance * FIT_PADDING, 5);
      orbitState.current.radius = fitRadius;

      // 4. Set clipping planes
      const camera = cameraRef.current;
      if (!camera) return;

      if (camera instanceof THREE.PerspectiveCamera) {
        camera.fov = DEFAULT_FOV;
        camera.aspect = aspect;
        camera.near = Math.max(fitRadius / 100, 0.01);
        camera.far = Math.max(fitRadius * 10, 100);
        camera.updateProjectionMatrix();
      } else if (camera instanceof THREE.OrthographicCamera) {
        const visibleHeight = 2 * fitRadius * Math.tan(vFovRad / 2);
        const visibleWidth = visibleHeight * aspect;
        camera.left = -visibleWidth / 2;
        camera.right = visibleWidth / 2;
        camera.top = visibleHeight / 2;
        camera.bottom = -visibleHeight / 2;
        camera.near = Math.max(fitRadius / 100, 0.01);
        camera.far = Math.max(fitRadius * 10, 100);
        camera.updateProjectionMatrix();
      }

      // 5. Apply camera position
      updateCameraPosition();

      needsFitRef.current = false;
    }, [geometry, updateCameraPosition]);

    // ── Convenience wrappers ───────────────────────────────────────
    const resetCamera = useCallback(() => {
      orbitState.current.theta = DEFAULT_THETA;
      orbitState.current.phi = DEFAULT_PHI;
      orbitState.current.target.set(0, 0, 0);
      fitCameraToModel();
    }, [fitCameraToModel]);

    const focusOnModel = useCallback(() => {
      orbitState.current.target.set(0, 0, 0);
      fitCameraToModel();
    }, [fitCameraToModel]);

    // ═══════════════════════════════════════════════════════════════
    //  IMPERATIVE HANDLE (exposed to parent via ref)
    // ═══════════════════════════════════════════════════════════════
    useImperativeHandle(ref, () => ({
      takeScreenshot: async () => {
        try {
          const opts: SnapshotOptions = { format: "png" };
          const snapshot = await glViewRef.current?.takeSnapshotAsync(opts);
          return snapshot?.localUri ?? null;
        } catch {
          return null;
        }
      },
      fitToScreen: fitCameraToModel,
      fitCameraToModel,
      resetCamera,
      centerModel,
      focusOnModel,
      setModelRotation: (x: number, y: number, z: number) => {
        modelTransformRef.current.rot = { x, y, z };
        const rx = THREE.MathUtils.degToRad(x);
        const ry = THREE.MathUtils.degToRad(y);
        const rz = THREE.MathUtils.degToRad(z);
        if (modelRef.current) modelRef.current.rotation.set(rx, ry, rz);
        if (edgesRef.current) edgesRef.current.rotation.set(rx, ry, rz);
      },
      setModelPosition: (x: number, y: number, z: number) => {
        modelTransformRef.current.pos = { x, y, z };
        if (modelRef.current) modelRef.current.position.set(x, y, z);
        if (edgesRef.current) edgesRef.current.position.set(x, y, z);
      },
      resetModelTransform: () => {
        modelTransformRef.current = { pos: { x: 0, y: 0, z: 0 }, rot: { x: 0, y: 0, z: 0 } };
        if (modelRef.current) {
          modelRef.current.position.set(0, 0, 0);
          modelRef.current.rotation.set(0, 0, 0);
        }
        if (edgesRef.current) {
          edgesRef.current.position.set(0, 0, 0);
          edgesRef.current.rotation.set(0, 0, 0);
        }
      },
    }), [fitCameraToModel, resetCamera, centerModel, focusOnModel]);

    // ═══════════════════════════════════════════════════════════════
    //  PAN RESPONDER (touch gestures)
    // ═══════════════════════════════════════════════════════════════
    const panResponder = useRef(
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,

        onPanResponderGrant: (evt) => {
          const touch = evt.nativeEvent;
          const now = Date.now();

          // Double-tap → reset view
          if (now - lastTapRef.current < 300) {
            // Use refs directly to avoid stale closure
            orbitState.current.theta = DEFAULT_THETA;
            orbitState.current.phi = DEFAULT_PHI;
            orbitState.current.target.set(0, 0, 0);
            // We can't call fitCameraToModel from a static PanResponder,
            // so we replicate the essential camera update here.
            doFitCamera();
          }
          lastTapRef.current = now;

          orbitState.current.lastTouch = { x: touch.pageX, y: touch.pageY };
          orbitState.current.isPanning = false;
        },

        onPanResponderMove: (evt) => {
          const touches = evt.nativeEvent.touches;
          if (!touches) return;

          const touchCount = touches.length;

          // Prevent delta-jump when finger count changes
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
              orbitState.current.lastPinchDist = Math.hypot(
                t2.pageX - t1.pageX,
                t2.pageY - t1.pageY
              );
            }
            lastTouchCount.current = touchCount;
            return;
          }

          if (touchCount === 1) {
            // ── Single finger = Orbit ──
            const touch = touches[0];
            const dx = touch.pageX - orbitState.current.lastTouch.x;
            const dy = touch.pageY - orbitState.current.lastTouch.y;

            orbitState.current.theta -= dx * 0.008;
            orbitState.current.phi = Math.max(
              0.1,
              Math.min(Math.PI - 0.1, orbitState.current.phi + dy * 0.008)
            );
            orbitState.current.lastTouch = { x: touch.pageX, y: touch.pageY };
            doUpdateCamera();
          } else if (touchCount === 2) {
            const t1 = touches[0];
            const t2 = touches[1];

            // ── Two-finger drag = Pan ──
            const dx = (t1.pageX + t2.pageX) / 2 - orbitState.current.lastTouch.x;
            const dy = (t1.pageY + t2.pageY) / 2 - orbitState.current.lastTouch.y;

            const camera = cameraRef.current;
            if (camera) {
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

              const d = _dir;
              camera.getWorldDirection(d);
              const r = _right.crossVectors(camera.up, d).normalize();
              const u = _up.crossVectors(d, r).normalize();

              orbitState.current.target.add(r.multiplyScalar(dx * panningSpeed));
              orbitState.current.target.add(u.multiplyScalar(dy * panningSpeed));
              doUpdateCamera();
            }

            // ── Two-finger pinch = Zoom ──
            const dist = Math.hypot(t2.pageX - t1.pageX, t2.pageY - t1.pageY);
            if (orbitState.current.lastPinchDist > 0) {
              const scale = orbitState.current.lastPinchDist / dist;
              const maxDim = getMaxDimDirect();
              const minRadius = Math.max(maxDim * 0.05, 0.1);
              const maxRadius = Math.max(maxDim * 10, 500);

              orbitState.current.radius = Math.max(
                minRadius,
                Math.min(maxRadius, orbitState.current.radius * scale)
              );
              doUpdateCamera();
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

    // ── Direct ref-based helpers for PanResponder (avoid stale closures) ──
    function doUpdateCamera() {
      const { theta, phi, radius, target } = orbitState.current;
      const camera = cameraRef.current;
      if (!camera) return;

      const x = target.x + radius * Math.sin(phi) * Math.cos(theta);
      const y = target.y + radius * Math.cos(phi);
      const z = target.z + radius * Math.sin(phi) * Math.sin(theta);

      camera.position.set(x, y, z);
      camera.lookAt(target);
      console.log("move: " + x.toFixed(1) + ", " + y.toFixed(1) + ", " + z.toFixed(1));

      const { width: w, height: h } = dimsRef.current;
      const aspect = Math.max(w / Math.max(h, 1), 0.01);

      if (camera instanceof THREE.PerspectiveCamera) {
        camera.aspect = aspect;
        camera.updateProjectionMatrix();
      } else if (camera instanceof THREE.OrthographicCamera) {
        const visibleHeight = 2 * radius * Math.tan((DEFAULT_FOV * Math.PI) / 360);
        const visibleWidth = visibleHeight * aspect;
        camera.left = -visibleWidth / 2;
        camera.right = visibleWidth / 2;
        camera.top = visibleHeight / 2;
        camera.bottom = -visibleHeight / 2;
        camera.updateProjectionMatrix();
      }
    }

    function doFitCamera() {
      const mesh = modelRef.current;
      const geom = mesh?.geometry;
      if (!mesh || !geom) return;

      const { width: w, height: h } = dimsRef.current;
      if (w === 0 || h === 0) return;

      if (!geom.boundingSphere) geom.computeBoundingSphere();
      const sphere = geom.boundingSphere!;
      const sphereRadius = sphere.radius || 1;

      orbitState.current.target.copy(sphere.center);

      const aspect = Math.max(w / Math.max(h, 1), 0.01);
      const vFovRad = (DEFAULT_FOV * Math.PI) / 180;

      let distance: number;
      if (aspect >= 1) {
        distance = sphereRadius / Math.sin(vFovRad / 2);
      } else {
        const hFovRad = 2 * Math.atan(Math.tan(vFovRad / 2) * aspect);
        distance = sphereRadius / Math.sin(hFovRad / 2);
      }

      orbitState.current.radius = Math.max(distance * FIT_PADDING, 5);

      const camera = cameraRef.current;
      if (camera) {
        const fitR = orbitState.current.radius;
        if (camera instanceof THREE.PerspectiveCamera) {
          camera.fov = DEFAULT_FOV;
          camera.aspect = aspect;
          camera.near = Math.max(fitR / 100, 0.01);
          camera.far = Math.max(fitR * 10, 100);
          camera.updateProjectionMatrix();
        } else if (camera instanceof THREE.OrthographicCamera) {
          const visH = 2 * fitR * Math.tan(vFovRad / 2);
          const visW = visH * aspect;
          camera.left = -visW / 2;
          camera.right = visW / 2;
          camera.top = visH / 2;
          camera.bottom = -visH / 2;
          camera.near = Math.max(fitR / 100, 0.01);
          camera.far = Math.max(fitR * 10, 100);
          camera.updateProjectionMatrix();
        }
      }

      doUpdateCamera();
    }

    function getMaxDimDirect(): number {
      const mesh = modelRef.current;
      if (!mesh) return 50;
      const geom = mesh.geometry;
      if (!geom) return 50;
      if (!geom.boundingBox) geom.computeBoundingBox();
      const size = new THREE.Vector3();
      geom.boundingBox!.getSize(size);
      return Math.max(size.x, size.y, size.z) || 50;
    }

    // ═══════════════════════════════════════════════════════════════
    //  DISPOSE MESH
    // ═══════════════════════════════════════════════════════════════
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
        (edgesRef.current.material as THREE.Material).dispose();
        edgesRef.current = null;
      }

      // Debug helpers
      if (boxHelperRef.current) { if (scene) scene.remove(boxHelperRef.current); boxHelperRef.current = null; }
      if (sphereHelperRef.current) {
        if (scene) scene.remove(sphereHelperRef.current);
        sphereHelperRef.current.geometry.dispose();
        (sphereHelperRef.current.material as THREE.Material).dispose();
        sphereHelperRef.current = null;
      }
      if (originHelperRef.current) {
        if (scene) scene.remove(originHelperRef.current);
        originHelperRef.current.geometry.dispose();
        (originHelperRef.current.material as THREE.Material).dispose();
        originHelperRef.current = null;
      }

      if (gridRef.current) {
        if (scene) scene.remove(gridRef.current);
        gridRef.current.geometry.dispose();
        (gridRef.current.material as THREE.Material).dispose();
        gridRef.current = null;
      }

      if (axesRef.current) {
        if (scene) scene.remove(axesRef.current);
        axesRef.current.geometry.dispose();
        (axesRef.current.material as THREE.Material).dispose();
        axesRef.current = null;
      }
    };

    // ── Unmount-only cleanup ─────────────────────────────────────
    useEffect(() => {
      return () => {
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        if (rendererRef.current) rendererRef.current.dispose();
        if (sceneRef.current) {
          const scene = sceneRef.current;
          scene.traverse((child) => {
            if ((child as THREE.Light).isLight) {
              if (child instanceof THREE.SpotLight) child.dispose();
            }
          });
          scene.clear();
          sceneRef.current = null;
        }
        disposeMesh();
        if (geometry) geometry.dispose();
      };
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    // Geometry lifecycle cleanup
    useEffect(() => {
      return () => {
        disposeMesh();
        if (geometry) geometry.dispose();
      };
    }, [geometry]);

    // ═══════════════════════════════════════════════════════════════
    //  BUILD MODEL
    // ═══════════════════════════════════════════════════════════════
    const buildModel = useCallback(() => {
      const scene = sceneRef.current;
      if (!scene) return;

      disposeMesh();
      if (!geometry) return;

      // ─── Step 1–3: Center the geometry at the world origin ───────
      geometry.computeBoundingBox();
      const center = new THREE.Vector3();
      geometry.boundingBox!.getCenter(center);

      if (center.lengthSq() > 0.0001) {
        geometry.translate(-center.x, -center.y, -center.z);
      }

      // ─── Step 4: Recompute bounds after centering ────────────────
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();

      // ─── Create mesh and apply transforms ──────────────────────────
      // "Isolate and Simplify" (from article) - Override material when debugging
      // MeshNormalMaterial ignores lights, allowing us to rule out lighting issues.
      const material = settings.showDebug
        ? new THREE.MeshNormalMaterial({ wireframe: settings.wireframe, side: THREE.DoubleSide, flatShading: true })
        : new THREE.MeshPhongMaterial({
            color: new THREE.Color(settings.modelColor),
            wireframe: settings.wireframe,
            side: THREE.DoubleSide,
            flatShading: true,
          });

      const mesh = new THREE.Mesh(geometry, material);
      const { pos, rot } = modelTransformRef.current;
      mesh.position.set(pos.x, pos.y, pos.z);
      mesh.rotation.set(THREE.MathUtils.degToRad(rot.x), THREE.MathUtils.degToRad(rot.y), THREE.MathUtils.degToRad(rot.z));
      scene.add(mesh);
      modelRef.current = mesh;

      // ─── Optional edge lines ─────────────────────────────────────
      if (settings.showEdges && !settings.wireframe) {
        const edgesGeom = new THREE.EdgesGeometry(geometry, 15);
        const edgesMat = new THREE.LineBasicMaterial({
          color: new THREE.Color(settings.modelColor).multiplyScalar(0.5),
        });
        const edges = new THREE.LineSegments(edgesGeom, edgesMat);
        edges.position.set(pos.x, pos.y, pos.z);
        edges.rotation.set(THREE.MathUtils.degToRad(rot.x), THREE.MathUtils.degToRad(rot.y), THREE.MathUtils.degToRad(rot.z));
        scene.add(edges);
        edgesRef.current = edges;
      }

      // ─── Position lights relative to model size ──────────────────
      const maxDim = getModelMaxDim();
      scene.traverse((child) => {
        if (child instanceof THREE.SpotLight) {
          child.position.set(maxDim * 1.5, maxDim * 3, maxDim * 1.5);
        } else if (child instanceof THREE.DirectionalLight) {
          child.position.set(-maxDim * 1.5, maxDim * 1.5, -maxDim * 1.5);
        }
      });

      // ─── Steps 5–7: Reset orbit and fit camera ──────────────────
      orbitState.current.theta = DEFAULT_THETA;
      orbitState.current.phi = DEFAULT_PHI;
      orbitState.current.target.set(0, 0, 0);

      // Apply a centered initial camera pose immediately so the model
      // appears in the middle of the viewport even before layout-based fitting.
      needsFitRef.current = true;
      const { width: w, height: h } = dimsRef.current;
      if (w > 0 && h > 0) {
        fitCameraToModel();
        needsFitRef.current = false;
      } else {
        updateCameraPosition();
      }

      buildDebugHelpers();
    }, [geometry, settings.modelColor, settings.wireframe, settings.showEdges, fitCameraToModel, getModelMaxDim, buildDebugHelpers]);

    // ═══════════════════════════════════════════════════════════════
    //  BUILD GRID
    // ═══════════════════════════════════════════════════════════════
    const buildGrid = useCallback(() => {
      const scene = sceneRef.current;
      if (!scene) return;

      if (gridRef.current) {
        scene.remove(gridRef.current);
        gridRef.current.geometry.dispose();
        (gridRef.current.material as THREE.Material).dispose();
        gridRef.current = null;
      }

      if (settings.showGrid) {
        const maxDim = getModelMaxDim();
        const gridSize = Math.max(maxDim * 3, 10);
        const divisions = 20;
        const grid = new THREE.GridHelper(gridSize, divisions, 0x27272a, 0x1a1a1e);
        (grid.material as THREE.Material).transparent = true;
        (grid.material as THREE.Material).opacity = 0.5;

        // Snap grid to bottom of bounding box
        if (geometry?.boundingBox) {
          grid.position.y = geometry.boundingBox.min.y - maxDim * 0.01;
        }

        scene.add(grid);
        gridRef.current = grid;
      }
    }, [settings.showGrid, geometry, getModelMaxDim]);

    // ═══════════════════════════════════════════════════════════════
    //  BUILD AXES
    // ═══════════════════════════════════════════════════════════════
    const buildAxes = useCallback(() => {
      const scene = sceneRef.current;
      if (!scene) return;

      if (axesRef.current) {
        scene.remove(axesRef.current);
        axesRef.current.geometry.dispose();
        (axesRef.current.material as THREE.Material).dispose();
        axesRef.current = null;
      }

      if (settings.showAxes) {
        const maxDim = getModelMaxDim();
        const axes = new THREE.AxesHelper(Math.max(maxDim, 10));
        scene.add(axes);
        axesRef.current = axes;
      }
    }, [settings.showAxes, getModelMaxDim]);

    // ═══════════════════════════════════════════════════════════════
    //  GL CONTEXT CREATION
    // ═══════════════════════════════════════════════════════════════
    const onContextCreate = useCallback(
      async (gl: ExpoWebGLRenderingContext) => {
        const renderer = new Renderer({ gl });
        renderer.setPixelRatio(PixelRatio.get());
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFShadowMap;
        rendererRef.current = renderer;

        const scene = new THREE.Scene();
        scene.background = new THREE.Color(settings.backgroundColor);
        sceneRef.current = scene;

        // Create camera with dynamic aspect ratio based on GL buffer
        const aspect = gl.drawingBufferWidth / gl.drawingBufferHeight;
        const camera = new THREE.PerspectiveCamera(DEFAULT_FOV, aspect, 0.1, 1000);
        cameraRef.current = camera;
        orbitState.current.theta = DEFAULT_THETA;
        orbitState.current.phi = DEFAULT_PHI;
        orbitState.current.target.set(0, 0, 0);
        orbitState.current.radius = 50;
        updateCameraPosition();

        // Lights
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

        // Render loop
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

    // ═══════════════════════════════════════════════════════════════
    //  REACTIVE EFFECTS
    // ═══════════════════════════════════════════════════════════════

    // Rebuild model when geometry or visual settings change
    useEffect(() => { buildModel(); }, [geometry, settings.wireframe, settings.showEdges, settings.modelColor, buildModel]);

    // Rebuild grid/axes when toggled
    useEffect(() => { buildGrid(); }, [settings.showGrid, buildGrid]);
    useEffect(() => { buildAxes(); }, [settings.showAxes, buildAxes]);
    useEffect(() => { buildDebugHelpers(); }, [settings.showDebug, buildDebugHelpers]);

    // Background colour
    useEffect(() => {
      if (sceneRef.current) {
        sceneRef.current.background = new THREE.Color(settings.backgroundColor);
      }
    }, [settings.backgroundColor]);

    // Light intensity
    useEffect(() => {
      const scene = sceneRef.current;
      if (!scene) return;
      const lights: THREE.Light[] = [];
      scene.traverse((child) => { if ((child as THREE.Light).isLight) lights.push(child as THREE.Light); });
      if (lights.length >= 2) {
        (lights[0] as THREE.AmbientLight).intensity = settings.intensity / 2;
        if (lights[1] instanceof THREE.SpotLight) lights[1].intensity = settings.intensity;
      }
    }, [settings.intensity]);

    // Camera type switch (perspective ↔ orthographic)
    useEffect(() => {
      if (!cameraRef.current) return;
      const isOrtho = settings.orthographic;
      const current = cameraRef.current;
      const { width: w, height: h } = dimsRef.current;
      const safeAspect = Math.max(w / Math.max(h, 1), 0.01);

      if (isOrtho && current instanceof THREE.PerspectiveCamera) {
        const orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 1000);
        orthoCam.position.copy(current.position);
        orthoCam.lookAt(orbitState.current.target);
        cameraRef.current = orthoCam;
        (current as any).dispose?.();
      } else if (!isOrtho && current instanceof THREE.OrthographicCamera) {
        const perspCam = new THREE.PerspectiveCamera(DEFAULT_FOV, safeAspect, 0.1, 1000);
        perspCam.position.copy(current.position);
        perspCam.lookAt(orbitState.current.target);
        cameraRef.current = perspCam;
        (current as any).dispose?.();
      }

      updateCameraPosition();
    }, [settings.orthographic, updateCameraPosition]);

    // ═══════════════════════════════════════════════════════════════
    //  LAYOUT HANDLER
    // ═══════════════════════════════════════════════════════════════
    const onLayout = useCallback((e: LayoutChangeEvent) => {
      const { width: w, height: h } = e.nativeEvent.layout;
      dimsRef.current = { width: w, height: h };
      setWidth(w);
      setHeight(h);

      if (rendererRef.current) {
        rendererRef.current.setSize(w, h);
      }

      if (w > 0 && h > 0) {
        // Always re-fit when a model is loaded so that any layout change
        // (initial mount, orientation change, etc.) keeps the model centered.
        if (modelRef.current && geometry) {
          fitCameraToModel();
          needsFitRef.current = false;
        } else if (cameraRef.current instanceof THREE.PerspectiveCamera) {
          // No model yet — just keep the aspect ratio correct.
          cameraRef.current.aspect = w / Math.max(h, 1);
          cameraRef.current.updateProjectionMatrix();
        }
      }
    }, [fitCameraToModel, geometry]);

    // ═══════════════════════════════════════════════════════════════
    //  RENDER
    // ═══════════════════════════════════════════════════════════════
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
            <Text style={styles.debugText}>FRUSTUM: fov={debugInfo.cameraStats.fov}, aspect={debugInfo.cameraStats.aspect}</Text>
            <Text style={styles.debugText}>CLIP: near={debugInfo.cameraStats.near}, far={debugInfo.cameraStats.far}</Text>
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
