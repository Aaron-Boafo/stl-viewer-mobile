import { StyleSheet, Platform } from "react-native";

export default StyleSheet.create({
  container: {
    position: "absolute",
    zIndex: 100,
    elevation: 8,
  },
  button: {
    backgroundColor: "#22c55e",
    alignItems: "center",
    justifyContent: "center",
    ...Platform.select({
      ios: {
        shadowColor: "#22c55e",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.35,
        shadowRadius: 8,
      },
      android: {
        elevation: 8,
      },
    }),
  },
});
