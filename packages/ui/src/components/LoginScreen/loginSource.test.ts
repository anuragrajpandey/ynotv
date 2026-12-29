import { describe, expect, it } from 'vitest';
import { buildSource, isHttpUrl, isLanUrl, normalizeUrl, parseXtreamInput } from './loginSource';

describe('login source helpers', () => {
  it('splits a full provider link', () => {
    expect(parseXtreamInput('host.tv:8080/get.php?username=a&password=b&type=m3u_plus'))
      .toEqual({ server: 'http://host.tv:8080', username: 'a', password: 'b' });
  });
  it('normalizes and validates addresses', () => {
    expect(normalizeUrl(' host.tv ')).toBe('http://host.tv');
    expect(isHttpUrl('http://host.tv')).toBe(true);
    expect(isHttpUrl('ftp://host.tv')).toBe(false);
    expect(isLanUrl('http://192.168.1.4')).toBe(true);
    expect(isLanUrl('http://host.tv')).toBe(false);
  });
  it('builds an Xtream source', () => {
    const s = buildSource({ type: 'xtream', login: { server: 'http://host.tv', username: 'a', password: 'b' } }, 'id');
    expect(s).toMatchObject({ type: 'xtream', name: 'host.tv', enabled: true });
  });
});
