# Changelog

All notable changes to STL Pro Viewer will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.0.0] - 2026-07-22

### Added

- Monorepo structure with `mobile/` and `web/` directories
- New Vite + React + Tailwind CSS web app (`web/`)
- React Three Fiber 3D viewer with orbit controls, grid, and axis gizmo
- Perspective and orthographic camera modes
- Wireframe, edge overlay, grid, and axis toggles
- Model analysis: file size, triangles, vertices, dimensions, volume, surface area
- IndexedDB file persistence with recent files list (up to 10)
- Screenshot capture and Web Share API integration
- PWA manifest with multiple icon sizes
- Privacy Policy and Terms of Service pages
- Single-file HTML build output via vite-plugin-singlefile
- Vercel deployment configuration

### Changed

- Moved Expo mobile app from root to `mobile/` directory
- Restructured repository as monorepo

---

## [0.9.0] - 2026-07-21

### Added

- npm overrides for peer dependency conflicts with expo-three
- `.easignore` to exclude unnecessary files from EAS Build

### Fixed

- Settings closure capture issues and intensity refs
- Default states initialized to off
- Recent file item restructured to separate close button from open handler
- Error/not-found overlays now use `router.replace('/')` instead of `router.back()`

---

## [0.8.0] - 2026-07-20

### Added

- Dynamic route for file opening (`view/[id].tsx`)
- Pending model store bridge for file association handoff
- Loading states and error messages for STL file handling

### Changed

- Restored original viewer UI after dynamic route refactor

### Fixed

- Broke cascading rebuild chain in STLViewer
- Added hydration-aware initialization

---

## [0.7.0] - 2026-07-19

### Added

- Native file associations for STL files on Android and iOS
- Android manifest intent filters for `.stl` MIME types
- Custom Expo plugin (`withStlAndroidManifest`) for Android manifest modifications
- Comprehensive Android build documentation (`BUILD.md`)
- CMake 3.30.5 manual installation guide for NDK compatibility

### Fixed

- Android build errors (expo-system-ui version conflict, C++ linker issues)
- Reordered native cache copy before `super.onNewIntent`
- Added `onCreate` cache copy for file association handling
- Camera type typings

---

## [0.6.0] - 2026-07-18

### Fixed

- Initial camera framing and geometry centering
- Viewport aspect ratio issues in STLViewer
- Camera position logging
- Duplicate variable in `buildDebugHelpers`

---

## [0.5.0] - 2026-07-17

### Changed

- Migrated settings to Zustand store (`settingsStore.ts`)
- Removed double-tap gesture
- Consolidated project structure

### Fixed

- Memory leaks in STLViewer
- Camera centering issues
- Material disposal on component unmount
- Asset cleanup

---

## [0.4.0] - 2026-07-16

### Changed

- Extracted screen stylesheets from `app/` to dedicated `styles/` directory
- Separated concerns: one stylesheet file per screen/component

---

## [0.3.0] - 2026-07-15

### Added

- Professional About screen with developer profiles
- Default navigation animations
- Spacing improvements for About page cards
- Updated developer profiles and assets logo

---

## [0.2.0] - 2026-07-14

### Fixed

- Camera centering and model fitting
- Pan direction inversion
- Stale closure on width/height state (moved to `dimsRef`)
- Never dispose shared geometry prop in `disposeMesh`

### Changed

- Replaced upload button with FloatingActionButton (FAB)
- Added fit-to-screen and reset-camera controls

---

## [0.1.0] - 2026-07-13

### Added

- Initial app setup with Expo SDK 54
- STL file viewer with Three.js + expo-gl
- Expo Router file-based navigation
- App icons for Android, iOS, and web
- EAS Build configuration
- TypeScript configuration
- Basic 3D rendering pipeline

---

## [0.0.1] - 2026-07-13

### Added

- Initial commit
- Repository setup
