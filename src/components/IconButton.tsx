import React from "react";
import { View, StyleSheet, ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";

interface IconButtonProps {
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  active?: boolean;
  size?: number;
  style?: ViewStyle;
}

export const IconButton: React.FC<IconButtonProps> = ({ icon, onPress, active, size = 22, style }) => (
  <View
    style={[
      styles.button,
      active ? styles.active : styles.inactive,
      style,
    ]}
    onTouchEnd={onPress}
  >
    <Ionicons
      name={icon}
      size={size}
      color={active ? "#000" : "#e4e4e7"}
    />
  </View>
);

const styles = StyleSheet.create({
  button: {
    width: 44,
    height: 44,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  active: {
    backgroundColor: "#22c55e",
    borderColor: "#22c55e",
  },
  inactive: {
    backgroundColor: "rgba(24, 24, 27, 0.8)",
    borderColor: "#27272a",
  },
});
