import { useState, useCallback, useRef } from "react";
import * as THREE from "three";
import { STLLoader } from "three/examples/jsm/loaders/STLLoader.js";
import { File } from "expo-file-system";
import { computeStats } from "../utils/stlUtils";
import { ModelStats } from "../types";
import { saveRecentFile, saveLastModel } from "../storage/asyncStorage";
import { setGeometry, setStats } from "../storage/modelStore";

export const useSTL = () => {
  const [geometry, setGeometryState] = useState<THREE.BufferGeometry | null>(null);
  const [stats, setStatsState] = useState<ModelStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const geometryRef = useRef<THREE.BufferGeometry | null>(null);

  const disposeGeometry = useCallback(() => {
    if (geometryRef.current) {
      geometryRef.current.dispose();
      geometryRef.current = null;
    }
    setGeometry(null);
    setStats(null);
    setGeometryState(null);
    setStatsState(null);
  }, []);

  const loadSTL = useCallback(async (fileUri: string, fileName: string, fileSize: number) => {
    setLoading(true);
    setError(null);

    try {
      const file = new File(fileUri);
      const arrayBuffer = await file.arrayBuffer();

      const loader = new STLLoader();
      const geom = loader.parse(arrayBuffer);

      const newStats = computeStats(geom, fileName, fileSize, fileUri);

      disposeGeometry();
      geometryRef.current = geom;
      setGeometry(geom);
      setStats(newStats);
      setGeometryState(geom);
      setStatsState(newStats);

      await saveRecentFile(newStats);
      await saveLastModel(newStats);
    } catch (err) {
      console.error("Error parsing STL:", err);
      setError("Failed to parse STL file. It may be corrupted or in an unsupported format.");
    } finally {
      setLoading(false);
    }
  }, [disposeGeometry]);

  const clearModel = useCallback(() => {
    disposeGeometry();
    saveLastModel(null);
  }, [disposeGeometry]);

  return { geometry, stats, loading, error, loadSTL, clearModel, disposeGeometry };
};
