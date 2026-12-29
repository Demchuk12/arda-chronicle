export type AtlasTheme = 'parchment' | 'night';

const THEME_KEY = 'arda-theme';
export const ATLAS_THEME_EVENT = 'arda-theme-change';

/** Prefer a saved explicit choice; a new visitor inherits their device's preference. */
export function initialAtlasTheme(document: Document): AtlasTheme {
  const browser = document.defaultView;
  try {
    const saved = browser?.localStorage.getItem(THEME_KEY);
    if (saved === 'parchment' || saved === 'night') return saved;
  } catch {
    // Storage may be blocked by privacy settings. Theme selection still works in memory.
  }
  return browser?.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'night' : 'parchment';
}

/** Apply only UI palette tokens. This does not touch the atlas date, terrain or scene renderer. */
export function applyAtlasTheme(document: Document, theme: AtlasTheme, persist = false): void {
  document.documentElement.dataset['acTheme'] = theme;
  // Vadem's native semantic color-scheme uses the global data-theme attribute.
  document.documentElement.dataset['theme'] = theme === 'night' ? 'dark' : 'light';
  document.dispatchEvent(new Event(ATLAS_THEME_EVENT));
  if (!persist) return;
  try {
    document.defaultView?.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // An explicit choice remains active until the page is closed even without storage.
  }
}

/** The resting relief may reuse its existing night grade. Historical scenes retain
 * their authored rendering and the pre-existing system preference behavior. */
export function isNightAtlasTheme(document: Document, systemDark: boolean): boolean {
  const theme = document.documentElement.dataset['acTheme'];
  return theme === 'night' || (theme !== 'parchment' && systemDark);
}
