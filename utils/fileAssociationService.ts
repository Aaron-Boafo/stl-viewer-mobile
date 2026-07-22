import * as Linking from "expo-linking";
import { File, Paths } from "expo-file-system";
import { STLLoader } from "three/examples/jsm/loaders/STLLoader.js";
import { getGeometry, setGeometry, setStats } from "../storage/modelStore";
import { saveRecentFile, saveLastModel } from "../storage/asyncStorage";
import { computeStats } from "./stlUtils";
import { router } from "expo-router";
import { Alert } from "react-native";

let isProcessing = false;

export const FileAssociationService = {
  /**
   * Processes a raw incoming URI from the OS (file:// or content://),
   * copies it to the app cache, parses it, updates global store, and routes to viewer.
   */
  processFileUri: async (uri: string): Promise<boolean> => {
    if (isProcessing) return false;
    isProcessing = true;

    try {
      // Clean up potential prefix for paths parsed by expo-linking
      let cleanUri = uri;
      if (cleanUri.startsWith("stl-viewer://")) {
        // Remove custom scheme prefix if present
        cleanUri = cleanUri.replace(/^stl-viewer:\/\/(file|content)?/, "$1");
      }

      // Decode filename from the URI
      let fileName = "";
      try {
        const decoded = decodeURIComponent(cleanUri);
        const parts = decoded.split('/');
        fileName = parts[parts.length - 1] || "model.stl";
      } catch {
        fileName = cleanUri.split('/').pop() || "model.stl";
      }

      // Normalize extension
      if (!fileName.toLowerCase().endsWith(".stl")) {
        fileName = "model.stl";
      }

      // Construct source file reference
      const sourceFile = new File(cleanUri);
      if (!sourceFile.exists) {
        throw new Error("Shared file does not exist or is inaccessible.");
      }
      const fileSize = sourceFile.size;

      // Copy file to local cache to ensure persistent access (for recents/favorites)
      const destFile = new File(Paths.cache, `imported_${Date.now()}_${fileName}`);
      sourceFile.copy(destFile);
      const localUri = destFile.uri;

      // Read as arrayBuffer
      const arrayBuffer = await destFile.arrayBuffer();

      // Parse geometry via STLLoader
      const loader = new STLLoader();
      const geom = loader.parse(arrayBuffer);

      // Validate geometry
      if (!geom.attributes.position || geom.attributes.position.count === 0) {
        throw new Error("The file contains no 3D geometry vertices.");
      }

      // Compute model metrics/stats
      const stats = computeStats(geom, fileName, fileSize, localUri);

      // Dispose previously active geometry to prevent memory leak
      const prevGeom = getGeometry();
      if (prevGeom) {
        prevGeom.dispose();
      }

      // Write to singleton store
      setGeometry(geom);
      setStats(stats);

      // Persist to recents and last model
      await saveRecentFile(stats);
      await saveLastModel(stats);

      // Redirect immediately to viewer
      router.push("/viewer");
      return true;
    } catch (err: any) {
      console.error("FileAssociationService error:", err);
      Alert.alert(
        "Error Opening Model",
        err.message || "Failed to open or parse the STL file. It may be corrupted or in an unsupported format."
      );
      return false;
    } finally {
      isProcessing = false;
    }
  },

  /**
   * Helper to inspect URLs and determine if they should be handled as STL files
   */
  handleUrl: (url: string) => {
    if (!url) return;
    const lowerUrl = url.toLowerCase();
    
    // Check if the URL represents a file URI
    if (
      url.startsWith("file://") ||
      url.startsWith("content://") ||
      lowerUrl.endsWith(".stl") ||
      lowerUrl.includes(".stl?") ||
      lowerUrl.includes("mimeType=application/sla") ||
      lowerUrl.includes("mimeType=model/stl")
    ) {
      FileAssociationService.processFileUri(url);
    }
  },

  /**
   * Sets up URL linking listeners for both warm and cold starts.
   * Returns a cleanup function.
   */
  init: () => {
    // 1. Warm start listener (app already running in background)
    const subscription = Linking.addEventListener("url", (event) => {
      if (event.url) {
        FileAssociationService.handleUrl(event.url);
      }
    });

    // 2. Cold start (app launched by clicking a file)
    Linking.getInitialURL().then((url) => {
      if (url) {
        FileAssociationService.handleUrl(url);
      }
    });

    return () => {
      subscription.remove();
    };
  }
};
