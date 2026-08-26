import React from "react";
import { View, Text, Pressable, ScrollView } from "react-native";
import styles from "../styles/transformPanelStyles";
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

