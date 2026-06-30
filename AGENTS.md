# STL Viewer Mobile — Codebase Guide

## Project Overview

React Native / Expo app for viewing, inspecting, and sharing 3D STL models on mobile. Uses Three.js + expo-gl for GPU-accelerated WebGL rendering with a dark-themed minimal UI.

**Stack:** Expo SDK 56, React Native 0.85, React 19, TypeScript 6, Three.js 0.185, Expo Router (file-based routing).

---

## Project Structure

```
app/                          # Expo Router pages (file-based routing)
├── _layout.tsx               # Root layout — Stack navigator, dark theme, fade transitions
├── index.tsx                 # / — Home: file picker, recents, favorites
├── viewer.tsx                # /viewer — 3D viewer with toolbars
├── settings.tsx              # /settings — display/rendering prefs
└── model-info.tsx            # /model-info — modal with model stats (unused route)

src/
├── components/
│   ├── STLViewer.tsx          # Core 3D renderer (GLView + Three.js + custom orbit controls)
│   ├── ModelStatsPanel.tsx    # Overlay panel with model statistics
│   ├── IconButton.tsx         # Reusable icon button (active/inactive states)
│   └── Toggle.tsx             # Custom toggle switch component
├── hooks/
│   └── useSTL.ts              # STL file loading, parsing, and state management
├── storage/
│   ├── modelStore.ts          # Module-level singleton: current geometry + stats
│   └── asyncStorage.ts        # AsyncStorage persistence (recents, favorites, settings)
├── types/
│   └── index.ts               # ModelStats, ViewerSettings, FileFormat
└── utils/
    └── stlUtils.ts            # formatBytes, calculateVolume, calculateArea, computeStats
```

---

## Navigation Flow

| Route | Screen | Type |
|---|---|---|
| `/` | HomeScreen (file picker, recents, favorites) | Stack |
| `/viewer` | ViewerScreen (3D viewer) | Stack |
| `/settings` | SettingsScreen (display preferences) | Stack |
| `/model-info` | ModelInfoScreen (statistics modal) | Modal (unused in favor of in-app overlay) |

**Flow:** `index` (pick file / tap recent) → `/viewer` → (overlay `ModelStatsPanel` or screenshot). Settings gear on home → `/settings`.

---

## State Management

Three layers, no external state library:

1. **Local `useState`**: Per-screen UI state (recents/favorites lists, viewer settings, loading flags).
2. **Module singleton (`modelStore.ts`)**: Holds the current `THREE.BufferGeometry` and `ModelStats`. The home screen writes it after parsing; the viewer reads it on mount (since geometry can't be serialized via route params).
3. **AsyncStorage (`asyncStorage.ts`)**: Persists recents (last 10), favorites, viewer settings, and last-opened model metadata across sessions.

**Data flow on file open:**
1. `HomeScreen.handlePickFile()` → `DocumentPicker.getDocumentAsync()`
2. `useSTL.loadSTL(uri, name, size)`:
   - Reads via `File.arrayBuffer()` (expo-file-system)
   - Parses with `THREE.STLLoader`
   - Computes stats via `computeStats()`
   - Writes to `modelStore` singleton
   - Persists to AsyncStorage (recents + last model)
   - Calls `router.push("/viewer")`
3. `ViewerScreen` reads `getGeometry()` and `getStats()` from `modelStore`

---

## 3D Rendering (`STLViewer.tsx`)

- **Init**: `onContextCreate` creates an `expo-three` Renderer, a `THREE.Scene`, cameras, and lights (Ambient + Spot + Directional).
- **Model**: `buildModel()` centers the mesh, auto-fits camera distance to `maxDim * 1.5`, optionally adds edge lines.
- **Orbit Controls**: Custom `PanResponder` — single finger orbits (theta/phi spherical), two-finger pinch zooms, two-finger drag pans.
- **Camera**: Toggle between `PerspectiveCamera` and `OrthographicCamera` via settings.
- **Screenshot**: `GLView.takeSnapshotAsync()` + `expo-sharing`.
- **Lifecycle**: Proper disposal of geometries/materials/renderer on unmount.
- **Re-renders**: Separate `useEffect` hooks react to changes in geometry, wireframe, edges, grid, axes, background color, light intensity, and camera type.

---

## Design Conventions

| Token | Value | Usage |
|---|---|---|
| Background | `#0a0a0a` | Root, all screens |
| Text primary | `#e4e4e7` | Zinc-200 |
| Text muted | `#71717a` | Zinc-500 |
| Accent | `#22c55e` | Emerald-500 — buttons, active states |
| Card bg | `rgba(39, 39, 42, 0.3)` | Zinc-800 at 30% |
| Border | `#18181b` / `#27272a` | Subtle separators |
| Label style | `letterSpacing: 1, textTransform: "uppercase", fontWeight: "700"` | Section titles, stat labels |

- **Styling**: `StyleSheet.create()` only — no CSS-in-JS libraries.
- **Icons**: `@expo/vector-icons` Ionicons (`Ionicons.glyphMap`).
- **Dark theme**: `userInterfaceStyle: "dark"` in app.json.

---

## Key Dependencies

| Package | Purpose |
|---|---|
| `expo-gl` + `expo-three` | WebGL rendering for React Native |
| `three` | 3D engine (STLLoader, BufferGeometry, Mesh, etc.) |
| `expo-document-picker` | File selection for STL files |
| `expo-file-system` | Read file as ArrayBuffer |
| `expo-router` | File-based navigation |
| `expo-sharing` | Native share sheet for screenshots |
| `@react-native-async-storage/async-storage` | Persistence for recents/favorites/settings |
| `react-native-reanimated` | Babel plugin registered; not explicitly used in screen code |
| `react-native-gesture-handler` | Root wrapper only (`GestureHandlerRootView`) |

---

## Metro Config

Adds `.glb`, `.gltf`, `.stl` to `resolver.sourceExts` — allows importing 3D model files directly in source (though current app loads STL at runtime via `STLLoader`).

---

## Common Pitfalls

### `react-native-worklets/plugin` not found

`react-native-reanimated` v4.5+ delegates its babel plugin to a separate `react-native-worklets` peer dependency. If missing, you'll see:

```
Error: Cannot find module 'react-native-worklets/plugin'
```

**Fix:** `pnpm add react-native-worklets@0.10.x` — the babel config stays as `react-native-reanimated/plugin` (it re-exports from worklets internally).

### Disposing Three.js resources

Always dispose `BufferGeometry` and `Material` when replacing or removing meshes to avoid GPU memory leaks. See `disposeMesh()` in `STLViewer.tsx` and `clearStore()` in `modelStore.ts`.
