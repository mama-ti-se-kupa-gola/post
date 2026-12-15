import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';

import { Settings } from './store';

/** Re-renders every `intervalMs` while the app is in the foreground. */
export function useNow(intervalMs = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | null = setInterval(() => setNow(Date.now()), intervalMs);
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') {
        setNow(Date.now());
        if (!timer) timer = setInterval(() => setNow(Date.now()), intervalMs);
      } else if (timer) {
        clearInterval(timer);
        timer = null;
      }
    });
    return () => {
      if (timer) clearInterval(timer);
      sub.remove();
    };
  }, [intervalMs]);
  return now;
}

export function haptic(settings: Settings, kind: 'light' | 'medium' | 'success' | 'select' = 'light') {
  if (!settings.haptics || Platform.OS === 'web') return;
  try {
    if (kind === 'success') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } else if (kind === 'select') {
      Haptics.selectionAsync().catch(() => {});
    } else {
      Haptics.impactAsync(kind === 'medium' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light).catch(
        () => {},
      );
    }
  } catch {
    // Haptics unavailable.
  }
}

export const KG_PER_LB = 0.45359237;
export const ML_PER_OZ = 29.5735;

export function kgToDisplay(kg: number, unit: 'kg' | 'lb'): number {
  return unit === 'kg' ? kg : kg / KG_PER_LB;
}

export function displayToKg(v: number, unit: 'kg' | 'lb'): number {
  return unit === 'kg' ? v : v * KG_PER_LB;
}

export function formatWeight(kg: number, unit: 'kg' | 'lb'): string {
  return `${kgToDisplay(kg, unit).toFixed(1)} ${unit}`;
}

export function formatWater(ml: number, unit: 'ml' | 'oz', compact = false): string {
  if (unit === 'oz') return `${Math.round(ml / ML_PER_OZ)} oz`;
  if (compact && ml >= 1000) return `${(ml / 1000).toFixed(2).replace(/0$/, '')} L`;
  return `${Math.round(ml)} ml`;
}

export function parseNumber(text: string): number | null {
  const cleaned = text.replace(',', '.').trim();
  if (cleaned === '') return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

export function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}
