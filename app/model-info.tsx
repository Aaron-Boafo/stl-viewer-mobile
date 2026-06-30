import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
} from "react-native";
import { router, Stack } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { getStats } from "../src/storage/modelStore";
import { formatBytes } from "../src/utils/stlUtils";

export default function ModelInfoScreen() {
  const stats = getStats();

  if (!stats) {
    return (
      <View style={styles.container}>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={styles.emptyContainer}>
          <Ionicons name="cube-outline" size={48} color="#3f3f46" />
          <Text style={styles.emptyText}>No model loaded</Text>
          <View style={styles.backButton} onTouchEnd={() => router.back()}>
            <Text style={styles.backButtonText}>Close</Text>
          </View>
        </View>
      </View>
    );
  }

  const items = [
    { label: "File Size", value: formatBytes(stats.size) },
    { label: "Triangles", value: stats.triangles.toLocaleString() },
    { label: "Vertices", value: stats.vertices.toLocaleString() },
    {
      label: "Dimensions",
      value: `${stats.dimensions.x.toFixed(1)} x ${stats.dimensions.y.toFixed(1)} x ${stats.dimensions.z.toFixed(1)} mm`,
    },
    { label: "Volume", value: `${(stats.volume / 1000).toFixed(2)} cm³` },
    { label: "Surface Area", value: `${(stats.area / 100).toFixed(2)} cm²` },
  ];

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.header}>
        <Text style={styles.title}>Model Information</Text>
        <View style={styles.closeButton} onTouchEnd={() => router.back()}>
          <Ionicons name="close" size={22} color="#e4e4e7" />
        </View>
      </View>
      <ScrollView style={styles.content}>
        <View style={styles.nameSection}>
          <Ionicons name="cube" size={32} color="#22c55e" />
          <Text style={styles.modelName}>{stats.name}</Text>
        </View>
        <View style={styles.grid}>
          {items.map((item, i) => (
            <View key={i} style={styles.card}>
              <Text style={styles.cardLabel}>{item.label}</Text>
              <Text style={styles.cardValue}>{item.value}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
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
    gap: 12,
  },
  emptyText: {
    fontSize: 16,
    color: "#71717a",
  },
  backButton: {
    backgroundColor: "#27272a",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  backButtonText: {
    color: "#e4e4e7",
    fontWeight: "600",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#18181b",
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    color: "#e4e4e7",
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#27272a",
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flex: 1,
    padding: 20,
  },
  nameSection: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 24,
    backgroundColor: "rgba(39, 39, 42, 0.3)",
    padding: 16,
    borderRadius: 16,
  },
  modelName: {
    fontSize: 18,
    fontWeight: "600",
    color: "#e4e4e7",
    flex: 1,
  },
  grid: {
    gap: 12,
  },
  card: {
    backgroundColor: "rgba(39, 39, 42, 0.3)",
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#27272a",
  },
  cardLabel: {
    fontSize: 11,
    color: "#71717a",
    fontWeight: "700",
    letterSpacing: 1,
    textTransform: "uppercase",
    marginBottom: 4,
  },
  cardValue: {
    fontSize: 16,
    fontWeight: "600",
    color: "#e4e4e7",
  },
});
