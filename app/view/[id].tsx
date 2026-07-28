import React, { useState, useCallback, useEffect, useRef } from "react";
import {
  View,
  Text,
  Pressable,
  ActivityIndicator,
  StyleSheet,
} from "react-native";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as Sharing from "expo-sharing";
import { STLViewer, STLViewerHandle } from "../../components/STLViewer";
import { ModelStatsPanel } from "../../components/ModelStatsPanel";
import { IconButton } from "../../components/IconButton";
import { TransformPanel, TransformState } from "../../components/TransformPanel";
import { getGeometry, getStats } from "../../storage/modelStore";
import { getPending, deletePending } from "../../storage/pendingStore";
import { useSettingsStore, useIsHydrated } from "../../storage/settingsStore";
import { useSTL } from "../../hooks/useSTL";
import viewerStyles from "../../styles/viewerStyles";

export default function ViewerPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { loadSTL, loading, error, clearModel } = useSTL();
  const isHydrated = useIsHydrated();

  const [notFound, setNotFound] = useState(false);
  const viewerRef = useRef<STLViewerHandle>(null);
  const handledRef = useRef(false);

  const { settings, updateSetting } = useSettingsStore();
  const [showStats, setShowStats] = useState(false);
  const [showTransform, setShowTransform] = useState(false);
  const [modelTransform, setModelTransform] = useState<TransformState>({
    pos: { x: 0, y: 0, z: 0 },
    rot: { x: 0, y: 0, z: 0 },
  });

  useEffect(() => {
    if (!id || handledRef.current) return;
    handledRef.current = true;

    const pending = getPending(id);
    if (!pending) {
      setNotFound(true);
      return;
    }

    deletePending(id);
    loadSTL(pending.uri, pending.name, pending.size);
  }, [id, loadSTL]);

  const geometry = getGeometry();
  const stats = getStats();
  const hasData = geometry && stats;
  const isReady = !loading && !error && !notFound && hasData && isHydrated;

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

  const handleUpdateTransform = useCallback(
    (type: "pos" | "rot", axis: "x" | "y" | "z", value: number) => {
      setModelTransform((prev) => {
        const next = { ...prev, [type]: { ...prev[type], [axis]: value } };
        if (type === "pos") {
          viewerRef.current?.setModelPosition(next.pos.x, next.pos.y, next.pos.z);
        } else {
          viewerRef.current?.setModelRotation(next.rot.x, next.rot.y, next.rot.z);
        }
        return next;
      });
    },
    []
  );

  const handleResetTransform = useCallback(() => {
    setModelTransform({ pos: { x: 0, y: 0, z: 0 }, rot: { x: 0, y: 0, z: 0 } });
    viewerRef.current?.resetModelTransform();
  }, []);

  if (!isHydrated && !loading) {
    return (
      <View style={viewerStyles.container}>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={viewerStyles.emptyContainer}>
          <Ionicons name="settings-outline" size={64} color="#3f3f46" />
          <Text style={viewerStyles.emptyTitle}>Loading Settings...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={viewerStyles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* Loading state */}
      {loading && (
        <View style={overlayStyles.overlay}>
          <ActivityIndicator size="large" color="#22c55e" />
          <Text style={overlayStyles.overlayText}>Parsing STL Data...</Text>
          <Text style={overlayStyles.overlaySubtext}>
            Optimizing mesh for performance
          </Text>
        </View>
      )}

      {/* Error state */}
      {error && (
        <View style={overlayStyles.overlay}>
          <Ionicons name="alert-circle-outline" size={48} color="#ef4444" />
          <Text style={overlayStyles.errorTitle}>Error Loading Model</Text>
          <Text style={overlayStyles.errorText}>{error}</Text>
          <Pressable
            style={overlayStyles.dismissButton}
            onPress={() => { clearModel(); router.replace("/"); }}
          >
            <Text style={overlayStyles.dismissText}>Go Back</Text>
          </Pressable>
        </View>
      )}

      {/* Not found state (invalid or expired ID) */}
      {notFound && (
        <View style={overlayStyles.overlay}>
          <Ionicons name="cube-outline" size={64} color="#3f3f46" />
          <Text style={overlayStyles.errorTitle}>No Model Loaded</Text>
          <Text style={overlayStyles.errorText}>
            This model data is no longer available. Go back and select an STL file.
          </Text>
          <Pressable
            style={overlayStyles.dismissButton}
            onPress={() => router.replace("/")}
          >
            <Text style={overlayStyles.dismissText}>Go Back</Text>
          </Pressable>
        </View>
      )}

      {/* Viewer */}
      {isReady && (
        <>
          <STLViewer ref={viewerRef} geometry={geometry} settings={settings} />

          <View style={viewerStyles.toolbar}>
            <View style={viewerStyles.toolbarLeft}>
              <IconButton icon="arrow-back" onPress={handleGoBack} />
              {stats && (
                <View style={viewerStyles.modelInfo}>
                  <Text style={viewerStyles.modelName} numberOfLines={1}>
                    {stats.name}
                  </Text>
                  <Text style={viewerStyles.modelTriangles}>
                    {stats.triangles.toLocaleString()} Triangles
                  </Text>
                </View>
              )}
            </View>
            <View style={viewerStyles.toolbarRight}>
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

          {showTransform && (
            <TransformPanel
              transform={modelTransform}
              onUpdate={handleUpdateTransform}
              onReset={handleResetTransform}
              onClose={() => setShowTransform(false)}
            />
          )}

          <View style={viewerStyles.bottomToolbar}>
            <IconButton
              icon="home-outline"
              onPress={handleHomeView}
              size={18}
              style={viewerStyles.bottomButton}
            />
            <IconButton
              icon="move"
              onPress={() => setShowTransform(!showTransform)}
              active={showTransform}
              size={18}
              style={viewerStyles.bottomButton}
            />
            <IconButton
              icon="resize"
              onPress={handleFitToScreen}
              size={18}
              style={viewerStyles.bottomButton}
            />
            <IconButton
              icon="scan-outline"
              onPress={handleCenterModel}
              size={18}
              style={viewerStyles.bottomButton}
            />
            <IconButton
              icon="locate-outline"
              onPress={handleResetCamera}
              size={18}
              style={viewerStyles.bottomButton}
            />
            <IconButton
              icon={settings.wireframe ? "layers" : "layers-outline"}
              onPress={() => updateSetting("wireframe", !settings.wireframe)}
              active={settings.wireframe}
              size={18}
              style={viewerStyles.bottomButton}
            />
            <IconButton
              icon={settings.showAxes ? "compass" : "compass-outline"}
              onPress={() => updateSetting("showAxes", !settings.showAxes)}
              active={settings.showAxes}
              size={18}
              style={viewerStyles.bottomButton}
            />
            <IconButton
              icon={settings.showGrid ? "grid" : "grid-outline"}
              onPress={() => updateSetting("showGrid", !settings.showGrid)}
              active={settings.showGrid}
              size={18}
              style={viewerStyles.bottomButton}
            />
            <IconButton
              icon={settings.orthographic ? "cube" : "cube-outline"}
              onPress={() => updateSetting("orthographic", !settings.orthographic)}
              active={settings.orthographic}
              size={18}
              style={viewerStyles.bottomButton}
            />
          </View>
        </>
      )}
    </View>
  );
}

const overlayStyles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#0a0a0a",
    justifyContent: "center",
    alignItems: "center",
    padding: 32,
    zIndex: 9999,
  },
  overlayText: {
    color: "#e4e4e7",
    fontSize: 16,
    marginTop: 16,
    textAlign: "center",
  },
  overlaySubtext: {
    color: "#71717a",
    fontSize: 13,
    marginTop: 8,
    textAlign: "center",
  },
  errorTitle: {
    color: "#e4e4e7",
    fontSize: 18,
    fontWeight: "700",
    marginTop: 16,
    marginBottom: 8,
  },
  errorText: {
    color: "#a1a1aa",
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 24,
  },
  dismissButton: {
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderWidth: 1,
    borderColor: "#22c55e",
    borderRadius: 8,
  },
  dismissText: {
    color: "#22c55e",
    fontSize: 15,
    fontWeight: "600",
  },
});
