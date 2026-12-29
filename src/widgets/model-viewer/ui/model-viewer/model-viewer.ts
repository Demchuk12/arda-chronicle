import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  linkedSignal,
  signal,
  viewChild,
  type OnChanges,
  type SimpleChanges,
} from '@angular/core';
import { openStage, type Model, type ModelView, type Stage } from '../../lib/open-stage';
import { formatModelScale, type ModelScale } from '../../lib/model-scale';
import type { ModelAsset } from '../../config/modelled-places';
import {
  historicalComparisons,
  historicalPoster,
  historicalPortraitPoster,
  type HistoricalModelState,
} from '../../config/historical-views';

interface Finger {
  x: number;
  y: number;
}

/** A model that turns under a finger. The 3D library loads only with the model. */
@Component({
  selector: 'ac-model-viewer',
  templateUrl: './model-viewer.html',
  styleUrl: './model-viewer.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:fullscreenchange)': 'onFullscreen()' },
})
export class ModelViewer implements OnChanges {
  readonly model = input.required<Model>();
  /** The viewer fills its parent and opens at once: the reader comes from the map above. */
  readonly arrival = input(false);

  readonly historical = input<HistoricalModelState>();

  protected readonly view = linkedSignal<ModelView>(
    () =>
      this.model().views.find((v) => v.id === this.historical()?.viewId) ?? this.model().views[0],
  );
  protected readonly state = signal<'closed' | 'loading' | 'ready' | 'failed'>('loading');
  protected readonly comparisons = computed(() =>
    this.model().kind === 'city' ? historicalComparisons(this.model().slug) : [],
  );
  protected readonly groundView = computed(() => {
    const view = this.view();
    return 'ground' in view && !!view.ground;
  });
  protected readonly wide = signal(false);
  protected readonly scale = signal<ModelScale | undefined>(undefined);
  protected readonly scaleText = computed(() => {
    const scale = this.scale();
    return scale ? formatModelScale(scale.metres) : '';
  });
  protected readonly canWiden = !!document.fullscreenEnabled;
  protected readonly poster = computed(
    () =>
      historicalPoster(this.model().slug, { viewId: this.view().id, label: '' }) ??
      'models/' + this.model().slug + '.webp',
  );
  protected readonly portraitPoster = computed(() => {
    const model = this.model();
    if (model.kind !== 'city') return;
    const viewId = this.view().id;
    return (
      historicalPortraitPoster(model.slug, viewId) ??
      (model.portraitPoster && !historicalPoster(model.slug, { viewId, label: '' })
        ? 'models/' + model.slug + '.portrait.webp'
        : undefined)
    );
  });

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly frame = viewChild.required<ElementRef<HTMLElement>>('frame');
  private readonly destroy = inject(DestroyRef);
  private stage?: Stage;
  private requestedAsset?: ModelAsset;
  private request?: AbortController;
  private disposeStage?: () => void;
  private rendered = false;
  private readonly fingers = new Map<number, Finger>();

  constructor() {
    // Register cleanup before any asynchronous imports or requests, so even
    // a route change during a large download or decode cancels the selection.
    this.destroy.onDestroy(() => this.releaseStage());
    afterNextRender(() => {
      this.rendered = true;
      this.selectModel();
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (this.rendered && (changes['model'] || changes['arrival'])) this.selectModel();
    else if (this.rendered && changes['historical'] && this.state() !== 'closed') {
      this.choose(this.view());
    }
  }

  private releaseStage() {
    const request = this.request;
    this.request = undefined;
    request?.abort();
    const dispose = this.disposeStage;
    this.disposeStage = undefined;
    this.stage = undefined;
    this.requestedAsset = undefined;
    this.fingers.clear();
    dispose?.();
  }

  private selectModel() {
    this.releaseStage();
    this.scale.set(undefined);
    // A city weighs a megabyte or more, so it waits for a tap unless the
    // reader arrived from the map. The same rule applies to a new selection.
    if (this.model().kind === 'city' && !this.arrival()) this.state.set('closed');
    else void this.open();
  }

  protected async open() {
    this.releaseStage();
    this.scale.set(undefined);
    const request = new AbortController();
    this.request = request;
    this.requestedAsset = this.viewAsset(this.view());
    const asset = this.requestedAsset;
    const { signal } = request;
    const isCurrent = () => this.request === request && !signal.aborted && !this.destroy.destroyed;
    this.state.set('loading');
    const canvas = this.canvas().nativeElement;
    try {
      if (!canvas.getContext('webgl2', { alpha: true, antialias: true })) {
        this.releaseStage();
        this.state.set('failed');
        return;
      }
      const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const stage = await openStage(
        canvas,
        this.model(),
        calm,
        this.arrival(),
        (scale) => {
          if (isCurrent()) this.scale.set(scale);
        },
        signal,
        asset,
      );
      if (!isCurrent()) {
        stage.dispose();
        return;
      }
      this.stage = stage;
      this.disposeStage = () => stage.dispose();
      const watch = new ResizeObserver(() => {
        if (isCurrent()) stage.resize();
      });
      const lost = () => {
        if (isCurrent()) this.state.set('failed');
      };
      canvas.addEventListener('webglcontextlost', lost);
      this.disposeStage = () => {
        watch.disconnect();
        canvas.removeEventListener('webglcontextlost', lost);
        stage.dispose();
      };
      stage.resize();
      stage.show(this.view());
      watch.observe(canvas);
      this.state.set('ready');
    } catch (error) {
      // An obsolete selection or a destroyed viewer owns neither the current
      // poster nor its error state. Aborts are an expected lifecycle event.
      if (!isCurrent()) return;
      this.releaseStage();
      console.error(error);
      this.state.set('failed');
    }
  }

  protected chooseHistorical(viewId: string) {
    const view = this.model().views.find((v) => v.id === viewId);
    if (!view) return;
    // Historical illustrations can be compared without allocating WebGL or
    // transferring any mesh; a failed renderer retains the same useful controls.
    if (this.state() === 'closed' || this.state() === 'failed') {
      this.view.set(view);
      return;
    }
    this.choose(view);
  }

  private viewAsset(view: ModelView): ModelAsset | undefined {
    return 'asset' in view ? view.asset : undefined;
  }

  protected choose(view: ModelView) {
    this.view.set(view);
    if (this.model().kind === 'city' && this.viewAsset(view) !== this.requestedAsset) {
      // The old request and renderer belong to a different historical mesh.
      // Reuse the cancellation path and load only the state the reader chose.
      void this.open();
      return;
    }
    this.stage?.show(view);
  }
  protected turn(angle: number) {
    this.stage?.step(angle);
  }
  protected zoom(factor: number) {
    this.stage?.zoom(factor);
  }

  protected resetView() {
    this.stage?.show(this.view());
  }

  protected groundKey(event: KeyboardEvent) {
    if (!this.groundView() || !this.stage || event.ctrlKey || event.altKey || event.metaKey) return;
    switch (event.key) {
      case 'ArrowLeft':
        this.turn(-0.22);
        break;
      case 'ArrowRight':
        this.turn(0.22);
        break;
      case 'ArrowUp':
        this.stage.rotate(0, 0.08);
        break;
      case 'ArrowDown':
        this.stage.rotate(0, -0.08);
        break;
      case '+':
      case '=':
        this.zoom(1.4);
        break;
      case '-':
        this.zoom(1 / 1.4);
        break;
      case 'Home':
        this.resetView();
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  protected press(event: PointerEvent) {
    this.canvas().nativeElement.setPointerCapture(event.pointerId);
    this.fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    this.stage?.hold(true);
  }
  protected drag(event: PointerEvent) {
    const finger = this.fingers.get(event.pointerId);
    if (!finger || !this.stage) return;
    const { clientWidth: width, clientHeight: height } = this.canvas().nativeElement;
    const size = Math.min(width, height);
    const x = event.clientX - finger.x;
    const y = event.clientY - finger.y;
    const other = [...this.fingers].find(([id]) => id !== event.pointerId)?.[1];
    if (other) {
      const before = Math.hypot(finger.x - other.x, finger.y - other.y);
      const after = Math.hypot(event.clientX - other.x, event.clientY - other.y);
      if (before > 0 && after > 0) this.stage.zoom(after / before);
      // Two fingers each carry half of the movement.
      this.stage.move(x / 2 / width, y / 2 / height);
    } else if (event.shiftKey || event.buttons === 2) this.stage.move(x / width, y / height);
    else this.stage.rotate(x / size, y / size);
    finger.x = event.clientX;
    finger.y = event.clientY;
  }
  protected release(event: PointerEvent) {
    this.fingers.delete(event.pointerId);
    if (!this.fingers.size) this.stage?.hold(false);
  }
  /** A plain wheel scrolls the page. In full screen, or as a pinch, it brings the model closer. */
  protected wheel(event: WheelEvent) {
    if (!event.ctrlKey && !this.wide() && !this.arrival()) return;
    event.preventDefault();
    this.stage?.zoom(Math.exp(-event.deltaY * (event.ctrlKey ? 0.01 : 0.0015)));
  }

  protected toggleWide() {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void this.frame().nativeElement.requestFullscreen();
  }
  protected onFullscreen() {
    this.wide.set(document.fullscreenElement === this.frame().nativeElement);
  }
}
