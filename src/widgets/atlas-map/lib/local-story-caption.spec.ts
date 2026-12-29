import { describe, expect, it } from 'vitest';
import { FIVE_ARMIES_BATTLE, SMAUG_ATTACK, TRANSITIONS } from '@entities/atlas';
import { localStoryCaption } from './local-story-caption';

describe('local story captions', () => {
  it('describes the Smaug story in order only inside the revealed stage', () => {
    expect([0.19, 0.32, 0.48, 0.61, 0.76].map((p) => localStoryCaption(SMAUG_ATTACK, p))).toEqual([
      'Смоґ наближається',
      'Займаються дерев’яні квартали',
      'Місто руйнується у вогні',
      'Дракон падає в озеро',
      'Палі й руїни старого міста',
    ]);
    expect(localStoryCaption(SMAUG_ATTACK, 0.15)).toBeUndefined();
    expect(localStoryCaption(SMAUG_ATTACK, 0.84)).toBeUndefined();
  });

  it('names the movement of the Five Armies without changing the historical date', () => {
    expect(
      [0.2, 0.4, 0.52, 0.59, 0.68, 0.76].map((p) => localStoryCaption(FIVE_ARMIES_BATTLE, p)),
    ).toEqual([
      'Долина перед битвою',
      'Битва біля відрогів гори',
      'Торін виходить із брами',
      'Над Еребором з’являються Орли',
      'Беорн вступає в битву',
      'Завершення битви',
    ]);
    expect(localStoryCaption(FIVE_ARMIES_BATTLE, 0.88)).toBeUndefined();
  });

  it('names distinct lamp sites but does not name a scene through the internal cut', () => {
    const lamps = TRANSITIONS[0];
    expect(localStoryCaption(lamps, 0.25)).toBe('Іллуїн · північний Світильник');
    expect(localStoryCaption(lamps, 0.4)).toBe('Падіння Іллуїна');
    expect(localStoryCaption(lamps, 0.47)).toBeUndefined();
    expect(localStoryCaption(lamps, 0.52)).toBe('Ормал · південний Світильник');
    expect(localStoryCaption(lamps, 0.59)).toBe('Падіння Ормала');
    expect(localStoryCaption(lamps, 0.74)).toBe('Пил над зруйнованою землею');
    expect(localStoryCaption(TRANSITIONS[2], 0.5)).toBeUndefined();
  });
});
