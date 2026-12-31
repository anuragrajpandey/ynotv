import { describe, expect, it } from 'vitest';
import { migrateLegacyKeys } from '../migrateLegacyKeys';

function memoryStorage(seed: Record<string, string>): Storage {
  const m = new Map(Object.entries(seed));
  return {
    get length() { return m.size; },
    key: (i: number) => [...m.keys()][i] ?? null,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
    clear: () => m.clear(),
  };
}

describe('migrateLegacyKeys', () => {
  it('renames old keys without overwriting new ones', () => {
    const s = memoryStorage({ ynotv_volume: '40', 'ynotv:pinnedFolders': 'old', 'elitestocks:pinnedFolders': 'new', other: '1' });
    migrateLegacyKeys(s);
    expect(s.getItem('elitestocks_volume')).toBe('40');
    expect(s.getItem('elitestocks:pinnedFolders')).toBe('new');
    expect(s.getItem('ynotv_volume')).toBeNull();
    expect(s.getItem('other')).toBe('1');
  });
});
