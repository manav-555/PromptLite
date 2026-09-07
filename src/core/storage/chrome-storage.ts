import { UserPreferences, DEFAULT_PREFERENCES } from '../../types/storage';

const PREFS_KEY = 'promptlite_preferences';

export async function loadPreferences(): Promise<UserPreferences> {
  try {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      const result = await chrome.storage.local.get(PREFS_KEY);
      if (result[PREFS_KEY]) {
        return { ...DEFAULT_PREFERENCES, ...result[PREFS_KEY] };
      }
    } else if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(PREFS_KEY);
      if (raw) {
        return { ...DEFAULT_PREFERENCES, ...JSON.parse(raw) };
      }
    }
  } catch (err) {
    console.warn('[PromptLite] Failed to load preferences from storage:', err);
  }
  return DEFAULT_PREFERENCES;
}

export async function savePreferences(prefs: Partial<UserPreferences>): Promise<void> {
  try {
    const current = await loadPreferences();
    const updated = { ...current, ...prefs };
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      await chrome.storage.local.set({ [PREFS_KEY]: updated });
    } else if (typeof localStorage !== 'undefined') {
      localStorage.setItem(PREFS_KEY, JSON.stringify(updated));
    }
  } catch (err) {
    console.warn('[PromptLite] Failed to save preferences to storage:', err);
  }
}
