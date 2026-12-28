import { crossing, geographyAt, type CameraKeyframe, type WorldTransition } from '@entities/atlas';
import type { ArdaDate } from '@shared/lib';
import { ease } from './atmosphere';
import { blend, flight } from './flight';
import type { Relief } from './relief';

export interface SceneCaption {
  title: string;
  date: string;
  progress: number;
}

export function highlights(events: readonly WorldTransition[]) {
  if (events.length <= 3) return events;
  const priorities = ['remnants', 'exile', 'trees', 'renewed', 'beleriand', 'numenor'];
  const chosen = priorities
    .filter((state) => events.some((event) => event.to === state))
    .slice(0, 3);
  return events.filter((event) => chosen.includes(event.to));
}

export class Journey {
  private frame = 0;
  private generation = 0;
  private current?: CameraKeyframe;
  private displayed?: ReturnType<typeof geographyAt>;
  private draw?: () => void;
  private started = 0;
  private hiddenAt = 0;
  private playing = false;
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)');
  private readonly dark = matchMedia('(prefers-color-scheme: dark)');

  constructor(
    private readonly relief: Relief,
    private readonly view: () => CameraKeyframe,
    private readonly aspect: () => number,
    private readonly caption: (value: SceneCaption | null) => void,
    private readonly ready: (value: boolean) => void,
  ) {
    document.addEventListener('visibilitychange', this.visibility);
    this.reduced.addEventListener('change', this.motion);
    this.dark.addEventListener('change', this.redraw);
  }
  private readonly visibility = () => {
    if (document.hidden) {
      this.hiddenAt = performance.now();
      cancelAnimationFrame(this.frame);
    } else {
      if (this.hiddenAt) this.started += performance.now() - this.hiddenAt;
      this.hiddenAt = 0;
      this.redraw();
    }
  };
  private readonly motion = () => {
    if (this.reduced.matches) this.skip();
    this.redraw();
  };
  readonly redraw = () => {
    cancelAnimationFrame(this.frame);
    if (!document.hidden && this.draw) this.frame = requestAnimationFrame(this.draw);
  };
  private finish?: () => void;
  skip() {
    if (this.playing) this.finish?.();
  }

  /** Stop pending and ambient renders while the user reads the engraved map. */
  pause(): void {
    this.generation++;
    this.playing = false;
    this.draw = undefined;
    this.finish = undefined;
    cancelAnimationFrame(this.frame);
    this.caption(null);
    this.ready(false);
  }

  async show(date: ArdaDate, origin: ArdaDate | undefined, visible: ReadonlySet<string>) {
    const id = ++this.generation;
    const { events: crossed, reverse } = crossing(origin ?? date, date);
    const events = highlights(crossed);
    const state = geographyAt(date);
    const start = this.current ?? this.view();
    this.draw = undefined;
    cancelAnimationFrame(this.frame);
    this.playing = events.length > 0 && !this.reduced.matches;
    this.caption(null);
    if (!this.playing && this.displayed !== state) this.ready(false);
    const destination = this.relief.load(state);
    if (this.playing) {
      const first = events[0];
      this.caption({ title: first.title, date: first.date, progress: 0 });
    }
    this.finish = async () => {
      this.playing = false;
      this.caption(null);
      this.draw = undefined;
      cancelAnimationFrame(this.frame);
      const field = await destination;
      if (id !== this.generation) return;
      this.displayed = state;
      this.relief.use(field, field);
      let last = 0;
      this.draw = () => {
        const now = performance.now();
        if (now - last > 65 || this.reduced.matches || this.current !== this.view()) {
          this.current = this.view();
          this.relief.draw(
            this.current,
            state,
            state,
            0,
            undefined,
            this.reduced.matches ? 0 : now / 1000,
            visible,
            date,
          );
          this.ready(true);
          last = now;
        }
        if (!this.reduced.matches && this.relief.ambientMotion) this.redraw();
      };
      this.draw();
    };
    if (!this.playing) {
      this.finish();
      return;
    }
    this.displayed = undefined;
    const frames = await Promise.all(
      events.map(async (event) => ({
        event,
        from: await this.relief.load(event.from),
        to: await this.relief.load(event.to),
      })),
    );
    if (id !== this.generation || !this.playing) return;
    const duration = events.length === 1 ? events[0].seconds * 1000 : events.length * 5500;
    this.started = performance.now();
    if (document.hidden) this.hiddenAt = this.started;
    let lastPercent = -1;
    this.draw = () => {
      const now = performance.now();
      const progress = (now - this.started) / duration;
      if (progress >= 1) {
        this.finish?.();
        return;
      }
      const index = Math.floor(progress * frames.length);
      const local = progress * frames.length - index;
      const { event, from, to } = frames[index];
      const phase = reverse ? 1 - local : local;
      const aspect = this.aspect();
      const previous =
        index === 0 ? start : flight(frames[index - 1].event, aspect, reverse ? 0 : 1);
      const exit = index === frames.length - 1;
      const panorama = blend(
        previous,
        flight(event, aspect, phase),
        Math.min(1, local / (events.length === 1 ? 0.2 : 0.34)),
      );
      const view = exit
        ? blend(panorama, this.view(), Math.max(0, (local - 0.84) / 0.16))
        : panorama;
      this.current = view;
      this.relief.use(from, to);
      this.relief.prepare(event);
      // Clouds close over a cut between eras that do not follow one another.
      const after = frames[index + 1]?.event;
      const before = frames[index - 1]?.event;
      const cut = (a: WorldTransition, b: WorldTransition) =>
        reverse ? a.from !== b.to : a.to !== b.from;
      const veil = Math.max(
        after && cut(event, after) ? ease(0.9, 1, local) : 0,
        before && cut(before, event) ? 1 - ease(0, 0.1, local) : 0,
      );
      this.relief.draw(view, event.from, event.to, phase, event, now / 1000, visible, date, veil);
      this.ready(true);
      const percent = Math.floor(progress * 100);
      if (percent !== lastPercent) {
        this.caption({ title: event.title, date: event.date, progress: percent });
        lastPercent = percent;
      }
      this.redraw();
    };
    this.redraw();
  }
  dispose() {
    this.generation++;
    cancelAnimationFrame(this.frame);
    this.relief.dispose();
    document.removeEventListener('visibilitychange', this.visibility);
    this.reduced.removeEventListener('change', this.motion);
    this.dark.removeEventListener('change', this.redraw);
  }
}
