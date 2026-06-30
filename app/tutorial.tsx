import React, { useState, useMemo, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
} from "react-native";
import { Stack, router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { STLViewer, STLViewerHandle } from "../src/components/STLViewer";
import * as THREE from "three";
import { ViewerSettings } from "../src/types";

export default function TutorialScreen() {
  const viewerRef = useRef<STLViewerHandle>(null);
  const [showGrid, setShowGrid] = useState(true);

  // Generate a gorgeous torus knot for practice
  const practiceGeometry = useMemo(() => {
    return new THREE.TorusKnotGeometry(10, 3, 100, 16);
  }, []);

  const viewerSettings: ViewerSettings = useMemo(() => ({
    wireframe: false,
    showEdges: true,
    showGrid: showGrid,
    showAxes: true,
    orthographic: false,
    backgroundColor: "#0d0d0d",
    modelColor: "#22c55e", // emerald-500
    intensity: 1.2,
    showDebug: false,
  }), [showGrid]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <Stack.Screen options={{ headerShown: false }} />
      
      {/* Header */}
      <View style={styles.header}>
        <View onTouchEnd={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#e4e4e7" />
        </View>
        <Text style={styles.headerTitle}>Gestures Tutorial</Text>
        <View style={{ width: 44 }} /> {/* spacing placeholder */}
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Intro */}
        <View style={styles.introCard}>
          <Text style={styles.introText}>
            Learn how to inspect, measure, and navigate your 3D STL models on mobile using standard finger gestures.
          </Text>
        </View>

        {/* Gestures List */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Finger Gestures</Text>

          {/* Gesture 1: Rotate */}
          <View style={styles.gestureCard}>
            <View style={[styles.iconContainer, { backgroundColor: "rgba(34, 197, 94, 0.15)", borderColor: "#22c55e" }]}>
              <Ionicons name="repeat-outline" size={24} color="#22c55e" />
            </View>
            <View style={styles.gestureDetails}>
              <Text style={styles.gestureTitle}>Rotate Model</Text>
              <Text style={styles.gestureDesc}>
                Drag with <Text style={styles.boldText}>one finger</Text> in any direction to rotate the camera around the model.
              </Text>
            </View>
          </View>

          {/* Gesture 2: Zoom */}
          <View style={styles.gestureCard}>
            <View style={[styles.iconContainer, { backgroundColor: "rgba(59, 130, 246, 0.15)", borderColor: "#3b82f6" }]}>
              <Ionicons name="resize-outline" size={24} color="#3b82f6" />
            </View>
            <View style={styles.gestureDetails}>
              <Text style={styles.gestureTitle}>Zoom In / Out</Text>
              <Text style={styles.gestureDesc}>
                Pinch with <Text style={styles.boldText}>two fingers</Text> together or apart to zoom in or out.
              </Text>
            </View>
          </View>

          {/* Gesture 3: Pan */}
          <View style={styles.gestureCard}>
            <View style={[styles.iconContainer, { backgroundColor: "rgba(168, 85, 247, 0.15)", borderColor: "#a855f7" }]}>
              <Ionicons name="move-outline" size={24} color="#a855f7" />
            </View>
            <View style={styles.gestureDetails}>
              <Text style={styles.gestureTitle}>Pan Camera</Text>
              <Text style={styles.gestureDesc}>
                Drag with <Text style={styles.boldText}>two fingers</Text> in any direction to translate the camera and shift the focus point.
              </Text>
            </View>
          </View>

          {/* Gesture 4: Reset / Fit */}
          <View style={styles.gestureCard}>
            <View style={[styles.iconContainer, { backgroundColor: "rgba(245, 158, 11, 0.15)", borderColor: "#f59e0b" }]}>
              <Ionicons name="scan-outline" size={24} color="#f59e0b" />
            </View>
            <View style={styles.gestureDetails}>
              <Text style={styles.gestureTitle}>Reset View (Fit Screen)</Text>
              <Text style={styles.gestureDesc}>
                <Text style={styles.boldText}>Double tap</Text> anywhere on the screen to instantly re-center the model and fit it to your view.
              </Text>
            </View>
          </View>
        </View>

        {/* Practice Sandbox */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Practice Sandbox</Text>
          <Text style={styles.sandboxSubtitle}>
            Practice the gestures below on this sample Torus Knot:
          </Text>

          <View style={styles.sandboxContainer}>
            <STLViewer
              ref={viewerRef}
              geometry={practiceGeometry}
              settings={viewerSettings}
            />

            {/* Sandbox overlay controls */}
            <View style={styles.sandboxControls}>
              <View
                onTouchEnd={() => viewerRef.current?.resetCamera()}
                style={styles.sandboxButton}
              >
                <Ionicons name="refresh-outline" size={16} color="#e4e4e7" />
                <Text style={styles.sandboxButtonText}>Reset View</Text>
              </View>
              <View
                onTouchEnd={() => setShowGrid(!showGrid)}
                style={[styles.sandboxButton, showGrid && styles.sandboxButtonActive]}
              >
                <Ionicons name="grid-outline" size={16} color={showGrid ? "#000" : "#e4e4e7"} />
                <Text style={[styles.sandboxButtonText, showGrid && styles.sandboxButtonTextActive]}>Grid</Text>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#0a0a0a",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#18181b",
    backgroundColor: "#0a0a0a",
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#18181b",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#e4e4e7",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
    gap: 20,
  },
  introCard: {
    backgroundColor: "rgba(39, 39, 42, 0.2)",
    borderWidth: 1,
    borderColor: "#18181b",
    borderRadius: 16,
    padding: 16,
  },
  introText: {
    fontSize: 14,
    lineHeight: 20,
    color: "#a1a1aa",
  },
  section: {
    gap: 12,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: "700",
    color: "#e4e4e7",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  gestureCard: {
    flexDirection: "row",
    backgroundColor: "rgba(39, 39, 42, 0.3)",
    borderWidth: 1,
    borderColor: "#27272a",
    borderRadius: 16,
    padding: 16,
    gap: 16,
    alignItems: "center",
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  gestureDetails: {
    flex: 1,
    gap: 4,
  },
  gestureTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: "#e4e4e7",
  },
  gestureDesc: {
    fontSize: 13,
    lineHeight: 18,
    color: "#71717a",
  },
  boldText: {
    color: "#22c55e",
    fontWeight: "600",
  },
  sandboxSubtitle: {
    fontSize: 14,
    color: "#a1a1aa",
    marginBottom: 4,
  },
  sandboxContainer: {
    height: 320,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#27272a",
    overflow: "hidden",
    backgroundColor: "#0d0d0d",
  },
  sandboxControls: {
    position: "absolute",
    bottom: 12,
    right: 12,
    flexDirection: "row",
    gap: 8,
    zIndex: 20,
  },
  sandboxButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(24, 24, 27, 0.85)",
    borderWidth: 1,
    borderColor: "#27272a",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    gap: 6,
  },
  sandboxButtonActive: {
    backgroundColor: "#22c55e",
    borderColor: "#22c55e",
  },
  sandboxButtonText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#e4e4e7",
  },
  sandboxButtonTextActive: {
    color: "#000",
  },
});
