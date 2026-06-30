import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { router, Stack } from "expo-router";
import * as DocumentPicker from "expo-document-picker";
import { Ionicons } from "@expo/vector-icons";
import { useSTL } from "../src/hooks/useSTL";
import { ModelStats } from "../src/types";
import { formatBytes } from "../src/utils/stlUtils";
import {
  getRecentFiles,
  clearRecentFiles,
  getFavorites,
} from "../src/storage/asyncStorage";

export default function HomeScreen() {
  const { loadSTL, loading, error, clearModel } = useSTL();
  const [recentFiles, setRecentFiles] = useState<ModelStats[]>([]);
  const [favorites, setFavorites] = useState<ModelStats[]>([]);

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

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <View style={styles.logoContainer}>
            <Ionicons name="cube" size={24} color="#000" />
          </View>
          <Text style={styles.title}>STL Pro</Text>
        </View>
        <View onTouchEnd={() => router.push("/settings")} style={styles.settingsButton}>
          <Ionicons name="settings-outline" size={22} color="#e4e4e7" />
        </View>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Open File Button */}
        <View style={styles.openFileSection}>
          <View
            style={styles.openFileButton}
            onTouchEnd={handlePickFile}
          >
            <Ionicons name="cloud-upload-outline" size={24} color="#000" />
            <Text style={styles.openFileText}>Open STL File</Text>
          </View>
        </View>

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
    backgroundColor: "#22c55e",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: "#e4e4e7",
  },
  settingsButton: {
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
  openFileSection: {
    paddingVertical: 24,
  },
  openFileButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: "#22c55e",
    paddingVertical: 16,
    borderRadius: 16,
  },
  openFileText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000",
  },
  section: {
    marginBottom: 24,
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
    marginBottom: 4,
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
    paddingVertical: 32,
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
