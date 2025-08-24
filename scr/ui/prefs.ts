// src/ui/prefs.ts
import AsyncStorage from '@react-native-async-storage/async-storage';

type SubscriptionsPreset = { preset: 'upcoming'; days: number } | null;
const KEY = 'subscriptions_preset';

export async function getSubscriptionsPreset(): Promise<SubscriptionsPreset> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return null;
  try { return JSON.parse(raw); } catch { return null; }
}

export async function setSubscriptionsPreset(val: SubscriptionsPreset) {
  if (val == null) return AsyncStorage.removeItem(KEY);
  return AsyncStorage.setItem(KEY, JSON.stringify(val));
}
