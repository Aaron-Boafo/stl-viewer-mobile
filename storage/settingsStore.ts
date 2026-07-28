import { useState, useEffect } from "react";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { ViewerSettings } from "../types";

export const DEFAULT_SETTINGS: ViewerSettings = {
  wireframe: false,
  showEdges: false,
  showGrid: false,
  showAxes: false,
  orthographic: false,
  backgroundColor: "#0a0a0a",
  modelColor: "#86efac",
  intensity: 1,
  showDebug: false,
};

interface SettingsState {
  settings: ViewerSettings;
  updateSetting: <K extends keyof ViewerSettings>(key: K, value: ViewerSettings[K]) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      settings: DEFAULT_SETTINGS,
      updateSetting: (key, value) =>
        set((state) => ({
          settings: {
            ...state.settings,
            [key]: value,
          },
        })),
    }),
    {
      name: "viewer_settings",
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

export function useIsHydrated(): boolean {
  const [hydrated, setHydrated] = useState(() => useSettingsStore.persist.hasHydrated());
  useEffect(() => {
    const unsub = useSettingsStore.persist.onFinishHydration(() => setHydrated(true));
    if (useSettingsStore.persist.hasHydrated()) setHydrated(true);
    return unsub;
  }, []);
  return hydrated;
}
