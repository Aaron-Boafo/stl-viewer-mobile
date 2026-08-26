import React, { useEffect, useRef } from "react";
import { View, Text, StyleSheet } from "react-native";
import { router, Stack } from "expo-router";
import * as Linking from "expo-linking";
import { setPending } from "../storage/pendingStore";

function generateId(): string {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let result = "";
  for (let i = 0; i < 16; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function extractFileName(uri: string): string {
  try {
    const decoded = decodeURIComponent(uri);
    const parts = decoded.split("/");
    const name = parts[parts.length - 1];
    if (name && name.includes(".")) return name;
  } catch {}
  const rawParts = uri.split("/");
  const raw = rawParts[rawParts.length - 1];
  if (raw) return raw.split("?")[0] || "model.stl";
  return "model.stl";
}

function ensureStlExtension(name: string): string {
  return name.toLowerCase().endsWith(".stl") ? name : name + ".stl";
}

function isStlUrl(url: string): boolean {
  const lower = url.toLowerCase();
  return (
    url.startsWith("file://") ||
    url.startsWith("content://") ||
    lower.endsWith(".stl") ||
    lower.includes(".stl?") ||
    lower.includes("mimetype=model/stl") ||
    lower.includes("mimetype=application/sla")
  );
}

export default function NotFoundScreen() {
  const handledRef = useRef(false);

  useEffect(() => {
    if (handledRef.current) return;

    Linking.getInitialURL().then((url) => {
      if (handledRef.current) return;
      if (!url || !isStlUrl(url)) return;

      handledRef.current = true;
      const id = generateId();
      const fileName = ensureStlExtension(extractFileName(url));
      setPending(id, { uri: url, name: fileName, size: 0 });
      router.replace(`/view/${id}`);
    });
  }, []);

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.content}>
        <Text style={styles.icon}>⟳</Text>
        <Text style={styles.title}>Opening File...</Text>
        <Text style={styles.subtext}>Preparing 3D model viewer</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0a0a0a",
    justifyContent: "center",
    alignItems: "center",
  },
  content: {
    alignItems: "center",
    padding: 32,
  },
  icon: {
    fontSize: 48,
    color: "#22c55e",
    marginBottom: 16,
  },
  title: {
    color: "#e4e4e7",
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 8,
  },
  subtext: {
    color: "#71717a",
    fontSize: 14,
    textAlign: "center",
  },
});
