import AsyncStorage from "@react-native-async-storage/async-storage";
import { ModelStats, ViewerSettings } from "../types";

const KEYS = {
  RECENT_FILES: "recent_files",
  FAVORITES: "favorites",
  SETTINGS: "viewer_settings",
  LAST_MODEL: "last_model",
} as const;

export const getRecentFiles = async (): Promise<ModelStats[]> => {
  try {
    const data = await AsyncStorage.getItem(KEYS.RECENT_FILES);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
};

export const saveRecentFile = async (stats: ModelStats): Promise<void> => {
  try {
    const recent = await getRecentFiles();
    const filtered = recent.filter((r) => r.name !== stats.name);
    const updated = [stats, ...filtered].slice(0, 10);
    await AsyncStorage.setItem(KEYS.RECENT_FILES, JSON.stringify(updated));
  } catch {}
};

export const clearRecentFiles = async (): Promise<void> => {
  await AsyncStorage.removeItem(KEYS.RECENT_FILES);
};

export const getFavorites = async (): Promise<ModelStats[]> => {
  try {
    const data = await AsyncStorage.getItem(KEYS.FAVORITES);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
};

export const toggleFavorite = async (stats: ModelStats): Promise<boolean> => {
  try {
    const favorites = await getFavorites();
    const exists = favorites.some((f) => f.name === stats.name && f.size === stats.size);
    if (exists) {
      const updated = favorites.filter(
        (f) => !(f.name === stats.name && f.size === stats.size)
      );
      await AsyncStorage.setItem(KEYS.FAVORITES, JSON.stringify(updated));
      return false;
    } else {
      await AsyncStorage.setItem(KEYS.FAVORITES, JSON.stringify([stats, ...favorites]));
      return true;
    }
  } catch {
    return false;
  }
};

export const isFavorite = async (stats: ModelStats): Promise<boolean> => {
  try {
    const favorites = await getFavorites();
    return favorites.some((f) => f.name === stats.name && f.size === stats.size);
  } catch {
    return false;
  }
};

export const getSettings = async (): Promise<ViewerSettings | null> => {
  try {
    const data = await AsyncStorage.getItem(KEYS.SETTINGS);
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
};

export const saveSettings = async (settings: ViewerSettings): Promise<void> => {
  await AsyncStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
};

export const getLastModel = async (): Promise<ModelStats | null> => {
  try {
    const data = await AsyncStorage.getItem(KEYS.LAST_MODEL);
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
};

export const saveLastModel = async (stats: ModelStats | null): Promise<void> => {
  if (stats) {
    await AsyncStorage.setItem(KEYS.LAST_MODEL, JSON.stringify(stats));
  } else {
    await AsyncStorage.removeItem(KEYS.LAST_MODEL);
  }
};
