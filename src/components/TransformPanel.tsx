import React from "react";
import { View, Text, StyleSheet, Pressable, ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";

export interface TransformState {
  pos: { x: number; y: number; z: number };
  rot: { x: number; y: number; z: number };
}

interface TransformPanelProps {
  transform: TransformState;
  onUpdate: (type: "pos" | "rot", axis: "x" | "y" | "z", value: number) => void;
  onReset: () => void;
  onClose: () => void;
}

const Stepper = ({
  label,
  value,
  onDecrease,
  onIncrease,
  unit = "",
}: {
  label: string;
  value: number;
  onDecrease: () => void;
  onIncrease: () => void;
  unit?: string;
}) => (
  <View style={styles.stepperContainer}>
    <Text style={styles.stepperLabel}>{label}</Text>
    <View style={styles.stepperControls}>
      <Pressable
        style={({ pressed }) => [styles.stepBtn, pressed && styles.stepBtnPressed]}
        onPress={onDecrease}
      >
        <Ionicons name="remove" size={18} color="#e4e4e7" />
      </Pressable>
      <View style={styles.valueDisplay}>
        <Text style={styles.valueText}>
          {value.toFixed(1)}
          {unit}
        </Text>
      </View>
      <Pressable
        style={({ pressed }) => [styles.stepBtn, pressed && styles.stepBtnPressed]}
        onPress={onIncrease}
      >
        <Ionicons name="add" size={18} color="#e4e4e7" />
      </Pressable>
    </View>
  </View>
);

export const TransformPanel: React.FC<TransformPanelProps> = ({
  transform,
  onUpdate,
  onReset,
  onClose,
}) => {
  const POS_STEP = 5;
  const ROT_STEP = 15; // degrees

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Model Transform Controls</Text>
        <View style={styles.headerRight}>
          <Pressable onPress={onReset} style={styles.resetBtn}>
            <Text style={styles.resetText}>Reset</Text>
          </Pressable>
          <Pressable onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={20} color="#a1a1aa" />
          </Pressable>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Rotation */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Rotation (Degrees)</Text>
          <Stepper
            label="X Axis"
            value={transform.rot.x}
            unit="°"
            onDecrease={() => onUpdate("rot", "x", transform.rot.x - ROT_STEP)}
            onIncrease={() => onUpdate("rot", "x", transform.rot.x + ROT_STEP)}
          />
          <Stepper
            label="Y Axis"
            value={transform.rot.y}
            unit="°"
            onDecrease={() => onUpdate("rot", "y", transform.rot.y - ROT_STEP)}
            onIncrease={() => onUpdate("rot", "y", transform.rot.y + ROT_STEP)}
          />
          <Stepper
            label="Z Axis"
            value={transform.rot.z}
            unit="°"
            onDecrease={() => onUpdate("rot", "z", transform.rot.z - ROT_STEP)}
            onIncrease={() => onUpdate("rot", "z", transform.rot.z + ROT_STEP)}
          />
        </View>

        {/* Position */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Position (Units)</Text>
          <Stepper
            label="X Axis"
            value={transform.pos.x}
            onDecrease={() => onUpdate("pos", "x", transform.pos.x - POS_STEP)}
            onIncrease={() => onUpdate("pos", "x", transform.pos.x + POS_STEP)}
          />
          <Stepper
            label="Y Axis"
            value={transform.pos.y}
            onDecrease={() => onUpdate("pos", "y", transform.pos.y - POS_STEP)}
            onIncrease={() => onUpdate("pos", "y", transform.pos.y + POS_STEP)}
          />
          <Stepper
            label="Z Axis"
            value={transform.pos.z}
            onDecrease={() => onUpdate("pos", "z", transform.pos.z - POS_STEP)}
            onIncrease={() => onUpdate("pos", "z", transform.pos.z + POS_STEP)}
          />
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    right: 12,
    top: 110, // below toolbars
    width: 260,
    maxHeight: "65%",
    backgroundColor: "rgba(24, 24, 27, 0.9)", // zinc-900 transparent
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#3f3f46",
    zIndex: 50,
    overflow: "hidden",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#3f3f46",
    backgroundColor: "rgba(39, 39, 42, 0.95)",
  },
  title: {
    color: "#e4e4e7",
    fontSize: 14,
    fontWeight: "700",
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  resetBtn: {
    backgroundColor: "#3f3f46",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  resetText: {
    color: "#e4e4e7",
    fontSize: 10,
    fontWeight: "700",
    textTransform: "uppercase",
  },
  closeBtn: {
    padding: 2,
  },
  scrollContent: {
    padding: 12,
    paddingBottom: 24,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    color: "#a1a1aa",
    fontSize: 11,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 12,
  },
  stepperContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  stepperLabel: {
    color: "#e4e4e7",
    fontSize: 13,
    flex: 1,
  },
  stepperControls: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#27272a",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#3f3f46",
  },
  stepBtn: {
    padding: 6,
    backgroundColor: "#27272a",
    borderRadius: 8,
  },
  stepBtnPressed: {
    backgroundColor: "#3f3f46",
  },
  valueDisplay: {
    width: 48,
    alignItems: "center",
  },
  valueText: {
    color: "#22c55e",
    fontSize: 13,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
});
