import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ATLAS_THEME_EVENT,
  applyAtlasTheme,
  initialAtlasTheme,
  isNightAtlasTheme,
} from './atlas-theme';

describe('atlas theme preference', () => {
  beforeEach(() => {
    localStorage.removeItem('arda-theme');
    delete document.documentElement.dataset['acTheme'];
    document.documentElement.dataset['theme'] = 'auto';
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    localStorage.removeItem('arda-theme');
    delete document.documentElement.dataset['acTheme'];
    document.documentElement.dataset['theme'] = 'auto';
  });

  it('uses the device preference when no valid explicit selection exists', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    expect(initialAtlasTheme(document)).toBe('night');
    localStorage.setItem('arda-theme', 'obsolete');
    expect(initialAtlasTheme(document)).toBe('night');
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    expect(initialAtlasTheme(document)).toBe('parchment');
  });

  it('persists only the explicit style and synchronizes the global palette and resting atlas grade', () => {
    const listener = vi.fn();
    document.addEventListener(ATLAS_THEME_EVENT, listener);
    applyAtlasTheme(document, 'night', true);
    expect(document.documentElement.dataset['acTheme']).toBe('night');
    expect(document.documentElement.dataset['theme']).toBe('dark');
    expect(localStorage.getItem('arda-theme')).toBe('night');
    expect(initialAtlasTheme(document)).toBe('night');
    expect(isNightAtlasTheme(document, false)).toBe(true);
    applyAtlasTheme(document, 'parchment', true);
    expect(document.documentElement.dataset['theme']).toBe('light');
    expect(initialAtlasTheme(document)).toBe('parchment');
    expect(isNightAtlasTheme(document, true)).toBe(false);
    expect(listener).toHaveBeenCalledTimes(2);
    document.removeEventListener(ATLAS_THEME_EVENT, listener);
  });

  it('works without writable storage and does not persist a new visitor’s default', () => {
    applyAtlasTheme(document, 'parchment');
    expect(localStorage.getItem('arda-theme')).toBeNull();
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(initialAtlasTheme(document)).toBe('parchment');
    expect(() => applyAtlasTheme(document, 'night', true)).not.toThrow();
    expect(document.documentElement.dataset['acTheme']).toBe('night');
  });
});
