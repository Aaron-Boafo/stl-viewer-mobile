import * as Linking from "expo-linking";
import { File, Paths } from "expo-file-system";
import { STLLoader } from "three/examples/jsm/loaders/STLLoader.js";
import { getGeometry, setGeometry, setStats, clearStore } from "../storage/modelStore";
import { saveRecentFile, saveLastModel } from "../storage/asyncStorage";
import { computeStats } from "./stlUtils";
import { router } from "expo-router";

export type FileAssociationStatus = "idle" | "loading" | "error" | "success";

type StatusCallback = (
  status: FileAssociationStatus,
  message?: string
) => void;

let isProcessing = false;
let lastProcessedUri = "";
let onStatusChange: StatusCallback | null = null;

function extractFileName(uri: string): string {
  try {
    const decoded = decodeURIComponent(uri);
    const parts = decoded.split("/");
    const name = parts[parts.length - 1];
    if (name && name.includes(".")) return name;
  } catch {}
  const rawParts = uri.split("/");
  const raw = rawParts[rawParts.length - 1];
  if (raw) return raw.split("?")[0] || "model.stl";
  return "model.stl";
}

function ensureStlExtension(name: string): string {
  return name.toLowerCase().endsWith(".stl") ? name : name + ".stl";
}

export const FileAssociationService = {
  setStatusCallback(cb: StatusCallback | null) {
    onStatusChange = cb;
  },

  processFileUri: async (uri: string): Promise<boolean> => {
    if (!uri || isProcessing) return false;
    if (uri === lastProcessedUri) return false;
    lastProcessedUri = uri;
    isProcessing = true;
    onStatusChange?.("loading", "Opening STL file...");

    try {
      let fileUri = uri;
      if (uri.startsWith("stl-viewer://")) {
        fileUri = uri.slice("stl-viewer://".length);
      }

      const fileName = ensureStlExtension(extractFileName(fileUri));

      let arrayBuffer: ArrayBuffer;
      let fileSize = 0;
      let localUri = fileUri;

      try {
        const sourceFile = new File(fileUri);
        if (sourceFile.exists) {
          fileSize = sourceFile.size;
        }
        arrayBuffer = await sourceFile.arrayBuffer();

        try {
          const destFile = new File(
            Paths.cache,
            `imported_${Date.now()}_${fileName}`
          );
          sourceFile.copy(destFile);
          localUri = destFile.uri;
        } catch {
          // Copy is optional — original URI may not persist but we still have the data
        }
      } catch {
        throw new Error(
          "Unable to read this file. The app may not have permission to access it."
        );
      }

      if (!arrayBuffer || arrayBuffer.byteLength === 0) {
        throw new Error("This file appears to be empty.");
      }

      const loader = new STLLoader();
      const geom = loader.parse(arrayBuffer);

      if (
        !geom.attributes.position ||
        geom.attributes.position.count === 0
      ) {
        throw new Error("This file contains no 3D geometry.");
      }

      const stats = computeStats(geom, fileName, fileSize, localUri);

      const prev = getGeometry();
      if (prev) prev.dispose();
      clearStore();
      setGeometry(geom);
      setStats(stats);

      await saveRecentFile(stats);
      await saveLastModel(stats);

      onStatusChange?.("success");
      router.replace("/viewer");
      return true;
    } catch (err: any) {
      console.error("FileAssociationService error:", err);
      onStatusChange?.(
        "error",
        err.message ||
          "Failed to open or parse the STL file. It may be corrupted or in an unsupported format."
      );
      return false;
    } finally {
      isProcessing = false;
    }
  },

  handleUrl: (url: string) => {
    if (!url) return;
    const lower = url.toLowerCase();
    if (
      url.startsWith("file://") ||
      url.startsWith("content://") ||
      lower.endsWith(".stl") ||
      lower.includes(".stl?") ||
      lower.includes("mimetype=model/stl") ||
      lower.includes("mimetype=application/sla")
    ) {
      FileAssociationService.processFileUri(url);
    }
  },

  init: () => {
    const subscription = Linking.addEventListener("url", (event) => {
      if (event.url) FileAssociationService.handleUrl(event.url);
    });

    Linking.getInitialURL().then((url) => {
      if (url) FileAssociationService.handleUrl(url);
    });

    return () => subscription.remove();
  },
};
