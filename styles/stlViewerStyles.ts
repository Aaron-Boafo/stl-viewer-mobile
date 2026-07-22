import { StyleSheet } from "react-native";

export default StyleSheet.create({
  container: {
    flex: 1,
  },
  glView: {
    flex: 1,
  },
  gestureOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 10,
  },
  debugHud: {
    position: "absolute",
    top: 110,
    left: 12,
    backgroundColor: "rgba(9, 9, 11, 0.75)",
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#27272a",
    zIndex: 30,
    pointerEvents: "none",
  },
  debugText: {
    fontFamily: "monospace",
    fontSize: 10,
    color: "#a1a1aa",
    lineHeight: 14,
  },
});
