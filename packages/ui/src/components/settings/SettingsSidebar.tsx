import type { KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import './SettingsSidebar.css';

export type SettingsTabId =
  | 'sources'
  | 'metadata'
  | 'subtitles'
  | 'strem'
  | 'nuvio'
  | 'discord'
  | 'security'
  | 'proxy'
  | 'debug'
  | 'shortcuts'
  | 'controllers'
  | 'export-import'
  | 'ui'
  | 'optimization'
  | 'navigation'
  | 'theme'
  | 'startup'
  | 'playback'
  | 'scrobbling'
  | 'simkl'
  | 'cache'
  | 'livetv'
  | 'about';

const SETTINGS_GROUPS = [
  { id: 'library', tabs: ['sources', 'livetv', 'playback', 'subtitles', 'metadata'] },
  { id: 'appearance', tabs: ['theme', 'ui', 'navigation', 'startup'] },
  { id: 'system', tabs: ['optimization', 'cache', 'export-import', 'proxy', 'security'] },
  { id: 'controls', tabs: ['shortcuts', 'controllers'] },
  { id: 'accounts', tabs: ['strem', 'nuvio', 'scrobbling', 'simkl', 'discord'] },
  { id: 'help', tabs: ['debug', 'about'] },
] as const satisfies readonly { id: string; tabs: readonly SettingsTabId[] }[];

// Literal i18n keys (settings namespace). Kept as a flat lookup so every
// translated label is greppable and stays in sync with en.json by hand.
export const SETTINGS_TAB_LABEL_KEYS = {
  sources: 'tabs.sources',
  livetv: 'tabs.livetv',
  playback: 'tabs.playback',
  metadata: 'tabs.metadata',
  subtitles: 'tabs.subtitles',
  strem: 'tabs.strem',
  nuvio: 'tabs.nuvio',
  discord: 'tabs.discord',
  theme: 'tabs.theme',
  ui: 'tabs.ui',
  optimization: 'tabs.optimization',
  navigation: 'tabs.navigation',
  startup: 'tabs.startup',
  scrobbling: 'tabs.scrobbling',
  simkl: 'tabs.simkl',
  cache: 'tabs.cache',
  security: 'tabs.security',
  proxy: 'tabs.proxy',
  debug: 'tabs.debug',
  shortcuts: 'tabs.shortcuts',
  controllers: 'tabs.controllers',
  'export-import': 'tabs.export-import',
  about: 'tabs.about',
} as const satisfies Record<SettingsTabId, `tabs.${SettingsTabId}`>;

interface SettingsSidebarProps {
  activeTab: SettingsTabId;
  onTabChange: (tab: SettingsTabId) => void;
  hasVodSource: boolean;
}

export function SettingsSidebar({
  activeTab,
  onTabChange,
  hasVodSource,
}: SettingsSidebarProps) {
  const { t } = useTranslation('settings');

  // Arrows move focus only; Enter/Space opens. Scrolling through the list
  // therefore never mounts every tab on the way past.
  const handleKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    const items = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('.settings-nav-item'));
    const current = items.indexOf(document.activeElement as HTMLButtonElement);
    if (current < 0) return;
    let next: number;
    if (e.key === 'ArrowDown') next = Math.min(current + 1, items.length - 1);
    else if (e.key === 'ArrowUp') next = Math.max(current - 1, 0);
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = items.length - 1;
    else return;
    e.preventDefault();
    e.stopPropagation();
    items[next].focus();
    items[next].scrollIntoView({ block: 'nearest' });
  };

  return (
    <nav className="settings-sidebar" onKeyDown={handleKeyDown}>
      <div className="settings-nav">
        {SETTINGS_GROUPS.map((group) => (
          <div className="settings-nav-group" key={group.id}>
            <h4 className="settings-nav-heading">{t(`groups.${group.id}`)}</h4>
            {group.tabs.map((id) => (
              <button
                key={id}
                type="button"
                className={`settings-nav-item ${activeTab === id ? 'active' : ''}`}
                aria-current={activeTab === id ? 'page' : undefined}
                data-key={id}
                onClick={() => onTabChange(id)}
              >
                {t(SETTINGS_TAB_LABEL_KEYS[id])}
              </button>
            ))}
          </div>
        ))}
      </div>
    </nav>
  );
}
