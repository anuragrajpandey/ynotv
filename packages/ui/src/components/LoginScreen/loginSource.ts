import type { Source } from '@elitestockstv/core';

export interface XtreamLogin {
  server: string;
  username: string;
  password: string;
}

/** Trim, add a missing scheme and drop the trailing slash. */
export function normalizeUrl(input: string): string {
  const value = input.trim();
  if (!value) return '';
  return /^[a-z][a-z0-9+.-]*:\/\//i.test(value) ? value : `http://${value}`;
}

/**
 * Providers often send one long link (get.php / player_api.php) instead of
 * three separate values. Split it so it can be pasted into the server field.
 */
export function parseXtreamInput(input: string): Partial<XtreamLogin> & { server: string } {
  const value = normalizeUrl(input);
  try {
    const url = new URL(value);
    const path = url.pathname.replace(/\/(get|player_api|xmltv)\.php$/i, '').replace(/\/+$/, '');
    return {
      server: `${url.protocol}//${url.host}${path}`,
      username: url.searchParams.get('username') ?? undefined,
      password: url.searchParams.get('password') ?? undefined,
    };
  } catch {
    return { server: value.replace(/\/+$/, '') };
  }
}

export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (url.protocol === 'http:' || url.protocol === 'https:') && !!url.hostname;
  } catch {
    return false;
  }
}

/** Private-network addresses, which need the "allow LAN sources" setting. */
export function isLanUrl(value: string): boolean {
  try {
    const host = new URL(value).hostname;
    if (host === 'localhost' || host === '127.0.0.1') return true;
    if (host.startsWith('10.') || host.startsWith('192.168.')) return true;
    if (/^172\.(1[6-9]|2\d|3[01])\./.test(host)) return true;
    return host.endsWith('.local') || host.endsWith('.lan');
  } catch {
    return false;
  }
}

/** A readable default playlist name. */
export function nameFromUrl(value: string): string {
  try {
    return new URL(value).hostname;
  } catch {
    return 'My playlist';
  }
}

export function buildSource(
  input: { type: 'xtream'; login: XtreamLogin; name?: string } | { type: 'm3u'; url: string; name: string; epgUrl: string },
  id: string,
): Source {
  const base = { id, enabled: true, live_tv_only: false, vod_only: false };
  if (input.type === 'xtream') {
    const { server, username, password } = input.login;
    return { ...base, type: 'xtream', name: input.name?.trim() || nameFromUrl(server), url: server, username, password, auto_load_epg: true };
  }
  return {
    ...base,
    type: 'm3u',
    name: input.name.trim() || nameFromUrl(input.url),
    url: input.url,
    epg_url: input.epgUrl || undefined,
    auto_load_epg: true,
  };
}
