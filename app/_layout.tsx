import React, { useEffect, useState } from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { View, Text, ActivityIndicator, StyleSheet } from "react-native";
import styles from "../styles/layoutStyles";
import {
  FileAssociationService,
  FileAssociationStatus,
} from "../utils/fileAssociationService";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fileStatus, setFileStatus] = useState<{
    status: FileAssociationStatus;
    message?: string;
  }>({ status: "idle" });

  useEffect(() => {
    SplashScreen.hideAsync();

    FileAssociationService.setStatusCallback((status, message) => {
      setFileStatus({ status, message });
    });

    const cleanup = FileAssociationService.init();
    return () => {
      cleanup();
      FileAssociationService.setStatusCallback(null);
    };
  }, []);

  return (
    <GestureHandlerRootView style={styles.root}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: "#0a0a0a" },
          animation: "default",
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="viewer" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="about" />
        <Stack.Screen
          name="model-info"
          options={{ presentation: "modal", animation: "slide_from_bottom" }}
        />
      </Stack>

      {fileStatus.status === "loading" && (
        <View style={overlayStyles.overlay}>
          <ActivityIndicator size="large" color="#22c55e" />
          <Text style={overlayStyles.text}>
            {fileStatus.message || "Opening STL file..."}
          </Text>
        </View>
      )}

      {fileStatus.status === "error" && (
        <View style={overlayStyles.overlay}>
          <Text style={overlayStyles.errorIcon}>!</Text>
          <Text style={overlayStyles.errorTitle}>Error Opening Model</Text>
          <Text style={overlayStyles.errorText}>
            {fileStatus.message ||
              "Failed to open or parse the STL file."}
          </Text>
          <Text
            style={overlayStyles.dismiss}
            onPress={() => setFileStatus({ status: "idle" })}
          >
            Dismiss
          </Text>
        </View>
      )}
    </GestureHandlerRootView>
  );
}

const overlayStyles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.85)",
    justifyContent: "center",
    alignItems: "center",
    padding: 32,
    zIndex: 9999,
  },
  text: {
    color: "#e4e4e7",
    fontSize: 16,
    marginTop: 16,
    textAlign: "center",
  },
  errorIcon: {
    color: "#ef4444",
    fontSize: 48,
    fontWeight: "700",
    marginBottom: 8,
    width: 64,
    height: 64,
    lineHeight: 64,
    textAlign: "center",
    borderWidth: 3,
    borderColor: "#ef4444",
    borderRadius: 32,
  },
  errorTitle: {
    color: "#e4e4e7",
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 8,
  },
  errorText: {
    color: "#a1a1aa",
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 24,
  },
  dismiss: {
    color: "#22c55e",
    fontSize: 16,
    fontWeight: "600",
    paddingVertical: 8,
    paddingHorizontal: 24,
  },
});
