import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { ModelStats } from "../types";
import { formatBytes } from "../utils/stlUtils";
import { Ionicons } from "@expo/vector-icons";

interface ModelStatsPanelProps {
  stats: ModelStats;
  onClose: () => void;
}

export const ModelStatsPanel: React.FC<ModelStatsPanelProps> = ({ stats, onClose }) => (
  <View style={styles.container}>
    <View style={styles.header}>
      <Text style={styles.title}>Model Information</Text>
      <View onTouchEnd={onClose} style={styles.closeButton}>
        <Ionicons name="close" size={18} color="#e4e4e7" />
      </View>
    </View>
    <View style={styles.grid}>
      <StatItem label="File Size" value={formatBytes(stats.size)} />
      <StatItem label="Triangles" value={stats.triangles.toLocaleString()} />
      <StatItem label="Vertices" value={stats.vertices.toLocaleString()} />
      <StatItem
        label="Dimensions"
        value={`${stats.dimensions.x.toFixed(1)}x${stats.dimensions.y.toFixed(1)}x${stats.dimensions.z.toFixed(1)} mm`}
      />
      <StatItem label="Volume" value={`${(stats.volume / 1000).toFixed(2)} cm³`} />
      <StatItem label="Surface Area" value={`${(stats.area / 100).toFixed(2)} cm²`} />
    </View>
  </View>
);

const StatItem: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <View style={styles.statItem}>
    <Text style={styles.statLabel}>{label}</Text>
    <Text style={styles.statValue}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    bottom: 24,
    right: 24,
    left: 24,
    backgroundColor: "rgba(24, 24, 27, 0.95)",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#27272a",
    padding: 20,
    zIndex: 50,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: "#e4e4e7",
  },
  closeButton: {
    padding: 4,
    borderRadius: 20,
    backgroundColor: "#27272a",
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  statItem: {
    width: "47%",
  },
  statLabel: {
    fontSize: 10,
    color: "#71717a",
    fontWeight: "700",
    letterSpacing: 1,
    textTransform: "uppercase",
    marginBottom: 2,
  },
  statValue: {
    fontSize: 14,
    fontWeight: "500",
    color: "#a1a1aa",
  },
});
