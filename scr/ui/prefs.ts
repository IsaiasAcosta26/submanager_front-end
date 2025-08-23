// src/ui/prefs.ts
import AsyncStorage from '@react-native-async-storage/async-storage';

export type SubscriptionsPreset = { preset?: 'upcoming'; days?: number } | null;

const KEY = 'subscriptions_preset';

export async function getSubscriptionsPreset(): Promise<SubscriptionsPreset> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      const days = typeof parsed.days === 'number' && parsed.days > 0 ? parsed.days : undefined;
      const preset = parsed.preset === 'upcoming' ? 'upcoming' : undefined;
      return { preset, days };
    }
    return null;
  } catch {
    return null;
  }
}

export async function setSubscriptionsPreset(value: SubscriptionsPreset): Promise<SubscriptionsPreset> {
  try {
    if (!value || !value.preset) {
      await AsyncStorage.removeItem(KEY);
      return null;
    } else {
      const clean = { preset: 'upcoming' as const, days: value.days && value.days > 0 ? value.days : 14 };
      await AsyncStorage.setItem(KEY, JSON.stringify(clean));
      return clean;
    }
  } catch {
    return value;
  }
}
