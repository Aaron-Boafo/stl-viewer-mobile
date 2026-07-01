import React, { useCallback, useEffect, useState, useRef, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Animated,
  Easing,
  Image,
} from "react-native";
import { router, Stack } from "expo-router";
import * as DocumentPicker from "expo-document-picker";
import { Ionicons } from "@expo/vector-icons";
import { useSTL } from "../src/hooks/useSTL";
import { FloatingActionButton } from "../src/components/FloatingActionButton";
import { ModelStats, ViewerSettings } from "../src/types";
import { formatBytes } from "../src/utils/stlUtils";
import {
  getRecentFiles,
  clearRecentFiles,
  getFavorites,
} from "../src/storage/asyncStorage";
import { STLViewer, STLViewerHandle } from "../src/components/STLViewer";
import * as THREE from "three";

const GestureAnimation: React.FC<{ type: "rotate" | "zoom" | "pan" | "double-tap" }> = ({ type }) => {
  const rotateX = useRef(new Animated.Value(-15)).current;
  const rotateOpacity = useRef(new Animated.Value(0)).current;

  const zoomDist = useRef(new Animated.Value(5)).current;
  const zoomOpacity = useRef(new Animated.Value(0)).current;

  const panY = useRef(new Animated.Value(15)).current;
  const panOpacity = useRef(new Animated.Value(0)).current;

  const tapScale = useRef(new Animated.Value(0.5)).current;
  const tapOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let anim: Animated.CompositeAnimation | null = null;

    if (type === "rotate") {
      anim = Animated.loop(
        Animated.sequence([
          Animated.parallel([
            Animated.timing(rotateX, {
              toValue: 15,
              duration: 1500,
              easing: Easing.ease,
              useNativeDriver: true,
            }),
            Animated.sequence([
              Animated.timing(rotateOpacity, { toValue: 0.8, duration: 200, useNativeDriver: true }),
              Animated.delay(1100),
              Animated.timing(rotateOpacity, { toValue: 0, duration: 200, useNativeDriver: true }),
            ]),
          ]),
          Animated.delay(300),
        ])
      );
      anim.start();
    } else if (type === "zoom") {
      anim = Animated.loop(
        Animated.sequence([
          Animated.parallel([
            Animated.timing(zoomDist, {
              toValue: 20,
              duration: 1500,
              easing: Easing.ease,
              useNativeDriver: true,
            }),
            Animated.sequence([
              Animated.timing(zoomOpacity, { toValue: 0.8, duration: 200, useNativeDriver: true }),
              Animated.delay(1100),
              Animated.timing(zoomOpacity, { toValue: 0, duration: 200, useNativeDriver: true }),
            ]),
          ]),
          Animated.delay(300),
        ])
      );
      anim.start();
    } else if (type === "pan") {
      anim = Animated.loop(
        Animated.sequence([
          Animated.parallel([
            Animated.timing(panY, {
              toValue: -15,
              duration: 1500,
              easing: Easing.ease,
              useNativeDriver: true,
            }),
            Animated.sequence([
              Animated.timing(panOpacity, { toValue: 0.8, duration: 200, useNativeDriver: true }),
              Animated.delay(1100),
              Animated.timing(panOpacity, { toValue: 0, duration: 200, useNativeDriver: true }),
            ]),
          ]),
          Animated.delay(300),
        ])
      );
      anim.start();
    } else if (type === "double-tap") {
      const singleTap = (delay: number) =>
        Animated.sequence([
          Animated.delay(delay),
          Animated.parallel([
            Animated.sequence([
              Animated.timing(tapScale, { toValue: 1.2, duration: 150, useNativeDriver: true }),
              Animated.timing(tapScale, { toValue: 0.8, duration: 100, useNativeDriver: true }),
            ]),
            Animated.sequence([
              Animated.timing(tapOpacity, { toValue: 0.8, duration: 80, useNativeDriver: true }),
              Animated.timing(tapOpacity, { toValue: 0, duration: 170, useNativeDriver: true }),
            ]),
          ]),
        ]);

      anim = Animated.loop(
        Animated.sequence([
          singleTap(0),
          singleTap(80),
          Animated.delay(1000),
        ])
      );
      anim.start();
    }

    return () => {
      anim?.stop();
    };
  }, [type]);

  const renderContent = () => {
    switch (type) {
      case "rotate":
        return (
          <Animated.View
            style={[
              styles.touchDot,
              {
                transform: [{ translateX: rotateX }],
                opacity: rotateOpacity,
              },
            ]}
          />
        );
      case "zoom":
        return (
          <>
            <Animated.View
              style={[
                styles.touchDot,
                {
                  transform: [
                    {
                      translateX: zoomDist.interpolate({
                        inputRange: [5, 20],
                        outputRange: [-5, -20],
                      }),
                    },
                  ],
                  opacity: zoomOpacity,
                },
              ]}
            />
            <Animated.View
              style={[
                styles.touchDot,
                {
                  transform: [
                    {
                      translateX: zoomDist.interpolate({
                        inputRange: [5, 20],
                        outputRange: [5, 20],
                      }),
                    },
                  ],
                  opacity: zoomOpacity,
                },
              ]}
            />
          </>
        );
      case "pan":
        return (
          <>
            <Animated.View
              style={[
                styles.touchDot,
                {
                  transform: [
                    { translateY: panY },
                    { translateX: -8 },
                  ],
                  opacity: panOpacity,
                },
              ]}
            />
            <Animated.View
              style={[
                styles.touchDot,
                {
                  transform: [
                    { translateY: panY },
                    { translateX: 8 },
                  ],
                  opacity: panOpacity,
                },
              ]}
            />
          </>
        );
      case "double-tap":
        return (
          <Animated.View
            style={[
              styles.touchDot,
              {
                transform: [{ scale: tapScale }],
                opacity: tapOpacity,
              },
            ]}
          />
        );
    }
  };

  return <View style={styles.animCanvas}>{renderContent()}</View>;
};

export default function HomeScreen() {
  const { loadSTL, loading, error, clearModel } = useSTL();
  const [recentFiles, setRecentFiles] = useState<ModelStats[]>([]);
  const [favorites, setFavorites] = useState<ModelStats[]>([]);
  
  const scrollRef = useRef<ScrollView>(null);
  const sandboxRef = useRef<STLViewerHandle>(null);
  const [showSandboxGrid, setShowSandboxGrid] = useState(true);

  // Generate a practice geometry for the sandbox
  const practiceGeometry = useMemo(() => {
    return new THREE.TorusKnotGeometry(8, 2.5, 100, 16);
  }, []);

  const sandboxSettings: ViewerSettings = useMemo(() => ({
    wireframe: false,
    showEdges: true,
    showGrid: showSandboxGrid,
    showAxes: true,
    orthographic: false,
    backgroundColor: "#0d0d0d",
    modelColor: "#22c55e", // emerald-500
    intensity: 1.2,
    showDebug: false,
  }), [showSandboxGrid]);

  useEffect(() => {
    loadRecentAndFavorites();
  }, []);

  const loadRecentAndFavorites = async () => {
    const [recent, favs] = await Promise.all([
      getRecentFiles(),
      getFavorites(),
    ]);
    setRecentFiles(recent);
    setFavorites(favs);
  };

  const handlePickFile = useCallback(async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: "application/vnd.ms-pki.stl",
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets?.[0]) {
        const asset = result.assets[0];
        await loadSTL(asset.uri, asset.name, asset.size ?? 0);
        router.push("/viewer");
      }
    } catch (err) {
      console.error("File picker error:", err);
    }
  }, [loadSTL]);

  const handleRecentFile = useCallback(
    async (file: ModelStats) => {
      await loadSTL(file.uri, file.name, file.size);
      router.push("/viewer");
    },
    [loadSTL]
  );

  const handleScrollToHelp = useCallback(() => {
    scrollRef.current?.scrollToEnd({ animated: true });
  }, []);

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <View style={styles.logoContainer}>
            <Image
              source={require("../assets/icon.png")}
              style={styles.logoImage}
              resizeMode="contain"
            />
          </View>
          <Text style={styles.title}>STL Pro</Text>
        </View>
        <View style={styles.headerButtons}>
          <View onTouchEnd={handleScrollToHelp} style={styles.headerButton}>
            <Ionicons name="help-circle-outline" size={22} color="#e4e4e7" />
          </View>
          <View onTouchEnd={() => router.push("/settings")} style={styles.headerButton}>
            <Ionicons name="settings-outline" size={22} color="#e4e4e7" />
          </View>
        </View>
      </View>

      <ScrollView ref={scrollRef} style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Favorites */}
        {favorites.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              <Ionicons name="star" size={14} color="#eab308" /> Favorites
            </Text>
            {favorites.map((file, i) => (
              <View
                key={`fav-${i}`}
                style={styles.fileItem}
                onTouchEnd={() => handleRecentFile(file)}
              >
                <View style={styles.fileIconContainer}>
                  <Ionicons name="cube-outline" size={20} color="#22c55e" />
                </View>
                <View style={styles.fileInfo}>
                  <Text style={styles.fileName} numberOfLines={1}>
                    {file.name}
                  </Text>
                  <Text style={styles.fileMeta}>
                    {formatBytes(file.size)} &middot;{" "}
                    {file.triangles.toLocaleString()} triangles
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Recent Files */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              <Ionicons name="time-outline" size={14} color="#71717a" /> Recent Files
            </Text>
            {recentFiles.length > 0 && (
              <View
                onTouchEnd={async () => {
                  await clearRecentFiles();
                  setRecentFiles([]);
                }}
                style={styles.clearButton}
              >
                <Text style={styles.clearButtonText}>Clear</Text>
              </View>
            )}
          </View>
          {recentFiles.length > 0 ? (
            recentFiles.map((file, i) => (
              <View
                key={i}
                style={styles.fileItem}
                onTouchEnd={() => handleRecentFile(file)}
              >
                <View style={styles.fileIconContainer}>
                  <Ionicons name="cube-outline" size={20} color="#71717a" />
                </View>
                <View style={styles.fileInfo}>
                  <Text style={styles.fileName} numberOfLines={1}>
                    {file.name}
                  </Text>
                  <Text style={styles.fileMeta}>
                    {formatBytes(file.size)} &middot;{" "}
                    {file.triangles.toLocaleString()} triangles
                  </Text>
                </View>
              </View>
            ))
          ) : (
            <View style={styles.emptyState}>
              <Ionicons name="folder-open-outline" size={40} color="#3f3f46" />
              <Text style={styles.emptyText}>No recent files</Text>
              <Text style={styles.emptySubtext}>
                Open an STL file to get started
              </Text>
            </View>
          )}
        </View>

        {/* Navigation Guide (Tutorial) */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            <Ionicons name="compass-outline" size={14} color="#71717a" /> Navigation Guide
          </Text>
          
          <View style={styles.tutorialContainer}>
            {/* Gesture 1: Rotate */}
            <View style={styles.gestureCard}>
              <GestureAnimation type="rotate" />
              <View style={styles.gestureDetails}>
                <Text style={styles.gestureTitle}>Rotate Model</Text>
                <Text style={styles.gestureDesc}>
                  Drag with <Text style={styles.boldText}>one finger</Text> to rotate around the model.
                </Text>
              </View>
            </View>

            {/* Gesture 2: Zoom */}
            <View style={styles.gestureCard}>
              <GestureAnimation type="zoom" />
              <View style={styles.gestureDetails}>
                <Text style={styles.gestureTitle}>Zoom In / Out</Text>
                <Text style={styles.gestureDesc}>
                  Pinch with <Text style={styles.boldText}>two fingers</Text> together or apart to zoom.
                </Text>
              </View>
            </View>

            {/* Gesture 3: Pan */}
            <View style={styles.gestureCard}>
              <GestureAnimation type="pan" />
              <View style={styles.gestureDetails}>
                <Text style={styles.gestureTitle}>Pan Camera</Text>
                <Text style={styles.gestureDesc}>
                  Drag with <Text style={styles.boldText}>two fingers</Text> to shift the camera focus center.
                </Text>
              </View>
            </View>

            {/* Gesture 4: Reset */}
            <View style={styles.gestureCard}>
              <GestureAnimation type="double-tap" />
              <View style={styles.gestureDetails}>
                <Text style={styles.gestureTitle}>Reset / Frame View</Text>
                <Text style={styles.gestureDesc}>
                  <Text style={styles.boldText}>Double tap</Text> anywhere to center and fit the model to screen.
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Interactive Practice Sandbox */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            <Ionicons name="play-circle-outline" size={14} color="#71717a" /> Practice Sandbox
          </Text>
          <View style={styles.sandboxContainer}>
            <STLViewer
              ref={sandboxRef}
              geometry={practiceGeometry}
              settings={sandboxSettings}
            />

            <View style={styles.sandboxControls}>
              <View
                onTouchEnd={() => sandboxRef.current?.resetCamera()}
                style={styles.sandboxButton}
              >
                <Ionicons name="refresh-outline" size={14} color="#e4e4e7" />
                <Text style={styles.sandboxButtonText}>Reset</Text>
              </View>
              <View
                onTouchEnd={() => setShowSandboxGrid(!showSandboxGrid)}
                style={[styles.sandboxButton, showSandboxGrid && styles.sandboxButtonActive]}
              >
                <Ionicons name="grid-outline" size={14} color={showSandboxGrid ? "#000" : "#e4e4e7"} />
                <Text style={[styles.sandboxButtonText, showSandboxGrid && styles.sandboxButtonTextActive]}>Grid</Text>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Loading Overlay */}
      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#22c55e" />
          <Text style={styles.loadingText}>Parsing STL Data...</Text>
          <Text style={styles.loadingSubtext}>
            Optimizing mesh for performance
          </Text>
        </View>
      )}

      {/* Error Toast */}
      {error && (
        <View style={styles.errorToast}>
          <View style={styles.errorContent}>
            <View style={styles.errorIconContainer}>
              <Ionicons name="trash-outline" size={20} color="#fca5a5" />
            </View>
            <View style={styles.errorTextContainer}>
              <Text style={styles.errorTitle}>Error Loading File</Text>
              <Text style={styles.errorMessage}>{error}</Text>
            </View>
            <View onTouchEnd={clearModel}>
              <Text style={styles.dismissText}>Dismiss</Text>
            </View>
          </View>
        </View>
      )}

      <FloatingActionButton onPress={handlePickFile} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0a0a0a",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#18181b",
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  logoContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  logoImage: {
    width: "100%",
    height: "100%",
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: "#e4e4e7",
  },
  headerButtons: {
    flexDirection: "row",
    gap: 8,
  },
  headerButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "rgba(39, 39, 42, 0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  section: {
    marginTop: 24,
    marginBottom: 8,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: "#71717a",
    letterSpacing: 1,
    textTransform: "uppercase",
    marginBottom: 12,
  },
  clearButton: {
    padding: 4,
  },
  clearButtonText: {
    fontSize: 12,
    color: "#ef4444",
    fontWeight: "500",
  },
  fileItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
    backgroundColor: "rgba(39, 39, 42, 0.3)",
  },
  fileIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: "rgba(39, 39, 42, 0.8)",
    alignItems: "center",
    justifyContent: "center",
  },
  fileInfo: {
    flex: 1,
  },
  fileName: {
    fontSize: 14,
    fontWeight: "600",
    color: "#e4e4e7",
  },
  fileMeta: {
    fontSize: 12,
    color: "#71717a",
    marginTop: 2,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 24,
    gap: 8,
  },
  emptyText: {
    fontSize: 14,
    color: "#52525b",
    fontStyle: "italic",
  },
  emptySubtext: {
    fontSize: 12,
    color: "#3f3f46",
  },
  tutorialContainer: {
    gap: 8,
  },
  gestureCard: {
    flexDirection: "row",
    backgroundColor: "rgba(39, 39, 42, 0.2)",
    borderWidth: 1,
    borderColor: "#18181b",
    borderRadius: 14,
    padding: 10,
    gap: 12,
    alignItems: "center",
  },
  gestureDetails: {
    flex: 1,
    gap: 2,
  },
  gestureTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#e4e4e7",
  },
  gestureDesc: {
    fontSize: 12,
    lineHeight: 16,
    color: "#71717a",
  },
  boldText: {
    color: "#22c55e",
    fontWeight: "600",
  },
  sandboxContainer: {
    height: 240,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#18181b",
    overflow: "hidden",
    backgroundColor: "#0d0d0d",
  },
  sandboxControls: {
    position: "absolute",
    bottom: 8,
    right: 8,
    flexDirection: "row",
    gap: 6,
    zIndex: 20,
  },
  sandboxButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(24, 24, 27, 0.85)",
    borderWidth: 1,
    borderColor: "#27272a",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  sandboxButtonActive: {
    backgroundColor: "#22c55e",
    borderColor: "#22c55e",
  },
  sandboxButtonText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#e4e4e7",
  },
  sandboxButtonTextActive: {
    color: "#000",
  },
  animCanvas: {
    width: 48,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#27272a",
    backgroundColor: "#18181b",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  touchDot: {
    position: "absolute",
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#22c55e",
    borderWidth: 1,
    borderColor: "#a7f3d0",
  },
  loadingOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.6)",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 100,
  },
  loadingText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#e4e4e7",
    marginTop: 16,
  },
  loadingSubtext: {
    fontSize: 13,
    color: "#71717a",
    marginTop: 8,
  },
  errorToast: {
    position: "absolute",
    bottom: 40,
    left: 16,
    right: 16,
    backgroundColor: "rgba(127, 29, 29, 0.95)",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#991b1b",
    padding: 16,
    zIndex: 100,
  },
  errorContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  errorIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(153, 27, 27, 0.8)",
    alignItems: "center",
    justifyContent: "center",
  },
  errorTextContainer: {
    flex: 1,
  },
  errorTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#fca5a5",
  },
  errorMessage: {
    fontSize: 11,
    color: "#fecaca",
    marginTop: 2,
  },
  dismissText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#fca5a5",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
});
