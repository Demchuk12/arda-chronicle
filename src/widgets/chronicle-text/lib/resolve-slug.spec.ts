import { resolveSlug } from './resolve-slug';

describe('resolveSlug', () => {
  it('resolves an era', () => {
    expect(resolveSlug('first-age')).toEqual({
      label: 'Перша епоха',
      original: 'First Age',
      route: ['/epokhy', 'first-age'],
    });
  });

  it('resolves a place', () => {
    expect(resolveSlug('shire')).toEqual({
      label: 'Гобітанія',
      original: 'The Shire',
      route: ['/mistsia', 'shire'],
    });
  });

  it('resolves a battle', () => {
    expect(resolveSlug('gladden-fields')).toEqual({
      label: 'Ірисні поля',
      original: 'Disaster of the Gladden Fields',
      route: ['/bytvy', 'gladden-fields'],
    });
  });

  it('routes a battle marker to its place', () => {
    expect(resolveSlug('fords-of-isen-battle')).toEqual({
      label: 'Броди Ізену',
      original: 'Battles of the Fords of Isen',
      route: ['/mistsia', 'fords-of-isen'],
    });
  });

  it('resolves a figure', () => {
    expect(resolveSlug('frodo')).toEqual({
      label: 'Фродо Торбин',
      original: 'Frodo Baggins',
      route: ['/postati', 'frodo'],
    });
  });

  it('resolves an artifact', () => {
    expect(resolveSlug('one-ring')).toEqual({
      label: 'Єдиний Перстень',
      original: 'The One Ring',
      route: ['/artefakty', 'one-ring'],
    });
  });

  it('prefers the battle route when an event has both a battle and a place', () => {
    expect(resolveSlug('event-gladden-fields')).toEqual({
      label: 'Загибель Ісілдура на Ірисних полях',
      original: 'Disaster of the Gladden Fields',
      route: ['/bytvy', 'gladden-fields'],
    });
  });

  it('routes an event to its place when it has no battle', () => {
    expect(resolveSlug('event-ring-forged')).toEqual({
      label: 'Викування Єдиного Персня',
      original: 'Forging of the One Ring',
      route: ['/mistsia', 'orodruin'],
    });
  });

  it('returns a null route for an event without a battle or place', () => {
    expect(resolveSlug('event-numenor-settled')).toEqual({
      label: 'Едайн прибувають до Нуменору',
      original: 'Settlement of Númenor',
      route: null,
    });
  });

  it('returns undefined for an unknown slug', () => {
    expect(resolveSlug('unknown-slug')).toBeUndefined();
  });
});
