import {
  journeyChapters,
  type AtlasReplayId,
  geographyAt,
  type CameraKeyframe,
  type WorldTransition,
} from '@entities/atlas';
import { ATLAS_THEME_EVENT, formatShort, type ArdaDate } from '@shared/lib';
import { ease } from './atmosphere';
import { blend, flight } from './flight';
import { GEOGRAPHY_CAPTIONS, geographyFlight } from './geography-act';
import { localStoryCaption } from './local-story-caption';
import {
  AmbientClock,
  archivePhase,
  chapterCheckpoints,
  chapterPhase,
  chapterSlowdownBudget,
  chapterTiming,
  PlaybackClock,
  returnPhase,
} from './journey-timing';
import type { Relief } from './relief';
import {
  historicalDate,
  terrainKey,
  transitionTerrainKeys,
  type TerrainState,
} from './state-dates';
export { historicalDate } from './state-dates';

export interface SceneCaption {
  title: string;
  date: string;
  target: string;
  chapter: number;
  chapters: number;
  progress: number;
  reverse: boolean;
  archiveBefore: boolean;
  geography?: string;
  storyBeat?: string;
  loading: boolean;
  paused: boolean;
}

/**
 * A long montage keeps its beginning and destination, then the two great changes of the
 * world in preference to less pivotal intermediate chapters. Preserve travel order.
 */
export function highlights(events: readonly WorldTransition[]) {
  if (events.length <= 4) return events;
  const chosen = new Set([events[0], events[events.length - 1]]);
  for (const state of ['remnants', 'exile', 'renewed', 'trees', 'beleriand', 'numenor']) {
    const event = events.find((item) => item.to === state);
    if (event) chosen.add(event);
    if (chosen.size === 4) break;
  }
  return events.filter((event) => chosen.has(event));
}

// Keep the loader contract explicit: visible terrain upgrades an existing look-ahead request.
type JourneyRelief = Relief & {
  load(state: TerrainState, priority?: 'visible' | 'lookahead'): ReturnType<Relief['load']>;
  trim?(keep: readonly TerrainState[]): void;
  cancelPreparation?(): void;
  resetFrameCadence?(): void;
};

export class Journey {
  private frame = 0;
  private ambientTimer = 0;
  private generation = 0;
  private current?: CameraKeyframe;
  private displayed?: TerrainState;
  private draw?: () => void;
  private playing = false;
  private manualPause = false;
  private clock?: PlaybackClock;
  private readonly ambient = new AmbientClock();
  private scene: SceneCaption | null = null;
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)');
  private readonly dark = matchMedia('(prefers-color-scheme: dark)');

  constructor(
    private readonly relief: JourneyRelief,
    private readonly view: () => CameraKeyframe,
    private readonly aspect: () => number,
    private readonly caption: (value: SceneCaption | null) => void,
    private readonly ready: (value: boolean) => void,
    private readonly failed: (error: unknown) => void,
  ) {
    document.addEventListener('visibilitychange', this.visibility);
    this.reduced.addEventListener('change', this.motion);
    this.dark.addEventListener('change', this.redraw);
    document.addEventListener(ATLAS_THEME_EVENT, this.redraw);
  }

  private emitCaption(value: SceneCaption | null): void {
    this.scene = value;
    this.caption(value);
  }

  private readonly visibility = () => {
    const now = performance.now();
    if (document.hidden) {
      this.clock?.pause();
      this.ambient.pause();
      this.relief.resetFrameCadence?.();
      this.cancelDraw();
    } else {
      this.ambient.pause();
      this.relief.resetFrameCadence?.();
      if (!this.manualPause && !this.scene?.loading) this.clock?.resume(now);
      this.redraw();
    }
  };

  private readonly motion = () => {
    if (this.reduced.matches) {
      this.ambient.reset();
      this.skip();
    } else {
      this.ambient.pause();
    }
    this.relief.resetFrameCadence?.();
    this.redraw();
  };

  private cancelDraw(): void {
    cancelAnimationFrame(this.frame);
    clearTimeout(this.ambientTimer);
    this.frame = this.ambientTimer = 0;
  }

  /** Explicit invalidations (camera, terrain, theme, viewport) must paint on
   * the next available frame, even when the ambient animation is disabled. */
  readonly redraw = () => {
    clearTimeout(this.ambientTimer);
    this.ambientTimer = 0;
    if (document.hidden || !this.draw) {
      this.cancelDraw();
      return;
    }
    // Its callback reads the latest camera and draw function, so further
    // invalidations should not cancel an already scheduled presentation.
    if (!this.frame)
      this.frame = requestAnimationFrame(() => {
        this.frame = 0;
        this.draw?.();
      });
  };

  /** Resting water and clouds have a 65 ms render cadence. Waiting for each
   * due paint avoids polling and discarding RAFs at the display refresh rate;
   * an interaction, a completed tile or a theme change preempts the wait. */
  private scheduleAmbient(paintedAt: number): void {
    if (document.hidden || this.reduced.matches || !this.relief.ambientMotion) return;
    const delay = Math.max(0, paintedAt + 65 - performance.now());
    if (!delay) {
      this.redraw();
      return;
    }
    this.ambientTimer = window.setTimeout(() => {
      this.ambientTimer = 0;
      this.redraw();
    }, delay);
  }

  private finish?: () => void;

  skip(): void {
    if (this.playing) this.finish?.();
  }

  togglePlayback(): void {
    if (!this.playing || !this.clock || !this.scene || this.scene.loading) return;
    this.manualPause = !this.manualPause;
    this.relief.resetFrameCadence?.();
    if (this.manualPause) this.clock.pause();
    else if (!document.hidden) this.clock.resume(performance.now());
    this.emitCaption({ ...this.scene, paused: this.manualPause });
    this.redraw();
  }

  /** Stop pending and ambient renders while the user reads the engraved map. */
  pause(): void {
    this.generation++;
    this.relief.cancelPreparation?.();
    this.relief.resetFrameCadence?.();
    this.ambient.pause();
    this.playing = false;
    this.manualPause = false;
    this.clock = undefined;
    this.draw = undefined;
    this.finish = undefined;
    this.cancelDraw();
    this.emitCaption(null);
    this.ready(false);
  }

  show(
    date: ArdaDate,
    origin: ArdaDate | undefined,
    visible: ReadonlySet<string>,
    visibleAt: (date: ArdaDate) => ReadonlySet<string>,
    replay?: AtlasReplayId,
  ): void {
    const id = ++this.generation;
    this.relief.cancelPreparation?.();
    this.relief.resetFrameCadence?.();
    this.ambient.pause();
    const { events: crossed, reverse } = journeyChapters(origin ?? date, date, replay);
    const events = highlights(crossed);
    const state = geographyAt(date);
    const targetTerrain = terrainKey(state, date);
    const start = this.current ?? this.view();
    this.draw = undefined;
    this.clock = undefined;
    this.manualPause = false;
    this.cancelDraw();
    this.playing = events.length > 0 && !this.reduced.matches;
    this.emitCaption(null);
    if (!this.playing && this.displayed !== targetTerrain) this.ready(false);

    const current = () => id === this.generation;
    const fail = (error: unknown) => {
      if (!current()) return;
      this.playing = false;
      this.clock = undefined;
      this.draw = undefined;
      this.cancelDraw();
      this.emitCaption(null);
      this.ready(false);
      this.failed(error);
    };
    const guarded = (render: () => void) => () => {
      try {
        render();
      } catch (error) {
        fail(error);
      }
    };
    // Look-ahead failures must not strand the caption or become unhandled rejections.
    const lookAhead = (geography: TerrainState) => {
      void this.relief.load(geography, 'lookahead').catch(() => undefined);
    };
    let settling = false;
    const settle = async () => {
      if (settling || !current()) return;
      settling = true;
      this.relief.cancelPreparation?.();
      this.relief.resetFrameCadence?.();
      this.ambient.pause();
      this.playing = false;
      this.manualPause = false;
      this.clock = undefined;
      this.emitCaption(null);
      this.draw = undefined;
      this.cancelDraw();
      if (this.displayed !== targetTerrain) this.ready(false);
      try {
        const field = await this.relief.load(targetTerrain, 'visible');
        if (!current()) return;
        this.displayed = targetTerrain;
        this.relief.use(field, field);
        this.relief.trim?.([targetTerrain]);
        this.draw = guarded(() => {
          const now = performance.now();
          this.current = this.view();
          this.relief.draw(
            this.current,
            state,
            state,
            0,
            undefined,
            this.reduced.matches ? 0 : this.ambient.rest(now),
            visible,
            date,
          );
          this.ready(true);
          if (current()) this.scheduleAmbient(now);
        });
        if (!document.hidden) this.draw();
      } catch (error) {
        fail(error);
      }
    };

    this.finish = () => void settle();
    if (!this.playing) {
      this.finish();
      return;
    }

    this.displayed = undefined;
    const timings = events.map((event, index) =>
      chapterTiming(event, events.length > 1, reverse, index === events.length - 1),
    );
    const total = timings.reduce((sum, timing) => sum + timing.total, 0);
    const cut = (a: WorldTransition, b: WorldTransition) => {
      const first = transitionTerrainKeys(a);
      const next = transitionTerrainKeys(b);
      // A montage skips the War of the Powers between the two Trees chapters.
      // Hide that unplayed dated geography change under the usual archival cut.
      return reverse
        ? a.from !== b.to || first.from !== next.to
        : a.to !== b.from || first.to !== next.from;
    };
    const target = formatShort(date);

    let completed = 0;
    const chapter = async (index: number, previousView: CameraKeyframe): Promise<void> => {
      if (!current() || !this.playing) return;
      const event = events[index];
      const timing = timings[index];
      const next = events[index + 1];
      const previous = events[index - 1];
      const caption: SceneCaption = {
        title: event.title,
        date: event.date,
        target,
        chapter: index + 1,
        chapters: events.length,
        progress: Math.floor((completed / total) * 100),
        reverse,
        archiveBefore: false,
        loading: true,
        paused: false,
      };
      this.emitCaption(caption);
      try {
        // The first scene need not wait for all countries in the montage to load.
        const endpoints = transitionTerrainKeys(event);
        const pair = Promise.all([
          this.relief.load(endpoints.from, 'visible'),
          this.relief.load(endpoints.to, 'visible'),
        ]);
        // A synchronous preparation failure must not leave the pending pair unhandled.
        void pair.catch(() => undefined);
        if (!reverse) this.relief.prepare(event);
        if (targetTerrain !== endpoints.from && targetTerrain !== endpoints.to)
          lookAhead(targetTerrain);
        if (next) {
          const upcoming = transitionTerrainKeys(next);
          if (upcoming.from !== endpoints.from && upcoming.from !== endpoints.to)
            lookAhead(upcoming.from);
          if (upcoming.to !== endpoints.from && upcoming.to !== endpoints.to)
            lookAhead(upcoming.to);
        }
        const [from, to] = await pair;
        if (!current() || !this.playing) return;
        this.relief.use(from, to);
        this.relief.trim?.([endpoints.from, endpoints.to]);
        const beforeDate = historicalDate(event, false);
        const afterDate = historicalDate(event, true);
        const beforePlaces = visibleAt(beforeDate);
        const afterPlaces = visibleAt(afterDate);

        // Shader compilation or a slow first terrain frame is preparation, not story time.
        // Start the clock only after a complete first picture is actually visible.
        this.relief.resetFrameCadence?.();
        this.clock = new PlaybackClock(performance.now(), false, chapterSlowdownBudget(timing));
        const checkpoints = chapterCheckpoints(timing, reverse, event);
        const ambientStart = this.ambient.beginChapter();
        this.manualPause = false;
        let firstFrame = true;
        let terminalPainted = false;
        let lastPercent = -1;
        let lastArchiveBefore = false;
        let lastGeography: string | undefined;
        let lastStoryBeat: string | undefined;
        this.draw = guarded(() => {
          if (!current() || !this.playing || !this.clock) return;
          // The terminal picture must remain presented until the next frame, including
          // when a slow draw has passed the nominal chapter duration.
          if (terminalPainted) {
            if (this.manualPause) return;
            completed += timing.total;
            this.draw = undefined;
            this.clock = undefined;
            if (next) void chapter(index + 1, this.current ?? previousView);
            else this.finish?.();
            return;
          }
          const elapsed = this.clock.advance(performance.now(), checkpoints);
          const shaderTime = this.ambient.chapter(ambientStart, elapsed);
          const phase = chapterPhase(timing, elapsed);
          const returnToMap = returnPhase(timing, elapsed);
          const aspect = this.aspect();
          const enterVeil =
            previous && cut(previous, event) ? 1 - ease(0, timing.lead, elapsed) : 0;
          const exitVeil =
            next && cut(event, next) ? ease(timing.lead + timing.action, timing.total, elapsed) : 0;
          const archive = reverse ? archivePhase(phase) : undefined;
          // Reverse travel compares the two surviving landscapes beneath an archival cloud cut.
          // No waves, collapsing pillars or explosions are played backwards.
          const landmark = archive
            ? flight(event, aspect, archive.before ? 0 : 1)
            : geographyFlight(event, aspect, phase);
          if (archive) landmark.tilt = Math.min(landmark.tilt, 0.48);
          const panorama = blend(previousView, landmark, Math.min(1, elapsed / timing.lead));
          const view = returnToMap > 0 ? blend(panorama, this.view(), returnToMap) : panorama;
          this.current = view;
          const veil = Math.max(enterVeil, exitVeil, archive?.veil ?? 0);
          let geographyCaption: string | undefined;
          let storyBeat: string | undefined;
          if (archive) {
            const geography = archive.before ? event.from : event.to;
            const field = archive.before ? from : to;
            this.relief.use(field, field);
            this.relief.draw(
              view,
              geography,
              geography,
              0,
              undefined,
              shaderTime,
              archive.before ? beforePlaces : afterPlaces,
              archive.before ? beforeDate : afterDate,
              veil,
            );
          } else {
            const beat = this.relief.draw(
              view,
              event.from,
              event.to,
              phase,
              event,
              shaderTime,
              phase < 0.95 ? beforePlaces : afterPlaces,
              phase < 0.95 ? beforeDate : afterDate,
              veil,
            );
            if (beat === 'geography') geographyCaption = GEOGRAPHY_CAPTIONS[event.to];
            if (beat === 'local') storyBeat = localStoryCaption(event, phase);
          }
          this.ready(true);
          terminalPainted = elapsed === timing.total;
          if (firstFrame) {
            firstFrame = false;
            if (!document.hidden && !this.manualPause) this.clock.resume(performance.now());
          }
          const percent = Math.floor(((completed + elapsed) / total) * 100);
          const archiveBefore = archive?.before ?? false;
          if (
            percent !== lastPercent ||
            archiveBefore !== lastArchiveBefore ||
            geographyCaption !== lastGeography ||
            storyBeat !== lastStoryBeat
          ) {
            lastPercent = percent;
            lastArchiveBefore = archiveBefore;
            lastGeography = geographyCaption;
            lastStoryBeat = storyBeat;
            this.emitCaption({
              ...caption,
              progress: percent,
              archiveBefore,
              geography: geographyCaption,
              storyBeat,
              loading: false,
              paused: this.manualPause,
            });
          }
          if (!this.manualPause) this.redraw();
        });
        this.redraw();
      } catch (error) {
        fail(error);
      }
    };
    void chapter(0, start);
  }

  dispose(): void {
    this.generation++;
    this.playing = false;
    this.clock = undefined;
    this.draw = undefined;
    this.finish = undefined;
    this.cancelDraw();
    this.relief.dispose();
    document.removeEventListener('visibilitychange', this.visibility);
    this.reduced.removeEventListener('change', this.motion);
    this.dark.removeEventListener('change', this.redraw);
    document.removeEventListener(ATLAS_THEME_EVENT, this.redraw);
  }
}
