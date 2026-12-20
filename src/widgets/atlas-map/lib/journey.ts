import { crossing, geographyAt, type CameraKeyframe, type WorldTransition } from '@entities/atlas';
import type { ArdaDate } from '@shared/lib';
import type { Relief } from './relief';

export interface SceneCaption {
  title: string;
  date: string;
  progress: number;
}

function blend(a: CameraKeyframe, b: CameraKeyframe, t: number): CameraKeyframe {
  const k = t * t * (3 - 2 * t);
  return {
    x: a.x + (b.x - a.x) * k,
    y: a.y + (b.y - a.y) * k,
    span: a.span * Math.pow(b.span / a.span, k),
    tilt: a.tilt + (b.tilt - a.tilt) * k,
  };
}

function shot(event: WorldTransition, aspect: number, phase: number) {
  const focus = event.focus;
  const target = { ...focus, span: focus.span * Math.max(0.88, aspect * 0.79) };
  if (event.to === 'remnants') {
    const falas = { x: -95, y: 718, span: Math.max(730, aspect * 590), tilt: 0.51 };
    const sirion = { x: 73, y: 592, span: Math.max(700, aspect * 560), tilt: 0.63 };
    const islands = { x: 183, y: 396, span: Math.max(810, aspect * 650), tilt: 0.32 };
    const river = blend(falas, sirion, Math.min(1, Math.max(0, (phase - 0.14) / 0.37)));
    return blend(river, islands, Math.min(1, Math.max(0, (phase - 0.53) / 0.32)));
  }
  if (event.to !== 'exile') return target;
  const eldanna = { ...target, x: -515, y: 801, tilt: 0.55 };
  const summit = { ...target, x: -469, y: 761, tilt: 0.71 };
  const inland = blend(eldanna, summit, Math.min(1, Math.max(0, (phase - 0.18) / 0.37)));
  return blend(
    inland,
    { x: -325, y: 724, span: Math.max(1210, 1050 * aspect), tilt: 0.33 },
    Math.min(1, Math.max(0, (phase - 0.66) / 0.21)),
  );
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
    const duration = events.length === 1 ? events[0].seconds * 1000 : 8000;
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
      const previous = index === 0 ? start : shot(frames[index - 1].event, aspect, reverse ? 0 : 1);
      const exit = index === frames.length - 1;
      const panorama = blend(
        previous,
        shot(event, aspect, phase),
        Math.min(1, local / (events.length === 1 ? 0.19 : 0.31)),
      );
      const view = exit
        ? blend(panorama, this.view(), Math.max(0, (local - 0.83) / 0.17))
        : panorama;
      this.current = view;
      this.relief.use(from, to);
      this.relief.draw(view, event.from, event.to, phase, event, now / 1000, visible);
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
