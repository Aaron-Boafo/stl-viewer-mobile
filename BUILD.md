# Build Guide — STL Viewer Mobile

Expo SDK 54 · React Native 0.81.5 · React 19.1.0 · TypeScript 6 · New Architecture Enabled · Hermes

---

## Environment

| Tool         | Version                               |
|--------------|---------------------------------------|
| Node.js      | 24.18.0                               |
| Java         | OpenJDK 17.0.19 (Microsoft)           |
| Gradle       | 8.14.3                                |
| AGP          | (managed by Expo)                     |
| NDK          | 27.1.12297006                         |
| CMake        | 3.30.5 (manually installed)           |
| Kotlin       | 2.1.20                                |
| Build Tools  | 36.0.0                                |
| compileSdk   | 36                                    |
| targetSdk    | 36                                    |
| minSdk       | 24                                    |

---

## Initial Setup

### 1. Install Node dependencies

```bash
npm install --legacy-peer-deps
```

The `--legacy-peer-deps` flag is required because `expo-three@^8.0.0` has a peer dependency on `three@^0.185.0` which conflicts with Expo's internal resolution.

### 2. Install or update specific packages

```bash
npx expo install expo-system-ui@^6.0.9 -- --legacy-peer-deps
npx expo install babel-preset-expo@~54.0.12 -- --legacy-peer-deps
```

**Why**: The original `package.json` was missing both `expo-system-ui` and `babel-preset-expo` in the locked dependency tree, and `expo-system-ui` was pinned to an SDK 57 version.

### 3. Prebuild the Android project

```bash
npx expo prebuild --clean --platform android
```

---

## Configuration Changes

### `app.json` — Fix intent filters schema

**File:** `app.json` lines 83–88

**Problem:** The `intentFilters` block used an invalid `categories` array:

```json
"categories": ["DEFAULT", "BROWSABLE"]
```

Expo's schema expects a single `category` string:

```json
"category": "BROWSABLE"
```

**Fix:** Replaced the `categories` array with `"category": "BROWSABLE"`.

**Why:** Expo SDK 54 validates `intentFilters` against the schema. An unknown `categories` key caused a prebuild validation failure.

---

### `package.json` — Fix scripts and add missing dependencies

**File:** `package.json`

| Change | Before | After | Reason |
|--------|--------|-------|--------|
| `android` script | `expo start --android` | `expo run:android` | Correct command for running prebuilt native project |
| `ios` script | `expo start --ios` | `expo run:ios` | Same as above |
| Add dep | (missing) | `expo-system-ui@^6.0.9` | Required by Expo SDK 54; was pinned to 57.0.1 |
| Add devDep | (missing) | `babel-preset-expo@~54.0.12` | Required for Babel config; was not in dependency tree |

---

### `gradle.properties` — New Architecture enabled

**File:** `android/gradle.properties`

```
newArchEnabled=true
hermesEnabled=true
reactNativeArchitectures=armeabi-v7a,arm64-v8a,x86,x86_64
```

These were set correctly from the original scaffold. The New Architecture enables Fabric (native UI) and TurboModules (native modules), which are required by `react-native-reanimated`, `react-native-screens`, and `react-native-gesture-handler`.

---

## Build Error Fixes

### Error 1: `expo-system-ui` version conflict

**Symptom:**
```
Gradle dependency resolution failed for expo-system-ui
```

**Root cause:** `package.json` was missing `expo-system-ui` explicitly. The transitive resolution from Expo SDK 57 dependencies (installed via pnpm) pinned it to version 57.0.1, which is incompatible with Expo SDK 54.

**Fix:**
```bash
npx expo install expo-system-ui@^6.0.9 -- --legacy-peer-deps
```

---

### Error 2: C++ `undefined symbol: operator new` in all native modules

**Symptom:**
```
ld.lld: error: undefined symbol: operator new(unsigned long)
referenced by <module>/build.ninja
```

Affected modules: `react-native-worklets`, `expo-modules-core`, `react-native-screens`, `react-native-reanimated`, `react-native-gesture-handler`, and `app`.

**Root cause:** The NDK 27.1 CMake toolchain at `android-legacy.toolchain.cmake` line 366 had an **empty** `c++_shared` branch:

```cmake
elseif(ANDROID_STL STREQUAL c++_shared)
elseif(ANDROID_STL STREQUAL none)
```

For the `c++_static` case, the toolchain correctly passes `-static-libstdc++`. For `c++_shared`, it relied on the clang++ driver to automatically link `libc++_shared.so` when targeting Android. However, on Windows with CMake 3.22.1 and NDK 27.1, the auto-linking did not occur, leaving all C++ symbols unresolved.

**Fix:** Patched the NDK toolchain file at `android-legacy.toolchain.cmake` line 366–367:

```cmake
elseif(ANDROID_STL STREQUAL c++_shared)
  list(APPEND ANDROID_LINKER_FLAGS "-lc++_shared")
```

This explicitly adds `-lc++_shared` to the linker flags for the shared C++ standard library, matching the behavior that clang++ should have provided automatically.

**Verification:** After the patch, the `build.ninja` files for all modules show:

```
LINK_FLAGS = -lc++_shared -Wl,-z,max-page-size=16384 ...
```

---

### Error 3: Windows file lock on `mergeReleaseJavaResource`

**Symptom:**
```
Execution failed for task ':app:mergeReleaseJavaResource'.
> Unable to delete directory '.../release-mergeJavaRes/zip-cache'
  Failed to delete some children. This might happen because a process has files
  open or has its working directory set in the target directory.
```

**Root cause:** The previous Gradle build was killed (timeout after 10 minutes). Gradle's incremental resource merger left a locked zip-cache file on the filesystem.

**Fix:**
```bash
rm -rf android/app/build/intermediates/incremental/release-mergeJavaRes
```

Then re-run the build.

---

### Error 4: Build timeout on first attempt

**Symptom:** The `assembleRelease` task was terminated by the shell timeout (10 minutes) before the APK packaging phase completed.

**Fix:** Re-ran with a 30-minute timeout:
```bash
CMAKE_VERSION=3.30.5 ./gradlew assembleRelease
```

On the second run, most tasks were cached and the build completed in 1 minute 25 seconds.

---

## CMake Installation

### Why CMake 3.30.5 was installed

CMake 3.22.1 (the default installed in the Android SDK) has a known incompatibility with NDK 27.1 when passing `-DANDROID_STL=c++_shared` as a command-line argument — it creates a cache entry of type `UNINITIALIZED` which the NDK toolchain handles incorrectly on Windows.

CMake 3.30.5 properly handles `CMAKE_ANDROID_STL_TYPE` and the NDK toolchain's cache variable processing.

### How to install

```bash
pip install cmake==3.30.5
```

Then copy the installed CMake to the Android SDK directory:

```bash
cp -r "C:\Tools\python312\Lib\site-packages\cmake\data\bin" "C:\Users\Aaron Boafo\AppData\Local\Android\Sdk\cmake\3.30.5\bin"
cp -r "C:\Tools\python312\Lib\site-packages\cmake\data\share" "C:\Users\Aaron Boafo\AppData\Local\Android\Sdk\cmake\3.30.5\share"
```

Then create the AGP detection file:

**File:** `C:\Users\Aaron Boafo\AppData\Local\Android\Sdk\cmake\3.30.5\package.xml`

```xml
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<ns2:repository xmlns:ns2="http://schemas.android.com/repository/android/common/02"
    xmlns:ns5="http://schemas.android.com/repository/android/generic/02">
    <localPackage path="cmake;3.30.5" obsolete="false">
        <type-details xsi:type="ns5:genericDetailsType"
            xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"/>
        <revision>
            <major>3</major><minor>30</minor><micro>5</micro>
        </revision>
        <display-name>CMake 3.30.5</display-name>
        <uses-license ref="android-sdk-license"/>
    </localPackage>
</ns2:repository>
```

After installation, uninstall the pip package to prevent PATH conflicts:
```bash
pip uninstall cmake -y
```

The `CMAKE_VERSION=3.30.5` environment variable is read by `react-native-worklets`'s build.gradle to select the CMake version. Other modules use the default (3.22.1) from the SDK, which is sufficient because the NDK toolchain patch (Error 2 above) fixes the linker issue for all CMake versions.

---

## File Manifest

### Files Modified

| File | Change |
|------|--------|
| `app.json` | Fixed `intentFilters` schema — `categories` array → `category` string |
| `package.json` | Added `expo-system-ui@^6.0.9`, `babel-preset-expo@~54.0.12`; fixed `android`/`ios` scripts |
| `pnpm-lock.yaml` | Deleted (migrated from pnpm to npm) |

### Files Created

| File | Content |
|------|---------|
| `package-lock.json` | npm lockfile (generated by `npm install`) |
| `.npmrc` | Contains `shamefully-hoist=true` and `virtual-store-dir-max-length=60` (pnpm artifacts) |

### System Files Patched

| File | Change |
|------|--------|
| `$ANDROID_SDK/ndk/27.1.12297006/build/cmake/android-legacy.toolchain.cmake` | Added `list(APPEND ANDROID_LINKER_FLAGS "-lc++_shared")` in the `c++_shared` STL branch |
| `$ANDROID_SDK/cmake/3.30.5/package.xml` | Created for AGP detection |

---

## Build Command

```bash
cd android
CMAKE_VERSION=3.30.5 ./gradlew assembleRelease
```

The `CMAKE_VERSION` environment variable is required so `react-native-worklets` uses CMake 3.30.5.

**Output:** `android/app/build/outputs/apk/release/app-release.apk` (~80 MB)

APK contains native libraries for all four architectures:
- `arm64-v8a`
- `armeabi-v7a`
- `x86`
- `x86_64`

### Key native libraries in the APK

| Library | Size (arm64-v8a) | Source |
|---------|-----------------|--------|
| `libappmodules.so` | 697 KB | App codegen |
| `libworklets.so` | 840 KB | react-native-worklets |
| `libreanimated.so` | 1.4 MB | react-native-reanimated |
| `libgesturehandler.so` | 38 KB | react-native-gesture-handler |
| `libreact_codegen_rnscreens.so` | 718 KB | react-native-screens |
| `libreact_codegen_safeareacontext.so` | 156 KB | react-native-safe-area-context |
| `libexpo-modules-core.so` | 1.3 MB | expo-modules-core |
| `libexpo-gl.so` | 820 KB | expo-gl |
| `libhermes.so` | 2.1 MB | Hermes engine |
| `libreactnative.so` | 5.7 MB | React Native |
| `libc++_shared.so` | 1.3 MB | C++ standard library |

---

## Verification Commands

```bash
# Check project health
npx expo-doctor

# Check dependency compatibility
npx expo install --check

# Verify APK structure
unzip -l android/app/build/outputs/apk/release/app-release.apk | grep "lib/"
```

---

## Known Non-Blocking Artifacts

- **`.npmrc`** contains two pnpm-specific config keys (`shamefully-hoist`, `virtual-store-dir-max-length`) that `npm` warns about but ignores. These are harmless. Remove them if desired.
- **`pnpm-lock.yaml`** was deleted when migrating from pnpm to `npm`. The project now uses `package-lock.json`.
- **Warning `"package.xml parsing problem. Undefined ID 'android-sdk-license'"`** appears during CMake configuration but is cosmetic — it does not affect the build.
- **Warning `"cmake_minimum_required() should be called prior to this top-level project()"`** appears for several native modules but is a minor code style issue in those packages, not a build error.
