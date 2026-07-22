import { StyleSheet } from "react-native";

export default StyleSheet.create({
  container: {
    position: "absolute",
    bottom: 24,
    right: 24,
    left: 24,
    backgroundColor: "rgba(24, 24, 27, 0.95)",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#27272a",
    padding: 20,
    zIndex: 50,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: "#e4e4e7",
  },
  closeButton: {
    padding: 4,
    borderRadius: 20,
    backgroundColor: "#27272a",
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  statItem: {
    width: "47%",
  },
  statLabel: {
    fontSize: 10,
    color: "#71717a",
    fontWeight: "700",
    letterSpacing: 1,
    textTransform: "uppercase",
    marginBottom: 2,
  },
  statValue: {
    fontSize: 14,
    fontWeight: "500",
    color: "#a1a1aa",
  },
});
