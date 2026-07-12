import * as THREE from "three";
import { ModelStats } from "../types";

let currentGeometry: THREE.BufferGeometry | null = null;
let currentStats: ModelStats | null = null;

export const getGeometry = () => currentGeometry;
export const getStats = () => currentStats;

export const setGeometry = (geom: THREE.BufferGeometry | null) => {
  currentGeometry = geom;
};

export const setStats = (stats: ModelStats | null) => {
  currentStats = stats;
};

export const clearStore = () => {
  currentGeometry = null;
  currentStats = null;
};
