# Contributing to STL Pro Viewer

Thank you for your interest in contributing to STL Pro Viewer! This document provides guidelines and instructions for contributing.

---

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Development Setup](#development-setup)
- [Project Structure](#project-structure)
- [Code Style](#code-style)
- [Commit Convention](#commit-convention)
- [Pull Request Process](#pull-request-process)
- [Reporting Issues](#reporting-issues)

---

## Code of Conduct

Be respectful, constructive, and inclusive. We are building tools for the 3D printing and design community — kindness goes a long way.

---

## Getting Started

1. **Fork** the repository on GitHub
2. **Clone** your fork locally:
   ```bash
   git clone https://github.com/<your-username>/stl-viewer-mobile.git
   cd stl-viewer-mobile
   ```
3. **Create a branch** for your feature or fix:
   ```bash
   git checkout -b feat/my-new-feature
   ```
4. **Make your changes** and test them
5. **Commit** with a clear message (see [Commit Convention](#commit-convention))
6. **Push** to your fork and open a **Pull Request**

---

## Development Setup

### Prerequisites

| Tool | Version |
|------|---------|
| Node.js | 18+ |
| npm | 9+ |
| Android Studio | Latest (for mobile Android builds) |
| Xcode | 15+ (for iOS, macOS only) |

### Mobile App

```bash
cd mobile
npm install --legacy-peer-deps
npx expo start
```

### Web App

```bash
cd web
npm install
npm run dev
```

---

## Project Structure

This is a **monorepo** with two independent apps:

- **`mobile/`** — React Native / Expo app (iOS, Android)
- **`web/`** — Vite + React web app (browser, PWA)

Each app has its own `package.json`, dependencies, and build configuration. They share no code at runtime but follow similar patterns.

### Mobile Key Files

| File | Purpose |
|------|---------|
| `app/*.tsx` | Expo Router pages |
| `components/STLViewer.tsx` | Core 3D renderer |
| `hooks/useSTL.ts` | STL loading and parsing |
| `storage/` | Persistence (AsyncStorage, Zustand) |
| `styles/` | StyleSheet definitions |

### Web Key Files

| File | Purpose |
|------|---------|
| `src/App.tsx` | Main app and Home UI |
| `src/features/viewer/` | Three.js Canvas and mesh |
| `src/hooks/useSTL.ts` | STL loading and IndexedDB |
| `src/utils/stlUtils.ts` | Volume/area calculations |

---

## Code Style

### General

- **TypeScript** for all new code
- **No inline comments** unless explicitly requested
- Follow existing patterns in the file you're editing

### Mobile

- Use `StyleSheet.create()` for styles — no CSS-in-JS libraries
- Use `@expo/vector-icons` (Ionicons) for icons
- Dark theme: background `#0a0a0a`, accent `#22c55e`, text `#e4e4e7`
- Always dispose Three.js resources (`BufferGeometry`, `Material`) to prevent GPU memory leaks

### Web

- Use **Tailwind CSS** utility classes
- Use `clsx` + `tailwind-merge` via `cn()` for conditional classes
- Use `lucide-react` for icons
- Follow React Three Fiber patterns for 3D components

### TypeScript

- Strict mode enabled in both apps
- Use interfaces over types for object shapes
- Prefer `const` assertions where applicable

---

## Commit Convention

This project uses [Conventional Commits](https://www.conventionalcommits.org/). Format:

```
<type>(<scope>): <description>
```

### Types

| Type | Description |
|------|-------------|
| `feat` | New feature |
| `fix` | Bug fix |
| `refactor` | Code change that neither fixes a bug nor adds a feature |
| `chore` | Maintenance tasks (deps, config, CI) |
| `docs` | Documentation changes |
| `style` | Formatting changes (no code change) |
| `test` | Adding or updating tests |
| `perf` | Performance improvements |

### Scope (optional)

- `mobile` — changes to the mobile app
- `web` — changes to the web app
- `build` — build system changes

### Examples

```
feat(mobile): add cross-section view mode
fix(web): correct camera framing on model load
refactor: restructure storage layer
chore: update expo SDK to 54
docs: add build instructions for Android
```

---

## Pull Request Process

1. **Ensure your branch is up to date** with `main`
2. **Test your changes** on the relevant platform(s):
   - Mobile: test on Android emulator/device and/or iOS simulator
   - Web: test in Chrome, Firefox, and Safari
3. **Write a clear PR description** explaining:
   - What changed and why
   - How to test the changes
   - Any breaking changes or migration steps
4. **Reference related issues** (e.g., `Closes #42`)
5. **Keep PRs focused** — one feature or fix per PR
6. **Request a review** from a maintainer

### PR Title

Follow the same commit convention as above:

```
feat(mobile): add cross-section view mode
```

---

## Reporting Issues

When reporting bugs, please include:

1. **Steps to reproduce** the issue
2. **Expected behavior** vs **actual behavior**
3. **Device/OS info** (for mobile: device model, OS version; for web: browser + version)
4. **STL file details** if relevant (binary vs ASCII, file size, approximate triangle count)
5. **Screenshots or screen recordings** if applicable

Use [GitHub Issues](https://github.com/Aaron-Boafo/stl-viewer-mobile/issues) to report bugs or request features.

---

## Questions?

If you have questions about contributing, feel free to open a [Discussion](https://github.com/Aaron-Boafo/stl-viewer-mobile/discussions) or reach out to the maintainer.

---

Thank you for contributing to STL Pro Viewer!
