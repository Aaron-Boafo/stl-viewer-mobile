import { StyleSheet } from "react-native";

export default StyleSheet.create({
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
