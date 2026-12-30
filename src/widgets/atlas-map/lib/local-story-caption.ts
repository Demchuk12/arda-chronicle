import type { WorldTransition } from '@entities/atlas';
import { lampsInternalVeil } from './local-lamps/timing';
import { localSceneForTransition, localStageWindow } from './local-mordor/transition';

/**
 * Concise descriptions of a successfully painted local reconstruction.
 * These are compositional beats, not exact historical times. A failed/lazy
 * stage, archive, covered cut, and the global geography act never claim
 * that an invisible event is playing.
 */
export function localStoryCaption(event: WorldTransition, phase: number): string | undefined {
  const id = localSceneForTransition(event);
  if (!id) return;
  const { reveal, departure } = localStageWindow(id);
  if (phase < reveal || phase > departure) return;
  if (id === 'smaug-local') {
    if (phase < 0.292) return 'Смоґ наближається';
    if (phase < 0.43) return 'Займаються дерев’яні квартали';
    if (phase < 0.585) return 'Місто руйнується у вогні';
    if (phase < 0.64) return 'Дракон падає в озеро';
    return 'Палі й руїни старого міста';
  }
  if (id === 'five-armies-local') {
    if (phase < 0.28) return 'Долина перед битвою';
    if (phase < 0.43) return 'Битва біля відрогів гори';
    if (phase < 0.55) return 'Торін виходить із брами';
    // Arrival in the simulation precedes the shot that actually frames Beorn.
    if (phase < 0.69) return 'Над Еребором з’являються Орли';
    if (phase < 0.71) return 'Беорн вступає в битву';
    return 'Завершення битви';
  }
  if (id === 'numenor-local') {
    if (phase < 0.3) return 'Острів перед катастрофою';
    if (phase < 0.43) return 'Буря над Нуменором';
    if (phase < 0.58) return 'Хвилі затоплюють узбережжя';
    if (phase < 0.71) return 'Міста й земля йдуть під воду';
    return 'Море поглинає острів';
  }
  if (id === 'wrath-local') {
    if (phase < 0.255) return 'Анґбанд і вершини Танґородріму';
    if (phase < 0.4) return 'Падіння Анкалаґона';
    if (phase < 0.5) return 'Обвал Танґородріму';
    return 'Руїни Анґбанда';
  }
  if (id === 'barad-dur-local') {
    if (phase < 0.35) return 'Барад-дур над Мордором';
    if (phase < 0.5) return 'Руйнування верхніх веж';
    if (phase < 0.65) return 'Падають стіни фортеці';
    return 'Пил над руїнами Барад-дура';
  }
  if (id === 'lamps-local') {
    if (lampsInternalVeil(phase) > 0.15) return;
    if (phase < 0.29) return 'Іллуїн · північний Світильник';
    if (phase < 0.445) return 'Падіння Іллуїна';
    if (phase < 0.53) return 'Ормал · південний Світильник';
    if (phase < 0.68) return 'Падіння Ормала';
    return 'Пил над зруйнованою землею';
  }
  return;
}
