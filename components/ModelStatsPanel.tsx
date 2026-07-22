import React from "react";
import { View, Text } from "react-native";
import { ModelStats } from "../types";
import { formatBytes } from "../utils/stlUtils";
import { Ionicons } from "@expo/vector-icons";
import styles from "../styles/modelStatsPanelStyles";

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

