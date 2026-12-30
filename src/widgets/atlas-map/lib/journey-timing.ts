import type { WorldTransition } from '@entities/atlas';
import { ease } from './atmosphere';
import { localStageWindow, localSceneForTransition } from './local-mordor/transition';
import { LAMPS_STORY_CHECKPOINTS } from './local-lamps/timing';
import { WRATH_IMPACT_CHECKPOINT } from './local-wrath/timing';
import { NUMENOR_DOWNFALL_CHECKPOINTS } from './local-numenor/timing';

/** A long driver/main-thread stall is not an intentional jump in the story. Healthy frames
 * retain their real duration; only excess time above this gap is eligible for absorption. */
export const MAX_VISUAL_STEP = 120;

/** Visual playhead: sample it only for frames that are actually going to be rendered.
 * A chapter can absorb a bounded amount of stalled time, so slow hardware does not make
 * the movie run indefinitely. Pausing never advances past the last painted frame. */
export class PlaybackClock {
  private elapsed = 0;
  private since?: number;
  private absorbed = 0;

  constructor(
    now: number,
    running = true,
    private readonly slowdownBudget = 2400,
  ) {
    if (running) this.since = now;
  }

  advance(now: number, checkpoints: readonly number[] = []): number {
    if (this.since === undefined) return this.elapsed;
    const gap = Math.max(0, now - this.since);
    this.since = Math.max(now, this.since);
    const room = Math.max(0, this.slowdownBudget - this.absorbed);
    const dropped = Math.min(room, Math.max(0, gap - MAX_VISUAL_STEP));
    let next = this.elapsed + gap - dropped;
    this.absorbed += dropped;
    // Never miss an opaque archival cut, a completed disaster, or the terminal pose.
    // Checkpoint overshoot is at most one rendered frame and counts toward the stall budget.
    const checkpoint = checkpoints.find((value) => value > this.elapsed && value <= next);
    if (checkpoint !== undefined) {
      this.absorbed += next - checkpoint;
      next = checkpoint;
    }
    this.elapsed = next;
    return next;
  }

  pause(): void {
    this.since = undefined;
  }

  resume(now: number): void {
    this.since ??= now;
  }
}

/** Continuous shader time across chapter boundaries and the resting atlas. It advances
 * only with visible pictures, not loading, user pauses, a hidden tab, or idle map time. */
export class AmbientClock {
  private seconds = 0;
  private restingSince?: number;

  beginChapter(): number {
    this.restingSince = undefined;
    return this.seconds;
  }

  chapter(start: number, elapsed: number): number {
    this.seconds = start + elapsed / 1000;
    return this.seconds;
  }

  rest(now: number): number {
    if (this.restingSince !== undefined)
      this.seconds += Math.min(MAX_VISUAL_STEP, Math.max(0, now - this.restingSince)) / 1000;
    this.restingSince = now;
    return this.seconds;
  }

  pause(): void {
    this.restingSince = undefined;
  }

  reset(): void {
    this.seconds = 0;
    this.pause();
  }
}

export interface ChapterTiming {
  lead: number;
  action: number;
  baseAction: number;
  geographyAt: number;
  hold: number;
  restore: number;
  total: number;
}

export function chapterTiming(
  event: WorldTransition,
  montage: boolean,
  reverse: boolean,
  final: boolean,
): ChapterTiming {
  const lead = montage ? 850 : 1300;
  // Give disasters their distinctive timing, instead of squeezing every event into 5.5 seconds.
  // Archival views need less time: no destruction is replayed in reverse.
  const baseAction = reverse ? 5200 : Math.round(event.seconds * 1000 * (montage ? 0.78 : 1));
  // Local beats retain their authored time. The actual continental terrain needs a
  // separate visible movement after the close-up, not the last 16% of the local clock.
  const geographyAt =
    reverse || event.localScene ? 1 : localStageWindow(localSceneForTransition(event)).exit;
  const geographyDuration = reverse ? 0 : montage ? 4500 : 6500;
  const action =
    reverse || event.localScene
      ? baseAction
      : Math.max(baseAction, Math.round(baseAction * geographyAt + geographyDuration));
  const hold = 700;
  const restore = final ? 1200 : 0;
  return {
    lead,
    action,
    baseAction,
    geographyAt,
    hold,
    restore,
    total: lead + action + hold + restore,
  };
}

/** The camera/terrain must actually paint these poses even on a slow frame. */
export function chapterCheckpoints(
  timing: ChapterTiming,
  reverse: boolean,
  event?: WorldTransition,
): readonly number[] {
  const sceneId = localSceneForTransition(event);
  const window = localStageWindow(sceneId);
  return [
    timing.lead,
    ...(reverse ? [timing.lead + timing.action / 2] : []),
    ...(!reverse && sceneId
      ? [
          window.approach,
          window.enter,
          // The new island needs visible submerged, emerging, and dry-land
          // poses even when a slow GPU leaps through most of its chapter.
          ...(sceneId === 'numenor-rise-local' ? [window.reveal, 0.48, 0.72] : []),
          // The destruction must also be visible before the wide geography
          // retraces it, even if the stalled clock crosses the entire local cut.
          ...(sceneId === 'numenor-local' ? NUMENOR_DOWNFALL_CHECKPOINTS : []),
          // The two luminous crowns drain separately. Paint their mingled
          // light, advancing shadow, fading crowns and extinguished state.
          ...(sceneId === 'two-trees-local' ? [window.reveal, 0.46, 0.56, 0.65, 0.72] : []),
          // The covered entry alone is not a visible reconstruction. Even a
          // severely stalled GPU must paint establishment, failure, contact,
          // and aftermath before returning to the continental scene.
          ...(sceneId === 'wrath-local'
            ? [window.reveal, 0.36, WRATH_IMPACT_CHECKPOINT, 0.45, 0.55, window.departure]
            : []),
          ...(sceneId === 'barad-dur-local'
            ? [window.reveal, 0.45, 0.6, 0.7, window.departure]
            : []),
          // A second optical cut separates two distant Lamp sites. Paint
          // both impacts and the fully covered edit even on a slow GPU.
          ...(sceneId === 'lamps-local' ? LAMPS_STORY_CHECKPOINTS : []),
          // Distinguish the intact town, attack passes, fall into the lake and aftermath.
          ...(sceneId === 'smaug-local'
            ? [window.reveal, 0.31, 0.43, 0.55, 0.6, 0.64, 0.68, 0.76, window.departure]
            : []),
          // Distinct valley, gate sortie, Eagles and aftermath beats.
          ...(sceneId === 'five-armies-local'
            ? [window.reveal, 0.28, 0.4, 0.52, 0.56, 0.63, 0.7, 0.76, window.departure]
            : []),
          window.exit,
        ].map((phase) => phaseTime(timing, phase))
      : []),
    // After Angband's local prologue, do not jump from the covered cut
    // straight to the final shore on an overloaded renderer.
    ...(!reverse && sceneId
      ? [
          window.clear,
          window.clear + (1 - window.clear) / 2,
          window.clear + (1 - window.clear) * 0.8,
        ].map((phase) => phaseTime(timing, phase))
      : []),
    timing.lead + timing.action,
    ...(timing.restore ? [timing.total - timing.restore] : []),
    timing.total,
  ];
}

/** Normal-paced hardware keeps the authored duration. At worst, stalled visuals extend
 * a chapter by 18%, capped at 2.4s, plus one-frame overshoots at explicit checkpoints. */
export function chapterSlowdownBudget(timing: ChapterTiming): number {
  return Math.min(2400, timing.total * 0.18);
}

function phaseTime(timing: ChapterTiming, phase: number) {
  const split = timing.baseAction * timing.geographyAt;
  if (phase <= timing.geographyAt || timing.geographyAt >= 1)
    return timing.lead + timing.baseAction * phase;
  return (
    timing.lead +
    split +
    ((phase - timing.geographyAt) / (1 - timing.geographyAt)) * (timing.action - split)
  );
}

export function chapterPhase(timing: ChapterTiming, elapsed: number) {
  const actionTime = Math.max(0, Math.min(timing.action, elapsed - timing.lead));
  const split = timing.baseAction * timing.geographyAt;
  if (actionTime <= split || timing.geographyAt >= 1) return actionTime / timing.baseAction;
  return (
    timing.geographyAt + ((actionTime - split) / (timing.action - split)) * (1 - timing.geographyAt)
  );
}

export function returnPhase(timing: ChapterTiming, elapsed: number) {
  if (!timing.restore) return 0;
  return Math.max(0, Math.min(1, (elapsed - timing.total + timing.restore) / timing.restore));
}

/** Archival reverse passage: a still after-view, a fully covered cut, then a still before-view. */
export function archivePhase(phase: number): { before: boolean; veil: number } {
  return {
    before: phase >= 0.5,
    veil: ease(0.34, 0.5, phase) * (1 - ease(0.5, 0.66, phase)),
  };
}
