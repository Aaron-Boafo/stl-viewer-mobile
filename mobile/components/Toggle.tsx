import React from "react";
import {
  View,
  Text,
  ViewStyle,
} from "react-native";
import styles from "../styles/toggleStyles";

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

