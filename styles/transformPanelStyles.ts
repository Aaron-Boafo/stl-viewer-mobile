import { StyleSheet } from "react-native";

export default StyleSheet.create({
  container: {
    position: "absolute",
    right: 12,
    top: 110,
    width: 260,
    maxHeight: "65%",
    backgroundColor: "rgba(24, 24, 27, 0.9)",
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
