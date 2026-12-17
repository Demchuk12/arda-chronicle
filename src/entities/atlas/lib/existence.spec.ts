import { battleShownAt, existsAt } from './existence';

describe('existsAt', () => {
  const baradDur = [
    { from: { era: 'SA', year: 1000 }, to: { era: 'SA', year: 3441 } },
    { from: { era: 'TA', year: 2951 }, to: { era: 'TA', year: 3019 } },
  ] as const;

  it('treats no spans as always there', () => {
    expect(existsAt(undefined, { era: 'YL', year: 1 })).toBe(true);
  });

  it('includes both ends and handles several spans', () => {
    expect(existsAt(baradDur, { era: 'SA', year: 1000 })).toBe(true);
    expect(existsAt(baradDur, { era: 'SA', year: 3441 })).toBe(true);
    expect(existsAt(baradDur, { era: 'TA', year: 1000 })).toBe(false);
    expect(existsAt(baradDur, { era: 'TA', year: 3019 })).toBe(true);
    expect(existsAt(baradDur, { era: 'TA', year: 3020 })).toBe(false);
  });

  it('keeps an open span to the end of time', () => {
    expect(existsAt([{ from: { era: 'TA', year: 2510 } }], { era: 'FO', year: 100 })).toBe(true);
  });
});

describe('battleShownAt', () => {
  const pelennor = {
    slug: 'p',
    name: 'P',
    x: 0,
    y: 0,
    side: 'start',
    date: { era: 'TA', year: 3019 },
  } as const;

  it('shows a battle from its year within its era only', () => {
    expect(battleShownAt(pelennor, { era: 'TA', year: 3018 })).toBe(false);
    expect(battleShownAt(pelennor, { era: 'TA', year: 3021 })).toBe(true);
    expect(battleShownAt(pelennor, { era: 'FO', year: 1 })).toBe(false);
  });
});
