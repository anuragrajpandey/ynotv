import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { XtreamClient, parseM3U } from '@elitestockstv/local-adapter';
import type { Source } from '@elitestockstv/core';
import { db } from '../../db';
import { syncSource, syncVodForSource } from '../../db/sync';
import { useSourceVersion } from '../../contexts/SourceVersionContext';
import { useSettingsStore } from '../../stores/settingsStore';
import { useToastStore } from '../../stores/toastStore';
import { useSetChannelSyncing, useSetSyncStatusMessage, useSetVodSyncing } from '../../stores/uiStore';
import i18n, { translateNativeError } from '../../i18n';
import brandLogo from '../../assets/brand-mark.png';
import { buildSource, isHttpUrl, isLanUrl, normalizeUrl, parseXtreamInput } from './loginSource';
import './LoginScreen.css';

type Mode = 'xtream' | 'm3u';

/** Programme widths for the guide-grid backdrop (flex weights, one row per channel). */
const GUIDE_ROWS = [
  [3, 2, 4, 2, 3], [2, 5, 2, 3, 2], [4, 2, 2, 4, 2], [2, 3, 5, 2, 2], [3, 4, 2, 2, 3],
  [5, 2, 3, 2, 2], [2, 2, 4, 3, 3], [3, 3, 2, 5, 1], [2, 4, 3, 2, 3],
];

export function LoginScreen({ onClose }: { onClose: () => void }) {
  const [mode, setMode] = useState<Mode>('xtream');
  const [server, setServer] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [playlistName, setPlaylistName] = useState('');
  const [playlistUrl, setPlaylistUrl] = useState('');
  const [epgUrl, setEpgUrl] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const firstField = useRef<HTMLInputElement>(null);
  const cancelled = useRef(false);
  const { incrementVersion } = useSourceVersion();
  const setChannelSyncing = useSetChannelSyncing();
  const setVodSyncing = useSetVodSyncing();
  const setSyncStatusMessage = useSetSyncStatusMessage();

  useEffect(() => {
    firstField.current?.focus();
  }, [mode]);

  // Choosing a title-bar destination (Settings, Movies, …) dismisses this
  // screen; minimise / maximise / close keep it.
  useEffect(() => {
    const onDocumentClick = (e: MouseEvent) => {
      const button = (e.target as Element | null)?.closest('.title-bar button');
      if (button && !button.closest('.window-controls')) onClose();
    };
    document.addEventListener('click', onDocumentClick);
    return () => document.removeEventListener('click', onDocumentClick);
  }, [onClose]);

  const close = () => {
    cancelled.current = true;
    onClose();
  };

  // Keep global player shortcuts from reacting while this screen has focus.
  const handleKeyDown = (e: KeyboardEvent) => {
    e.stopPropagation();
    if (e.key === 'Escape') close();
  };

  const switchMode = (next: Mode) => {
    setMode(next);
    setError(null);
  };

  const applyServerInput = () => {
    if (!server.trim()) return;
    const parsed = parseXtreamInput(server);
    setServer(parsed.server);
    if (parsed.username) setUsername(parsed.username);
    if (parsed.password) setPassword(parsed.password);
  };

  /** Load channels (and movies/series) without blocking the UI. */
  async function syncInBackground(source: Source) {
    const toast = useToastStore.getState().addToast;
    try {
      setChannelSyncing(true);
      const live = await syncSource(source, (msg) => setSyncStatusMessage(`${source.name}: ${msg}`));
      setChannelSyncing(false);
      if (!live.success) {
        toast(i18n.t('settings:sources.syncFailedToast', { name: source.name, error: translateNativeError(live.error) || live.error }), 'error');
      }
      incrementVersion();
      if (source.type === 'xtream') {
        setVodSyncing(true);
        const vod = await syncVodForSource(source);
        if (!vod.success) {
          toast(i18n.t('settings:sources.vodSyncFailedToast', { name: source.name, error: translateNativeError(vod.error) || vod.error }), 'error');
        }
        incrementVersion();
      }
    } catch (err) {
      console.error('[LoginScreen] Sync failed:', err);
      toast(err instanceof Error ? err.message : String(err), 'error');
    } finally {
      setChannelSyncing(false);
      setVodSyncing(false);
      setSyncStatusMessage(null);
    }
  }

  async function save(source: Source) {
    const result = await window.storage!.saveSource(source);
    if (result.error) throw new Error(translateNativeError(result.error) || result.error);
  }

  /** Local playlist files are parsed once and written straight to the database. */
  async function importFile(picked: File) {
    const content = await picked.text();
    const id = crypto.randomUUID();
    const parsed = parseM3U(content, id);
    if (parsed.channels.length === 0) throw new Error(i18n.t('settings:login.errEmptyFile'));

    const name = playlistName.trim() || picked.name.replace(/\.[^.]+$/, '');
    const source: Source = {
      ...buildSource({ type: 'm3u', url: `imported:${name}`, name, epgUrl: epgUrl.trim() || parsed.epgUrl || '' }, id),
      url: `imported:${name}`,
    };
    await db.transaction('rw', [db.channels, db.categories, db.sourcesMeta], async () => {
      await db.channels.bulkPut(parsed.channels as any[]);
      if (parsed.categories.length > 0) await db.categories.bulkPut(parsed.categories);
      await db.sourcesMeta.put({
        source_id: id,
        epg_url: parsed.epgUrl ?? undefined,
        last_synced: new Date(),
        channel_count: parsed.channels.length,
        category_count: parsed.categories.length,
      });
    });
    await save(source);
    incrementVersion();
  }

  function assertAllowed(url: string) {
    if (!isHttpUrl(url)) throw new Error(i18n.t('settings:login.errAddress'));
    if (isLanUrl(url) && useSettingsStore.getState().allowLanSources !== true) {
      throw new Error(i18n.t('settings:sources.errLanSources'));
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError(null);
    if (!playlistName.trim()) {
      setError(i18n.t('settings:login.errName'));
      firstField.current?.focus();
      return;
    }
    setBusy(true);
    cancelled.current = false;
    try {
      if (mode === 'xtream') {
        const parsed = parseXtreamInput(server);
        const login = {
          server: parsed.server,
          username: (parsed.username ?? username).trim(),
          password: (parsed.password ?? password).trim(),
        };
        if (!login.server || !login.username || !login.password) {
          throw new Error(i18n.t('settings:login.errXtreamFields'));
        }
        assertAllowed(login.server);
        const client = new XtreamClient({ baseUrl: login.server, username: login.username, password: login.password }, 'test');
        const test = await client.testConnection();
        if (cancelled.current) return;
        if (!test.success) throw new Error(translateNativeError(test.error) || test.error || i18n.t('settings:login.errSignIn'));
        const source = buildSource({ type: 'xtream', login, name: playlistName }, crypto.randomUUID());
        await save(source);
        onClose();
        void syncInBackground(source);
      } else if (file) {
        await importFile(file);
        onClose();
      } else {
        const url = normalizeUrl(playlistUrl);
        if (!url) throw new Error(i18n.t('settings:login.errPlaylist'));
        assertAllowed(url);
        const source = buildSource({ type: 'm3u', url, name: playlistName, epgUrl: normalizeUrl(epgUrl) }, crypto.randomUUID());
        await save(source);
        onClose();
        void syncInBackground(source);
      }
    } catch (err) {
      if (!cancelled.current) setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  const insecure = /^http:\/\//i.test(normalizeUrl(mode === 'xtream' ? server : playlistUrl));

  return (
    <div className="login-screen" role="dialog" aria-modal="true" aria-labelledby="login-title" tabIndex={-1} onKeyDown={handleKeyDown}>
      <div className="login-guide" aria-hidden="true">
        {GUIDE_ROWS.map((row, r) => (
          <div className="login-guide-row" key={r}>
            {row.map((weight, c) => (
              <span key={c} style={{ flexGrow: weight }} className={(r * 2 + c) % 7 === 3 ? 'on-now' : undefined} />
            ))}
          </div>
        ))}
      </div>

      <header className="login-header">
        <img src={brandLogo} alt="" />
        <span className="login-brand">EliteStocks TV</span>
        <button type="button" className="login-close" onClick={close}>
          {i18n.t('settings:login.skip')}
          <span aria-hidden="true">✕</span>
        </button>
      </header>

      <div className="login-body">
        <section className="login-intro">
          <h1>{i18n.t('settings:login.headline')}</h1>
          <p>{i18n.t('settings:login.intro')}</p>
          <ul>
            <li><strong>{i18n.t('settings:login.liveTitle')}</strong>{i18n.t('settings:login.liveText')}</li>
            <li><strong>{i18n.t('settings:login.vodTitle')}</strong>{i18n.t('settings:login.vodText')}</li>
            <li><strong>{i18n.t('settings:login.screenTitle')}</strong>{i18n.t('settings:login.screenText')}</li>
          </ul>
        </section>

        <form className="login-card" onSubmit={handleSubmit} noValidate>
          <img src={brandLogo} alt="" className="login-card-logo" />
          <h2 id="login-title">{i18n.t('settings:login.title')}</h2>
          <p className="login-card-sub">
            {mode === 'xtream' ? i18n.t('settings:login.xtreamSub') : i18n.t('settings:login.m3uSub')}
          </p>

          <label>
            {i18n.t('settings:login.sourceName')}
            <input ref={firstField} value={playlistName} onChange={(e) => setPlaylistName(e.target.value)}
              placeholder="My TV" spellCheck={false} />
          </label>

          {mode === 'xtream' ? (
            <>
              <label>
                {i18n.t('settings:login.server')}
                <input value={server} onChange={(e) => setServer(e.target.value)} onBlur={applyServerInput}
                  placeholder="http://example.com:8080" autoComplete="url" spellCheck={false} />
              </label>
              <label>
                {i18n.t('settings:login.username')}
                <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" spellCheck={false} />
              </label>
              <label>
                {i18n.t('settings:login.password')}
                <span className="login-password">
                  <input type={showPassword ? 'text' : 'password'} value={password}
                    onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
                  <button type="button" onClick={() => setShowPassword((v) => !v)}>
                    {showPassword ? i18n.t('settings:login.hide') : i18n.t('settings:login.show')}
                  </button>
                </span>
              </label>
            </>
          ) : (
            <>
              <label>
                {i18n.t('settings:login.playlistUrl')}
                <input value={playlistUrl} disabled={!!file} onChange={(e) => setPlaylistUrl(e.target.value)}
                  placeholder="http://example.com/playlist.m3u" spellCheck={false} />
              </label>
              <label className="login-file">
                {i18n.t('settings:login.orFile')}
                <input type="file" accept=".m3u,.m3u8" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
              </label>
              <label>
                {i18n.t('settings:login.epgUrl')}
                <input value={epgUrl} onChange={(e) => setEpgUrl(e.target.value)} spellCheck={false} />
              </label>
            </>
          )}

          {error && <p className="login-error" role="alert">{error}</p>}

          <button type="submit" className="login-primary" disabled={busy}>
            {busy ? i18n.t('settings:login.connecting') : i18n.t('settings:login.submit')}
          </button>
          <button type="button" className="login-secondary" disabled={busy}
            onClick={() => switchMode(mode === 'xtream' ? 'm3u' : 'xtream')}>
            {mode === 'xtream' ? i18n.t('settings:login.useM3u') : i18n.t('settings:login.useXtream')}
          </button>

          {insecure && !file && <p className="login-note">{i18n.t('settings:login.insecure')}</p>}
        </form>
      </div>
    </div>
  );
}
