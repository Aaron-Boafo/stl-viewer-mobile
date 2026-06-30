import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ViewStyle,
} from "react-native";

interface ToggleProps {
  label: string;
  value: boolean;
  onValueChange: (v: boolean) => void;
  icon?: React.ReactNode;
  style?: ViewStyle;
}

export const Toggle: React.FC<ToggleProps> = ({ label, value, onValueChange, icon, style }) => (
  <View style={[styles.container, style]}>
    <View style={styles.labelContainer}>
      {icon && <View style={styles.iconContainer}>{icon}</View>}
      <Text style={styles.label}>{label}</Text>
    </View>
    <View
      style={[styles.track, value && styles.trackActive]}
      onTouchEnd={() => onValueChange(!value)}
    >
      <View style={[styles.thumb, value && styles.thumbActive]} />
    </View>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: "rgba(39, 39, 42, 0.3)",
  },
  labelContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  iconContainer: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: "#27272a",
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontSize: 14,
    fontWeight: "500",
    color: "#e4e4e7",
  },
  track: {
    width: 44,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#52525b",
    justifyContent: "center",
    paddingHorizontal: 2,
  },
  trackActive: {
    backgroundColor: "#22c55e",
  },
  thumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#fff",
  },
  thumbActive: {
    alignSelf: "flex-end",
  },
});
