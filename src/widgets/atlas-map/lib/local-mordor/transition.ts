import type { GeographyState, WorldTransition } from '@entities/atlas';

export type LocalSceneId =
  | 'lamps-local'
  | 'two-trees-local'
  | 'wrath-local'
  | 'numenor-rise-local'
  | 'numenor-local'
  | 'barad-dur-local'
  | 'smaug-local'
  | 'five-armies-local';
export function localSceneFor(state?: GeographyState): LocalSceneId | undefined {
  if (state === 'trees') return 'lamps-local';
  if (state === 'beleriand') return 'two-trees-local';
  if (state === 'remnants') return 'wrath-local';
  if (state === 'numenor') return 'numenor-rise-local';
  if (state === 'exile') return 'numenor-local';
  if (state === 'renewed') return 'barad-dur-local';
  return;
}

/** Local-only chapters override the geographical lookup without adding a fake world state. */
export function localSceneForTransition(event?: WorldTransition): LocalSceneId | undefined {
  return event?.localScene ?? localSceneFor(event?.to);
}

/** The atlas and the dedicated scene share one fully opaque cloud at each cut.
 * The optional scene must be ready before the first cloud starts; late imports
 * never replace an animation already in progress. */
export const LOCAL_STAGE_WINDOW = {
  approach: 0.16,
  enter: 0.2,
  reveal: 0.24,
  departure: 0.76,
  exit: 0.8,
  clear: 0.84,
} as const;

interface LocalStageWindow {
  readonly approach: number;
  readonly enter: number;
  readonly reveal: number;
  readonly departure: number;
  readonly exit: number;
  readonly clear: number;
}

/** Angband is the northern local prologue; return early enough to witness
 * the still-progressing continent-wide flood on its actual geography. */
export const WRATH_STAGE_WINDOW = {
  ...LOCAL_STAGE_WINDOW,
  departure: 0.6,
  exit: 0.64,
  clear: 0.68,
} as const;

/** Regional stories linger locally; there is no subsequent continental act. */
export const SMAUG_STAGE_WINDOW = {
  approach: 0.11,
  enter: 0.15,
  reveal: 0.19,
  departure: 0.8,
  exit: 0.84,
  clear: 0.88,
} as const;

export function localStageWindow(id?: LocalSceneId): LocalStageWindow {
  return id === 'wrath-local'
    ? WRATH_STAGE_WINDOW
    : id === 'smaug-local' || id === 'five-armies-local'
      ? SMAUG_STAGE_WINDOW
      : LOCAL_STAGE_WINDOW;
}

const smooth = (a: number, b: number, phase: number) => {
  const x = Math.max(0, Math.min(1, (phase - a) / (b - a)));
  return x * x * (3 - 2 * x);
};

export function localStageFrame(phase: number, window: LocalStageWindow = LOCAL_STAGE_WINDOW) {
  const { approach, enter, reveal, departure, exit, clear } = window;
  const veil =
    phase < enter
      ? smooth(approach, enter, phase)
      : phase < departure
        ? 1 - smooth(enter, reveal, phase)
        : phase < exit
          ? smooth(departure, exit, phase)
          : 1 - smooth(exit, clear, phase);
  return { local: phase >= enter && phase < exit, veil };
}

/** Per-chapter lazy asset lifetime. Does not know about Three or the atlas
 * renderer, so races and late/failing requests can be tested without WebGL. */
export class OptionalLocalStage<T extends { dispose(): void }> {
  private version = 0;
  private choice?: boolean;
  private asset?: T;
  private status: 'idle' | 'loading' | 'ready' | 'fallback' = 'idle';

  constructor(
    private readonly changed: (state: 'idle' | 'loading' | 'ready' | 'fallback') => void = () =>
      undefined,
  ) {}

  private setState(state: typeof this.status): void {
    this.status = state;
    this.changed(state);
  }

  get state() {
    return this.status;
  }

  prepare(
    create: (current: () => boolean) => Promise<T | undefined>,
    warm?: (asset: T) => Promise<unknown>,
  ): void {
    this.cancel();
    this.setState('loading');
    const version = this.version;
    const current = () => version === this.version && this.choice !== false;
    // The deferred call also catches synchronous constructor failures.
    void Promise.resolve()
      .then(() => (current() ? create(current) : undefined))
      .then(async (asset) => {
        if (!asset) return;
        if (!current()) {
          asset.dispose();
          return;
        }
        this.asset = asset;
        if (warm) await warm(asset);
        if (current()) this.setState('ready');
      })
      .catch(() => {
        if (current()) this.abandon();
      });
  }

  frame(
    phase: number,
    window: LocalStageWindow = LOCAL_STAGE_WINDOW,
  ): { asset: T; local: boolean; veil: number } | undefined {
    if (this.status === 'idle') return;
    if (phase >= window.approach && this.choice === undefined) {
      this.choice = this.status === 'ready';
      if (!this.choice) this.abandon();
    }
    if (!this.choice || !this.asset || phase > window.clear) return;
    return { asset: this.asset, ...localStageFrame(phase, window) };
  }

  /** A rejected local draw should fail open to the regular atlas. */
  abandon(): void {
    this.release();
    this.choice = false;
    this.setState('fallback');
  }

  cancel(): void {
    this.release();
    this.choice = undefined;
    this.setState('idle');
  }

  private release(): void {
    this.version++;
    const asset = this.asset;
    this.asset = undefined;
    asset?.dispose();
  }
}

/** Backward-compatible names for the original Mordor stage window. */
export const MORDOR_WINDOW = LOCAL_STAGE_WINDOW;
export const mordorFrame = localStageFrame;
