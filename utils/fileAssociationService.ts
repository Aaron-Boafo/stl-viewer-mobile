import * as Linking from "expo-linking";
import { router } from "expo-router";
import { setPending } from "../storage/pendingStore";

function generateId(): string {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let result = "";
  for (let i = 0; i < 16; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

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

let isProcessing = false;
let lastProcessedUri = "";

export const FileAssociationService = {
  processFileUri: async (uri: string): Promise<boolean> => {
    if (!uri || isProcessing) return false;
    if (uri === lastProcessedUri) return false;
    lastProcessedUri = uri;
    isProcessing = true;

    try {
      let fileUri = uri;
      if (uri.startsWith("stl-viewer://")) {
        fileUri = uri.slice("stl-viewer://".length);
      }

      const fileName = ensureStlExtension(extractFileName(fileUri));
      const id = generateId();
      setPending(id, { uri: fileUri, name: fileName, size: 0 });
      router.replace(`/view/${id}`);
      return true;
    } catch {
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

    return () => subscription.remove();
  },
};
