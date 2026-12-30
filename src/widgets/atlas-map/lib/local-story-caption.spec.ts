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
      [0.2, 0.4, 0.52, 0.56, 0.63, 0.7, 0.76].map((p) => localStoryCaption(FIVE_ARMIES_BATTLE, p)),
    ).toEqual([
      'Долина перед битвою',
      'Битва біля відрогів гори',
      'Торін виходить із брами',
      'Над Еребором з’являються Орли',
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
    expect(localStoryCaption(TRANSITIONS[3], 0.5)).toBeUndefined();
  });
  it('describes the three local catastrophes before returning to geographic aftermath', () => {
    const wrath = TRANSITIONS[2],
      numenor = TRANSITIONS[4],
      mordor = TRANSITIONS[5];
    expect([0.24, 0.33, 0.43, 0.55].map((p) => localStoryCaption(wrath, p))).toEqual([
      'Анґбанд і вершини Танґородріму',
      'Падіння Анкалаґона',
      'Обвал Танґородріму',
      'Руїни Анґбанда',
    ]);
    expect(localStoryCaption(wrath, 0.64)).toBeUndefined();
    expect([0.24, 0.4, 0.48, 0.65, 0.74].map((p) => localStoryCaption(numenor, p))).toEqual([
      'Острів перед катастрофою',
      'Буря над Нуменором',
      'Хвилі затоплюють узбережжя',
      'Міста й земля йдуть під воду',
      'Море поглинає острів',
    ]);
    expect(localStoryCaption(numenor, 0.8)).toBeUndefined();
    expect([0.24, 0.4, 0.57, 0.72].map((p) => localStoryCaption(mordor, p))).toEqual([
      'Барад-дур над Мордором',
      'Руйнування верхніх веж',
      'Падають стіни фортеці',
      'Пил над руїнами Барад-дура',
    ]);
    expect(localStoryCaption(mordor, 0.8)).toBeUndefined();
  });
});
