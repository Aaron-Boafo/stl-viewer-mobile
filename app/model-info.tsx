import React from "react";
import {
  View,
  Text,
  ScrollView,
} from "react-native";
import styles from "../styles/modelInfoStyles";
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

