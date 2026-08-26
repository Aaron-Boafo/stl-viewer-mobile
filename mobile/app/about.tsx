import React, { useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  Linking,
  Animated,
  Platform,
  Pressable,
  Image,
} from "react-native";
import styles from "../styles/aboutStyles";
import { Stack, router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import Constants from "expo-constants";

// Features data
const FEATURES = [
  { icon: "cube-outline", title: "Smooth 3D Rendering", desc: "GPU accelerated local mesh graphics powered by Three.js" },
  { icon: "cloud-offline-outline", title: "100% Offline Support", desc: "Works completely locally without network requirements" },
  { icon: "move-outline", title: "Intuitive Gestures", desc: "Natural single-finger orbit, two-finger zoom, and slide pan" },
  { icon: "analytics-outline", title: "Detailed Mesh Stats", desc: "Instantly check volume, surface area, bounding size, and triangle counts" },
  { icon: "camera-outline", title: "Screenshot Sharing", desc: "Take snapshots of your custom framed models and share them instantly" },
  { icon: "star-outline", title: "Recents & Favorites", desc: "Quickly reload files from local persistence for rapid access" },
];



// Helper to open URLs/mails safely
const openURL = async (url: string) => {
  try {
    const supported = await Linking.canOpenURL(url);
    if (supported) {
      await Linking.openURL(url);
    }
  } catch (err) {
    console.warn("Failed to open URL:", err);
  }
};

// Developers data
const DEVELOPERS = [
  {
    name: "Aaron Boafo",
    role: "Lead Software & 3D Engineer",
    email: "aaronboafo122@gmail.com",
    bio: "Specializes in WebGL rendering pipelines, mobile performance optimization, and custom React Native graphics engines.",
    skills: ["WebGL", "Three.js", "React Native", "OpenGL ES"],
    avatarText: "AB",
  },
  {
    name: "Nuhu Haruna",
    role: "UI/UX & Mobile Architect",
    email: "harunanuhu595@gmail.com",
    bio: "Dedicated to designing fluid, premium dark-themed micro-interactions, responsive layouts, and user-centric workflows.",
    skills: ["UI/UX Design", "React Native", "Material Design", "Framer Motion"],
    avatarText: "NH",
  },
];

// Reusable card for Developer profiles
const DeveloperCard: React.FC<{
  name: string;
  role: string;
  email: string;
  bio: string;
  skills: string[];
  avatarText: string;
}> = ({ name, role, email, bio, skills, avatarText }) => (
  <View style={styles.devCard}>
    <View style={styles.devHeader}>
      <View style={styles.avatarContainer}>
        <Text style={styles.avatarText}>{avatarText}</Text>
      </View>
      <View style={styles.devInfo}>
        <Text style={styles.devName}>{name}</Text>
        <Text style={styles.devRole}>{role}</Text>
      </View>
    </View>
    <Text style={styles.devBio}>{bio}</Text>
    {email ? (
      <Pressable
        style={({ pressed }) => [
          styles.devEmailRow,
          pressed && { backgroundColor: "rgba(39, 39, 42, 0.5)" }
        ]}
        onPress={() => openURL(`mailto:${email}`)}
      >
        <Ionicons name="mail-outline" size={14} color="#22c55e" />
        <Text style={styles.devEmailText}>{email}</Text>
      </Pressable>
    ) : null}
    <View style={styles.skillsContainer}>
      {skills.map((skill, index) => (
        <View key={index} style={styles.skillBadge}>
          <Text style={styles.skillText}>{skill}</Text>
        </View>
      ))}
    </View>
  </View>
);

export default function AboutScreen() {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    const anim = Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 550,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 550,
        useNativeDriver: true,
      }),
    ]);
    anim.start();
    return () => anim.stop();
  }, []);

  // Dynamically grab version metadata or fallback safely
  const appVersion = Constants.expoConfig?.version ?? "1.0.0";
  const buildNumber = Constants.expoConfig?.android?.versionCode?.toString() ?? "1";
  const packageName = Constants.expoConfig?.android?.package ?? "com.baroncodes.stlviewer";

  return (
    <SafeAreaView style={styles.safeArea}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* Header */}
      <View style={styles.header}>
        <View
          style={styles.backButton}
          onTouchEnd={() => router.back()}
          accessibilityLabel="Go back"
          accessibilityRole="button"
        >
          <Ionicons name="arrow-back" size={22} color="#e4e4e7" />
        </View>
        <Text style={styles.title}>About App</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Animated.View style={[styles.animatedContent, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>

          {/* Brand/Logo Card */}
          <View style={styles.brandContainer}>
            <View style={styles.logoBadge}>
              <Image
                source={require("../assets/icon.png")}
                style={styles.logoImage}
                resizeMode="contain"
              />
            </View>
            <Text style={styles.brandTitle}>STL Pro</Text>
            <Text style={styles.brandTagline}>
              View, inspect, and explore STL models anytime, anywhere.
            </Text>
          </View>

          {/* Description Section */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>The Application</Text>
            <Text style={styles.cardText}>
              STL Pro is a lightweight, high-performance offline application designed to open, inspect, and interact with STL (Stereolithography) files used in CAD, 3D printing, and mechanical engineering workflows.
            </Text>
            <Text style={styles.cardText}>
              Featuring fully hardware-accelerated rendering and intuitive multi-touch gesture support, it delivers a smooth desktop-class inspection experience directly on your mobile device.
            </Text>
          </View>

          {/* Key Features list */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Key Features</Text>
            <View style={styles.featuresList}>
              {FEATURES.map((item, index) => (
                <View key={index} style={styles.featureItem}>
                  <View style={styles.featureIconContainer}>
                    <Ionicons name={item.icon as any} size={18} color="#22c55e" />
                  </View>
                  <View style={styles.featureDetails}>
                    <Text style={styles.featureTitle}>{item.title}</Text>
                    <Text style={styles.featureDesc}>{item.desc}</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>

          {/* Developers Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Meet the Developers</Text>
            <View style={styles.devsList}>
              {DEVELOPERS.map((dev, index) => (
                <DeveloperCard
                  key={index}
                  name={dev.name}
                  role={dev.role}
                  email={dev.email}
                  bio={dev.bio}
                  skills={dev.skills}
                  avatarText={dev.avatarText}
                />
              ))}
            </View>
          </View>

          {/* Contact Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Contact & Support</Text>
            <View style={styles.linksCard}>
              <Pressable
                style={({ pressed }) => [styles.linkRow, pressed && styles.linkRowPressed]}
                onPress={() => openURL("mailto:aaronboafo122@gmail.com")}
              >
                <View style={styles.linkLeft}>
                  <Ionicons name="mail-outline" size={20} color="#22c55e" />
                  <Text style={styles.linkLabel}>Aaron Boafo (Engineering)</Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color="#71717a" />
              </Pressable>

              <Pressable
                style={({ pressed }) => [styles.linkRow, pressed && styles.linkRowPressed]}
                onPress={() => openURL("mailto:harunanuhu595@gmail.com")}
              >
                <View style={styles.linkLeft}>
                  <Ionicons name="mail-outline" size={20} color="#22c55e" />
                  <Text style={styles.linkLabel}>Nuhu Haruna (Design)</Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color="#71717a" />
              </Pressable>
            </View>
          </View>

          {/* System & Build Specs Card */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Application Specs</Text>

            <View style={styles.specRow}>
              <Text style={styles.specLabel}>Application Name</Text>
              <Text style={styles.specVal}>STL Pro</Text>
            </View>

            <View style={styles.specRow}>
              <Text style={styles.specLabel}>Version</Text>
              <Text style={styles.specVal}>{appVersion}</Text>
            </View>

            <View style={styles.specRow}>
              <Text style={styles.specLabel}>Build Number</Text>
              <Text style={styles.specVal}>{buildNumber}</Text>
            </View>

            <View style={styles.specRow}>
              <Text style={styles.specLabel}>Package Identifier</Text>
              <Text style={styles.specVal} numberOfLines={1}>{packageName}</Text>
            </View>

            <View style={styles.specRow}>
              <Text style={styles.specLabel}>Platform</Text>
              <Text style={styles.specVal}>{Platform.OS === "android" ? "Android OS" : "iOS Device"}</Text>
            </View>

            <View style={styles.specRow}>
              <Text style={styles.specLabel}>Min Android SDK</Text>
              <Text style={styles.specVal}>23 (Android 6.0)</Text>
            </View>
          </View>

          {/* Privacy statement card */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Privacy Policy</Text>
            <Text style={styles.privacyText}>
              STL Pro is built from the ground up with a strict privacy-first philosophy. Since you might be working with sensitive, proprietary, or personal 3D models, we ensure that you have complete control over your data.
            </Text>
            <View style={{ marginTop: 12, gap: 8 }}>
              <Text style={styles.privacyText}>
                1. Fully Offline Operation: All processing, parsing, and rendering of your 3D models happen locally on your device's hardware.
              </Text>
              <Text style={styles.privacyText}>
                2. Zero Data Collection: We do not collect, harvest, or store any personal information, usage metrics, or file metadata.
              </Text>
              <Text style={styles.privacyText}>
                3. No External Transmission: Your files never leave your device. There are no cloud backups or background uploads of your models.
              </Text>
              <Text style={styles.privacyText}>
                4. Analytics-Free: This app is completely free of third-party tracking services, crash reporters, or telemetry modules.
              </Text>
            </View>
          </View>

          {/* Copyright footer */}
          <View style={styles.copyrightContainer}>
            <Text style={styles.copyrightText}>&copy; 2026 STL Viewer Mobile Project</Text>
            <Text style={styles.copyrightSubtext}>All Rights Reserved.</Text>
          </View>

        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

