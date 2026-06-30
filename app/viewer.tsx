import React, { useState, useCallback, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
} from "react-native";
import { router, Stack } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as Sharing from "expo-sharing";
import { STLViewer, STLViewerHandle } from "../src/components/STLViewer";
import { ModelStatsPanel } from "../src/components/ModelStatsPanel";
import { IconButton } from "../src/components/IconButton";
import { getGeometry, getStats } from "../src/storage/modelStore";
import {
  getSettings,
  saveSettings,
} from "../src/storage/asyncStorage";
import { ViewerSettings } from "../src/types";

const DEFAULT_SETTINGS: ViewerSettings = {
  wireframe: false,
  showEdges: true,
  showGrid: true,
  showAxes: true,
  orthographic: false,
  backgroundColor: "#0a0a0a",
  modelColor: "#86efac",
  intensity: 1,
  showDebug: false,
};

export default function ViewerScreen() {
  const geometry = getGeometry();
  const stats = getStats();
  const viewerRef = useRef<STLViewerHandle>(null);

  const [settings, setSettings] = useState<ViewerSettings>(DEFAULT_SETTINGS);
  const [showStats, setShowStats] = useState(false);

  useEffect(() => {
    getSettings().then((saved) => {
      if (saved) setSettings(saved);
    });
  }, []);

  const updateSetting = useCallback(
    <K extends keyof ViewerSettings>(key: K, value: ViewerSettings[K]) => {
      const next = { ...settings, [key]: value };
      setSettings(next);
      saveSettings(next);
    },
    [settings]
  );

  const handleScreenshot = useCallback(async () => {
    const uri = await viewerRef.current?.takeScreenshot();
    if (uri && (await Sharing.isAvailableAsync())) {
      await Sharing.shareAsync(uri, {
        mimeType: "image/png",
        dialogTitle: "Share 3D Model Preview",
      });
    }
  }, []);

  const handleFitToScreen = useCallback(() => {
    viewerRef.current?.fitCameraToModel();
  }, []);

  const handleResetCamera = useCallback(() => {
    viewerRef.current?.resetCamera();
  }, []);

  const handleCenterModel = useCallback(() => {
    viewerRef.current?.centerModel();
  }, []);

  const handleHomeView = useCallback(() => {
    viewerRef.current?.resetCamera();
  }, []);

  const handleGoBack = useCallback(() => {
    router.back();
  }, []);

  if (!geometry || !stats) {
    return (
      <View style={styles.container}>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={styles.emptyContainer}>
          <Ionicons name="cube-outline" size={64} color="#3f3f46" />
          <Text style={styles.emptyTitle}>No Model Loaded</Text>
          <Text style={styles.emptySubtext}>
            Go back and select an STL file
          </Text>
          <View style={styles.backButton} onTouchEnd={handleGoBack}>
            <Text style={styles.backButtonText}>Go Back</Text>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      <STLViewer ref={viewerRef} geometry={geometry} settings={settings} />

      <View style={styles.toolbar}>
        <View style={styles.toolbarLeft}>
          <IconButton icon="arrow-back" onPress={handleGoBack} />
          {stats && (
            <View style={styles.modelInfo}>
              <Text style={styles.modelName} numberOfLines={1}>
                {stats.name}
              </Text>
              <Text style={styles.modelTriangles}>
                {stats.triangles.toLocaleString()} Triangles
              </Text>
            </View>
          )}
        </View>
        <View style={styles.toolbarRight}>
          <IconButton
            icon="information-circle-outline"
            onPress={() => setShowStats(!showStats)}
            active={showStats}
          />
          <IconButton icon="camera-outline" onPress={handleScreenshot} />
        </View>
      </View>

      {showStats && stats && (
        <ModelStatsPanel
          stats={stats}
          onClose={() => setShowStats(false)}
        />
      )}

      <View style={styles.bottomToolbar}>
        <IconButton
          icon="home-outline"
          onPress={handleHomeView}
          size={18}
          style={styles.bottomButton}
        />
        <IconButton
          icon="resize"
          onPress={handleFitToScreen}
          size={18}
          style={styles.bottomButton}
        />
        <IconButton
          icon="scan-outline"
          onPress={handleCenterModel}
          size={18}
          style={styles.bottomButton}
        />
        <IconButton
          icon="locate-outline"
          onPress={handleResetCamera}
          size={18}
          style={styles.bottomButton}
        />
        <IconButton
          icon={settings.wireframe ? "layers" : "layers-outline"}
          onPress={() => updateSetting("wireframe", !settings.wireframe)}
          active={settings.wireframe}
          size={18}
          style={styles.bottomButton}
        />
        <IconButton
          icon={settings.showAxes ? "compass" : "compass-outline"}
          onPress={() => updateSetting("showAxes", !settings.showAxes)}
          active={settings.showAxes}
          size={18}
          style={styles.bottomButton}
        />
        <IconButton
          icon={settings.showGrid ? "grid" : "grid-outline"}
          onPress={() => updateSetting("showGrid", !settings.showGrid)}
          active={settings.showGrid}
          size={18}
          style={styles.bottomButton}
        />
        <IconButton
          icon={settings.orthographic ? "cube" : "cube-outline"}
          onPress={() => updateSetting("orthographic", !settings.orthographic)}
          active={settings.orthographic}
          size={18}
          style={styles.bottomButton}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0a0a0a",
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
    gap: 12,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#e4e4e7",
  },
  emptySubtext: {
    fontSize: 14,
    color: "#71717a",
    textAlign: "center",
  },
  backButton: {
    marginTop: 16,
    backgroundColor: "#27272a",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  backButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#e4e4e7",
  },
  toolbar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 40,
    paddingHorizontal: 12,
    paddingTop: 54,
    paddingBottom: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  toolbarLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
  },
  modelInfo: {
    marginLeft: 4,
  },
  modelName: {
    fontSize: 14,
    fontWeight: "700",
    color: "#e4e4e7",
    maxWidth: 160,
  },
  modelTriangles: {
    fontSize: 10,
    color: "#71717a",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  toolbarRight: {
    flexDirection: "row",
    gap: 8,
  },
  bottomToolbar: {
    position: "absolute",
    bottom: 24,
    left: 12,
    right: 12,
    zIndex: 40,
    flexDirection: "row",
    justifyContent: "center",
    gap: 4,
  },
  bottomButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
  },
});
