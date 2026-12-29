import type { CameraKeyframe, GeographyState, WorldTransition } from '@entities/atlas';
import { blend, flight } from './flight';
import { localSceneForTransition, localStageWindow } from './local-mordor/transition';

/** Actual map heightfield phase at the start of the continental consequence shot.
 * The local reconstruction depicts the disaster; the wide view retraces its
 * topographic consequences, not a cut between two already-completed maps. */
const AFTERMATH: Partial<
  Record<GeographyState, { start: number; x: number; y: number; span: number; height: number }>
> = {
  trees: { start: 0.35, x: 200, y: 770, span: 4050, height: 2800 },
  beleriand: { start: 0.44, x: -160, y: 710, span: 3250, height: 2200 },
  remnants: { start: 0.2, x: 125, y: 520, span: 1780, height: 1300 },
  numenor: { start: 0.2, x: -475, y: 765, span: 1060, height: 900 },
  exile: { start: 0.3, x: 100, y: 745, span: 3450, height: 2350 },
  renewed: { start: 0.5, x: 1470, y: 850, span: 1650, height: 1150 },
};

/** The panoramic act names the actual visual consequence, without implying
 * that every historical catastrophe redraws continental borders. */
export const GEOGRAPHY_CAPTIONS: Readonly<Partial<Record<GeographyState, string>>> = {
  trees: 'Нові обриси материків',
  beleriand: 'Світ після згасання Дерев',
  remnants: 'Море поглинає Белеріанд',
  numenor: 'Острів здіймається з моря',
  exile: 'Зникнення острова · новий світ',
  renewed: 'Мордор після падіння Вежі',
};

/** Remap only when the local chapter successfully rendered. With no local
 * scene, the normal global terrain has already been visible continuously. */
export function geographyPhase(event: WorldTransition, story: number): number {
  const effect = event.localScene ? undefined : AFTERMATH[event.to];
  const { exit, clear } = localStageWindow(localSceneForTransition(event));
  if (!effect || story < exit) return story;
  // Start the consequential motion when the clouds are transparent, rather
  // than spending its first quarter under the exit veil.
  const progress = Math.max(0, Math.min(1, (story - clear) / (1 - clear)));
  return effect.start + (1 - effect.start) * progress;
}

/** Stable, almost orthographic wide framing makes changing coastline
 * positions directly comparable. Preserve portrait width; reserve enough
 * height for the relevant country on a landscape monitor. */
export function geographyFlight(
  event: WorldTransition,
  aspect: number,
  phase: number,
): CameraKeyframe {
  const original = flight(event, aspect, phase);
  const effect = event.localScene ? undefined : AFTERMATH[event.to];
  const { departure, clear } = localStageWindow(localSceneForTransition(event));
  if (!effect || phase < departure) return original;
  // Leave room below the land for the fixed caption, including on a portrait phone.
  const span = Math.max(effect.span, effect.height * aspect) * 1.1;
  const overview = {
    x: effect.x,
    y: effect.y + (span / aspect) * 0.08,
    span,
    tilt: 0.06,
    bearing: 0,
  };
  if (phase >= clear) return overview;
  return blend(original, overview, (phase - departure) / (clear - departure));
}
