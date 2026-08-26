import React from "react";
import { View, ViewStyle, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import styles from "../styles/iconButtonStyles";

interface IconButtonProps {
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  active?: boolean;
  size?: number;
  style?: ViewStyle;
}

export const IconButton: React.FC<IconButtonProps> = ({ icon, onPress, active, size = 22, style }) => (
  <Pressable
    style={({ pressed }) => [
      styles.button,
      active ? styles.active : styles.inactive,
      style,
      pressed && { opacity: 0.7 }
    ]}
    onPress={onPress}
  >
    <Ionicons
      name={icon}
      size={size}
      color={active ? "#000" : "#e4e4e7"}
    />
  </Pressable>
);

