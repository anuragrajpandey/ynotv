/**
 * Renames localStorage entries written under the previous app name, so saved
 * preferences (volume, pinned categories, widgets, …) survive the update.
 * Never overwrites a value that already exists under the new name.
 */
const LEGACY_PREFIX = 'ynotv';
const PREFIX = 'elitestocks';

export function migrateLegacyKeys(storage: Storage): void {
  const legacy: string[] = [];
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (key?.startsWith(LEGACY_PREFIX)) legacy.push(key);
  }
  for (const key of legacy) {
    const next = PREFIX + key.slice(LEGACY_PREFIX.length);
    try {
      const value = storage.getItem(key);
      // Remove first so a nearly full quota still has room for the rename.
      storage.removeItem(key);
      if (value !== null && storage.getItem(next) === null) {
        try {
          storage.setItem(next, value);
        } catch (e) {
          storage.setItem(key, value);
          throw e;
        }
      }
    } catch (e) {
      console.warn(`[migration] Could not rename "${key}":`, e);
    }
  }
}

if (typeof window !== 'undefined' && window.localStorage) {
  migrateLegacyKeys(window.localStorage);
}
