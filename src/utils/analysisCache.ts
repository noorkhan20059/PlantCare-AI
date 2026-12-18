import { PlantDiagnosis } from '../types/plantcare';

const CACHE_KEY = 'plantcare_analysis_cache_v2';

export function computeImageHash(base64: string): string {
  let hash = 0;
  const sample = base64.length > 600 ? base64.slice(0, 300) + base64.slice(-300) : base64;
  for (let i = 0; i < sample.length; i++) {
    const char = sample.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return `hash_${Math.abs(hash)}_${base64.length}`;
}

export function getCachedAnalysis(imageHash: string): PlantDiagnosis | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const cacheMap: Record<string, PlantDiagnosis> = JSON.parse(raw);
    const cached = cacheMap[imageHash];
    if (cached && cached.imageHash === imageHash) {
      return cached;
    }
    return null;
  } catch {
    return null;
  }
}

export function setCachedAnalysis(imageHash: string, diagnosis: PlantDiagnosis) {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    const cacheMap: Record<string, PlantDiagnosis> = raw ? JSON.parse(raw) : {};
    cacheMap[imageHash] = diagnosis;
    const keys = Object.keys(cacheMap);
    if (keys.length > 25) {
      delete cacheMap[keys[0]];
    }
    localStorage.setItem(CACHE_KEY, JSON.stringify(cacheMap));
  } catch {
    // ignore storage limits
  }
}
