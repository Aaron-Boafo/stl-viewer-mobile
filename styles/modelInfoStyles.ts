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
    gap: 12,
  },
  emptyText: {
    fontSize: 16,
    color: "#71717a",
  },
  backButton: {
    backgroundColor: "#27272a",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  backButtonText: {
    color: "#e4e4e7",
    fontWeight: "600",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#18181b",
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    color: "#e4e4e7",
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#27272a",
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flex: 1,
    padding: 20,
  },
  nameSection: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 24,
    backgroundColor: "rgba(39, 39, 42, 0.3)",
    padding: 16,
    borderRadius: 16,
  },
  modelName: {
    fontSize: 18,
    fontWeight: "600",
    color: "#e4e4e7",
    flex: 1,
  },
  grid: {
    gap: 12,
  },
  card: {
    backgroundColor: "rgba(39, 39, 42, 0.3)",
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#27272a",
  },
  cardLabel: {
    fontSize: 11,
    color: "#71717a",
    fontWeight: "700",
    letterSpacing: 1,
    textTransform: "uppercase",
    marginBottom: 4,
  },
  cardValue: {
    fontSize: 16,
    fontWeight: "600",
    color: "#e4e4e7",
  },
});
