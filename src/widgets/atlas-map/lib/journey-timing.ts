import type { WorldTransition } from '@entities/atlas';
import { ease } from './atmosphere';

/** Elapsed scene time excludes user pauses and time spent in a hidden tab. */
export class PlaybackClock {
  private elapsed = 0;
  private since?: number;

  constructor(now: number, running = true) {
    if (running) this.since = now;
  }

  time(now: number): number {
    return this.elapsed + (this.since === undefined ? 0 : Math.max(0, now - this.since));
  }

  pause(now: number): void {
    this.elapsed = this.time(now);
    this.since = undefined;
  }

  resume(now: number): void {
    this.since ??= now;
  }
}

export interface ChapterTiming {
  lead: number;
  action: number;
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
  const action = reverse ? 5200 : Math.round(event.seconds * 1000 * (montage ? 0.78 : 1));
  const hold = 700;
  const restore = final ? 1200 : 0;
  return { lead, action, hold, restore, total: lead + action + hold + restore };
}

export function chapterPhase(timing: ChapterTiming, elapsed: number) {
  return Math.max(0, Math.min(1, (elapsed - timing.lead) / timing.action));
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
