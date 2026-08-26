<div align="center">

# STL Pro Viewer

**High-performance 3D STL file viewer for mobile and web**

![STL Pro Viewer Feature](images/feature_image.jpg)

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](https://react.dev)
[![React Native](https://img.shields.io/badge/React_Native-0.81-61DAFB?logo=react&logoColor=white)](https://reactnative.dev)
[![Expo](https://img.shields.io/badge/Expo_SDK-54-000020?logo=expo&logoColor=white)](https://expo.dev)
[![Three.js](https://img.shields.io/badge/Three.js-0.185-000000?logo=three.js&logoColor=white)](https://threejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-7.3-646CFF?logo=vite&logoColor=white)](https://vitejs.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.1-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-22c55e.svg)](./LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-22c55e.svg)](./CONTRIBUTING.md)

</div>

---

## Overview

STL Pro Viewer is a cross-platform 3D model viewer built for 3D printing enthusiasts, engineers, and designers. It loads STL (stereolithography) files directly on your device with **zero server uploads** — all processing happens locally for complete privacy.

The project is structured as a **monorepo** with two independent apps:

| Platform | Stack | Deploy |
|----------|-------|--------|
| **Mobile** | React Native + Expo + expo-gl + Three.js | EAS Build / App Store / Play Store |
| **Web** | React + Vite + React Three Fiber + Tailwind CSS | Vercel |

---

## Features

### Core

- Load and render **binary and ASCII STL** files
- Real-time **GPU-accelerated 3D rendering** via WebGL
- **Perspective** and **Orthographic** camera modes
- Orbit, pan, and zoom controls with smooth damping

### Display Settings

- Wireframe mode
- Edge overlay
- Infinite grid
- Axis gizmo (XYZ orientation)
- Model color customization
- Background color customization

### Model Analysis

- File size (human-readable)
- Triangle and vertex counts
- Bounding box dimensions (mm)
- Volume calculation (cm³)
- Surface area calculation (cm²)

### File Management

- Upload STL files via file picker
- Recent files list (up to 10 entries)
- Persistent storage across sessions
- Native file associations (mobile: Android/iOS)

### Export

- Screenshot capture
- Native share integration (Web Share API on web, Expo Sharing on mobile)

### Privacy

- **100% local processing** — files never leave your device
- No analytics, no tracking, no server uploads

---

## Tech Stack

| | Mobile (`mobile/`) | Web (`web/`) |
|---|---|---|
| **Framework** | React Native 0.81 + Expo SDK 54 | React 19 + Vite 7.3 |
| **3D Engine** | Three.js 0.185 + expo-gl + expo-three | Three.js 0.185 + R3F 9.6 + Drei 10.7 |
| **Routing** | Expo Router (file-based) | React Router DOM 7.18 |
| **State** | useState + Zustand + AsyncStorage | useState + IndexedDB + localStorage |
| **Styling** | StyleSheet.create() + dark theme tokens | Tailwind CSS 4.1 |
| **Language** | TypeScript 5.9 | TypeScript 5.9 |
| **Build** | EAS Build / Gradle | Vite (single-file HTML output) |
| **Deploy** | App Store / Play Store | Vercel |

---

## Project Structure

```
stl-viewer-mobile/
├── mobile/                         # React Native / Expo app
│   ├── app/                        # Expo Router pages
│   │   ├── _layout.tsx             # Root Stack navigator
│   │   ├── index.tsx               # Home: file picker, recents, favorites
│   │   ├── about.tsx               # About screen
│   │   ├── settings.tsx            # Display / rendering preferences
│   │   ├── model-info.tsx          # Model statistics modal
│   │   ├── +not-found.tsx          # 404 fallback screen
│   │   └── view/[id].tsx           # Dynamic route for file opening
│   ├── components/                 # Reusable UI components
│   │   ├── STLViewer.tsx           # Core 3D renderer (GLView + Three.js)
│   │   ├── ModelStatsPanel.tsx     # Statistics overlay panel
│   │   ├── TransformPanel.tsx      # Model transform controls
│   │   ├── FloatingActionButton.tsx
│   │   ├── IconButton.tsx
│   │   └── Toggle.tsx
│   ├── hooks/
│   │   └── useSTL.ts               # STL file loading, parsing, state
│   ├── storage/                    # Persistence layer
│   │   ├── asyncStorage.ts         # AsyncStorage (recents, favorites, settings)
│   │   ├── modelStore.ts           # Module singleton: geometry + stats
│   │   ├── pendingStore.ts         # Pending model (file association bridge)
│   │   └── settingsStore.ts        # Zustand settings store
│   ├── styles/                     # StyleSheet definitions per screen
│   ├── types/
│   │   └── index.ts                # ModelStats, ViewerSettings, FileFormat
│   ├── utils/
│   │   ├── stlUtils.ts             # formatBytes, volume, area calculations
│   │   └── fileAssociationService.ts
│   ├── plugins/
│   │   └── withStlAndroidManifest.js
│   ├── app.json                    # Expo configuration
│   ├── eas.json                    # EAS Build profiles
│   ├── metro.config.js             # Metro bundler config
│   ├── babel.config.js             # Babel config
│   ├── AGENTS.md                   # AI agent codebase guide
│   └── BUILD.md                    # Android build guide
│
├── web/                            # Vite + React web app
│   ├── src/
│   │   ├── App.tsx                 # Main app, routes, Home UI
│   │   ├── main.tsx                # React entry point
│   │   ├── index.css               # Tailwind + global styles
│   │   ├── features/viewer/
│   │   │   ├── Viewer.tsx          # Three.js Canvas, camera, lights
│   │   │   └── STLModel.tsx        # Mesh rendering component
│   │   ├── hooks/
│   │   │   └── useSTL.ts           # STL loading, IndexedDB, state
│   │   ├── pages/
│   │   │   ├── PrivacyPolicy.tsx
│   │   │   └── TermsOfService.tsx
│   │   └── utils/
│   │       ├── cn.ts               # clsx + tailwind-merge
│   │       └── stlUtils.ts         # Volume/area calculations
│   ├── public/                     # Static assets (icons, manifest)
│   ├── index.html                  # Vite entry with SEO meta
│   ├── vite.config.ts              # Vite config (single-file output)
│   ├── vercel.json                 # Vercel SPA rewrites
│   └── package.json
│
├── README.md                       # This file
├── CHANGELOG.md                    # Version history
├── CONTRIBUTING.md                 # Contribution guidelines
├── CONTRIBUTORS.md                 # Contributors list
└── LICENSE                         # MIT License
```

---

## Getting Started

### Prerequisites

| Tool | Version |
|------|---------|
| Node.js | 18+ |
| npm | 9+ |

### Mobile App

```bash
# Install dependencies
cd mobile
npm install --legacy-peer-deps

# Start Expo dev server
npx expo start

# Run on Android
npx expo run:android

# Run on iOS
npx expo run:ios
```

### Web App

```bash
# Install dependencies
cd web
npm install

# Start dev server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

---

## Building

### Android APK

See [`mobile/BUILD.md`](mobile/BUILD.md) for the full build guide.

```bash
cd mobile
npx expo prebuild --clean --platform android
cd android
./gradlew assembleRelease
# Output: app/build/outputs/apk/release/app-release.apk (~80 MB)
```

### Web (Single HTML)

```bash
cd web
npm run build
# Output: dist/index.html (self-contained, ~1,330 KB)
```

### EAS Build (Cloud)

```bash
cd mobile
eas build --platform android --profile production
eas build --platform ios --profile production
```

---

## Architecture

### 3D Rendering Pipeline

1. User selects `.stl` file via file picker
2. File read as `ArrayBuffer`
3. `STLLoader.parse()` converts to `THREE.BufferGeometry`
4. Bounding box + vertex normals computed
5. Model statistics calculated (triangles, vertices, volume, area)
6. Geometry rendered in WebGL viewport

### State Management

**Mobile** uses three layers:
- **Local `useState`** — per-screen UI state
- **Module singleton** (`modelStore.ts`) — current geometry + stats (can't serialize via route params)
- **Zustand** (`settingsStore.ts`) — persistent viewer settings
- **AsyncStorage** — recents, favorites, settings persistence

**Web** uses:
- **Local `useState`** — all UI state in `Home` component
- **IndexedDB** — STL binary data persistence (up to 10 recent files)
- **localStorage** — recent file metadata

### Design Tokens

| Token | Value | Usage |
|-------|-------|-------|
| Background | `#0a0a0a` | Root, all screens |
| Text primary | `#e4e4e7` | Zinc-200 |
| Text muted | `#71717a` | Zinc-500 |
| Accent | `#22c55e` | Emerald-500 — buttons, active states |
| Card bg | `rgba(39, 39, 42, 0.3)` | Zinc-800 at 30% |

---

## Privacy

STL Pro Viewer is built with a **privacy-first** architecture:

- All STL file processing is performed **entirely on-device**
- Files are **never transmitted** to any server or third-party service
- No analytics, tracking, or cookies
- Recent file data stored locally only (AsyncStorage on mobile, IndexedDB on web)

See [Privacy Policy](web/public/llm.txt) for full details.

---

## Roadmap

- [ ] Web: Add favorites/bookmarks
- [ ] Web: Keyboard shortcuts
- [ ] Mobile: iPad optimized layout
- [ ] Mobile: Haptic feedback on interactions
- [ ] Both: Measurement/ruler tool
- [ ] Both: Cross-section view
- [ ] Both: Model comparison (side-by-side)
- [ ] Both: Export to OBJ/GLTF formats
- [ ] PWA: Service worker for offline support

---

## Contributing

Contributions are welcome! Please see [CONTRIBUTING.md](./CONTRIBUTING.md) for guidelines.

---

## License

This project is licensed under the MIT License — see [LICENSE](./LICENSE) for details.

---

<div align="center">

**Built with care by [Aaron Boafo](https://github.com/Aaron-Boafo)**

</div>
