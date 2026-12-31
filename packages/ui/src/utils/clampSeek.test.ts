import { describe, expect, it } from 'vitest';
import { clampSeek } from './clampSeek';

describe('clampSeek', () => {
  it('stops at the start instead of going negative', () => {
    expect(clampSeek(7 - 10)).toBe(0);
    expect(clampSeek(NaN)).toBe(0);
    expect(clampSeek(42.5)).toBe(42.5);
  });
});
