import {
  journeyChapters,
  type AtlasReplayId,
  geographyAt,
  type CameraKeyframe,
  type GeographyState,
  type WorldTransition,
} from '@entities/atlas';
import { ERAS, formatShort, type ArdaDate } from '@shared/lib';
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

/** The years immediately to either side of an atlas boundary, not the requested destination. */
export function historicalDate(event: WorldTransition, after: boolean): ArdaDate {
  const { era, year } = event.boundary;
  if (after) return event.boundary;
  if (year > 1) return { era, year: year - 1 };
  const previous = ERAS[ERAS.findIndex((item) => item.id === era) - 1];
  return previous ? { era: previous.id, year: previous.length } : event.boundary;
}

// Keep the loader contract explicit: visible terrain upgrades an existing look-ahead request.
type JourneyRelief = Relief & {
  load(state: GeographyState, priority?: 'visible' | 'lookahead'): ReturnType<Relief['load']>;
  trim?(keep: readonly GeographyState[]): void;
  cancelPreparation?(): void;
  resetFrameCadence?(): void;
};

export class Journey {
  private frame = 0;
  private generation = 0;
  private current?: CameraKeyframe;
  private displayed?: ReturnType<typeof geographyAt>;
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
      cancelAnimationFrame(this.frame);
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

  readonly redraw = () => {
    cancelAnimationFrame(this.frame);
    if (!document.hidden && this.draw) this.frame = requestAnimationFrame(this.draw);
  };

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
    cancelAnimationFrame(this.frame);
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
    const start = this.current ?? this.view();
    this.draw = undefined;
    this.clock = undefined;
    this.manualPause = false;
    cancelAnimationFrame(this.frame);
    this.playing = events.length > 0 && !this.reduced.matches;
    this.emitCaption(null);
    if (!this.playing && this.displayed !== state) this.ready(false);

    const current = () => id === this.generation;
    const fail = (error: unknown) => {
      if (!current()) return;
      this.playing = false;
      this.clock = undefined;
      this.draw = undefined;
      cancelAnimationFrame(this.frame);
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
    const lookAhead = (geography: GeographyState) => {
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
      cancelAnimationFrame(this.frame);
      if (this.displayed !== state) this.ready(false);
      try {
        const field = await this.relief.load(state, 'visible');
        if (!current()) return;
        this.displayed = state;
        this.relief.use(field, field);
        this.relief.trim?.([state]);
        let last = -Infinity;
        this.draw = guarded(() => {
          const now = performance.now();
          if (now - last > 65 || this.reduced.matches || this.current !== this.view()) {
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
            last = now;
          }
          if (!this.reduced.matches && this.relief.ambientMotion) this.redraw();
        });
        this.draw();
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
    const cut = (a: WorldTransition, b: WorldTransition) =>
      reverse ? a.from !== b.to : a.to !== b.from;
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
        const pair = Promise.all([
          this.relief.load(event.from, 'visible'),
          this.relief.load(event.to, 'visible'),
        ]);
        // A synchronous preparation failure must not leave the pending pair unhandled.
        void pair.catch(() => undefined);
        if (!reverse) this.relief.prepare(event);
        if (state !== event.from && state !== event.to) lookAhead(state);
        if (next) {
          if (next.from !== event.from && next.from !== event.to) lookAhead(next.from);
          if (next.to !== event.from && next.to !== event.to) lookAhead(next.to);
        }
        const [from, to] = await pair;
        if (!current() || !this.playing) return;
        this.relief.use(from, to);
        this.relief.trim?.([event.from, event.to]);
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
    cancelAnimationFrame(this.frame);
    this.relief.dispose();
    document.removeEventListener('visibilitychange', this.visibility);
    this.reduced.removeEventListener('change', this.motion);
    this.dark.removeEventListener('change', this.redraw);
  }
}
