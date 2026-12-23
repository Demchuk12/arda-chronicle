import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import type { Exhibit, ExhibitView } from '../../config/exhibits';
import type { Stage } from '../../lib/stage';

interface Finger {
  x: number;
  y: number;
}

/** A model that turns under a finger. The 3D library loads only with this widget. */
@Component({
  selector: 'ac-artifact-viewer',
  templateUrl: './artifact-viewer.html',
  styleUrl: './artifact-viewer.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:fullscreenchange)': 'onFullscreen()' },
})
export class ArtifactViewer {
  readonly exhibit = input.required<Exhibit>();

  protected readonly view = linkedSignal<ExhibitView>(() => this.exhibit().views[0]);
  protected readonly state = signal<'loading' | 'ready' | 'failed'>('loading');
  protected readonly wide = signal(false);
  protected readonly canWiden = !!document.fullscreenEnabled;

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly frame = viewChild.required<ElementRef<HTMLElement>>('frame');
  private stage?: Stage;
  private readonly fingers = new Map<number, Finger>();

  constructor() {
    const destroy = inject(DestroyRef);
    afterNextRender(async () => {
      const canvas = this.canvas().nativeElement;
      try {
        if (!canvas.getContext('webgl2', { alpha: true, antialias: true })) {
          this.state.set('failed');
          return;
        }
        const { createStage } = await import('../../lib/stage');
        if (destroy.destroyed) return;
        const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
        const stage = createStage(canvas, this.exhibit().slug, calm);
        this.stage = stage;
        const watch = new ResizeObserver(() => stage.resize());
        const lost = () => this.state.set('failed');
        canvas.addEventListener('webglcontextlost', lost);
        destroy.onDestroy(() => {
          watch.disconnect();
          canvas.removeEventListener('webglcontextlost', lost);
          stage.dispose();
        });
        stage.resize();
        stage.show(this.view());
        watch.observe(canvas);
        this.state.set('ready');
      } catch (error) {
        console.error(error);
        this.state.set('failed');
      }
    });
  }

  protected choose(view: ExhibitView) {
    this.view.set(view);
    this.stage?.show(view);
  }
  protected turn(angle: number) {
    this.stage?.step(angle);
  }
  protected zoom(factor: number) {
    this.stage?.zoom(factor);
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
    if (!event.ctrlKey && !this.wide()) return;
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
