import { StyleSheet } from "react-native";

export default StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0a0a0a",
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
    gap: 12,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#e4e4e7",
  },
  emptySubtext: {
    fontSize: 14,
    color: "#71717a",
    textAlign: "center",
  },
  backButton: {
    marginTop: 16,
    backgroundColor: "#27272a",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  backButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#e4e4e7",
  },
  toolbar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 40,
    paddingHorizontal: 12,
    paddingTop: 54,
    paddingBottom: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  toolbarLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
  },
  modelInfo: {
    marginLeft: 4,
  },
  modelName: {
    fontSize: 14,
    fontWeight: "700",
    color: "#e4e4e7",
    maxWidth: 160,
  },
  modelTriangles: {
    fontSize: 10,
    color: "#71717a",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  toolbarRight: {
    flexDirection: "row",
    gap: 8,
  },
  bottomToolbar: {
    position: "absolute",
    bottom: 24,
    left: 12,
    right: 12,
    zIndex: 40,
    flexDirection: "row",
    justifyContent: "center",
    gap: 4,
  },
  bottomButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
  },
});
