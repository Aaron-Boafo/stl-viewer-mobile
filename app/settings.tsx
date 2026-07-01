import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
} from "react-native";
import styles from "../styles/settingsStyles";
import { router, Stack } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Toggle } from "../src/components/Toggle";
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

export default function SettingsScreen() {
  const [settings, setSettings] = useState<ViewerSettings>(DEFAULT_SETTINGS);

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

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View
            style={styles.backButton}
            onTouchEnd={() => router.back()}
          >
            <Ionicons name="arrow-back" size={22} color="#e4e4e7" />
          </View>
          <Text style={styles.title}>Display Settings</Text>
        </View>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Rendering</Text>
          <View style={styles.toggleGroup}>
            <Toggle
              label="Wireframe"
              value={settings.wireframe}
              onValueChange={(v) => updateSetting("wireframe", v)}
              icon={<Ionicons name="layers-outline" size={16} color="#22c55e" />}
            />
            <Toggle
              label="Show Edges"
              value={settings.showEdges}
              onValueChange={(v) => updateSetting("showEdges", v)}
              icon={<Ionicons name="eye-outline" size={16} color="#22c55e" />}
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Scene</Text>
          <View style={styles.toggleGroup}>
            <Toggle
              label="Show Grid"
              value={settings.showGrid}
              onValueChange={(v) => updateSetting("showGrid", v)}
              icon={<Ionicons name="grid-outline" size={16} color="#22c55e" />}
            />
            <Toggle
              label="Show Axes"
              value={settings.showAxes}
              onValueChange={(v) => updateSetting("showAxes", v)}
              icon={<Ionicons name="compass-outline" size={16} color="#22c55e" />}
            />
            <Toggle
              label="Orthographic"
              value={settings.orthographic}
              onValueChange={(v) => updateSetting("orthographic", v)}
              icon={<Ionicons name="cube-outline" size={16} color="#22c55e" />}
            />
            <Toggle
              label="Debug Mode"
              value={settings.showDebug ?? false}
              onValueChange={(v) => updateSetting("showDebug", v)}
              icon={<Ionicons name="bug-outline" size={16} color="#22c55e" />}
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Lighting</Text>
          <View style={styles.toggleGroup}>
            <View style={styles.intensityRow}>
              <View style={styles.intensityLabelContainer}>
                <View style={styles.intensityIconContainer}>
                  <Ionicons name="sunny-outline" size={16} color="#22c55e" />
                </View>
                <Text style={styles.intensityLabel}>Intensity</Text>
              </View>
              <Text style={styles.intensityValue}>
                {settings.intensity.toFixed(1)}x
              </Text>
            </View>
            <View style={styles.sliderContainer}>
              {[0.25, 0.5, 0.75, 1, 1.25, 1.5, 2].map((val) => (
                <View
                  key={val}
                  style={[
                    styles.sliderDot,
                    settings.intensity >= val && styles.sliderDotActive,
                  ]}
                  onTouchEnd={() => updateSetting("intensity", val)}
                />
              ))}
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Support & Info</Text>
          <View style={styles.toggleGroup}>
            <View
              style={styles.aboutRow}
              onTouchEnd={() => router.push("/about")}
            >
              <View style={styles.rowLabelContainer}>
                <View style={styles.rowIconContainer}>
                  <Ionicons name="information-circle-outline" size={16} color="#22c55e" />
                </View>
                <Text style={styles.rowLabel}>About App</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color="#71717a" />
            </View>
          </View>
        </View>

        <View style={styles.footer}>
          <View style={styles.gpuBadge}>
            <Ionicons name="flash" size={14} color="#eab308" />
            <Text style={styles.gpuText}>
              GPU Accelerated Rendering Active
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

