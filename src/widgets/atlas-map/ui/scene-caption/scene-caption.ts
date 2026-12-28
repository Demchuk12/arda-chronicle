import { afterNextRender, Component, ElementRef, input, output, viewChild } from '@angular/core';
import type { SceneCaption } from '../../lib/journey';

@Component({
  selector: 'ac-scene-caption',
  templateUrl: './scene-caption.html',
  styleUrl: './scene-caption.scss',
  host: {
    role: 'dialog',
    'aria-modal': 'true',
    'aria-label': 'Історична сцена',
    tabindex: '-1',
    '(keydown.tab)': 'keepFocus($event)',
  },
})
export class SceneCaptionComponent {
  readonly scene = input.required<SceneCaption>();
  readonly skip = output<void>();
  readonly playbackToggle = output<void>();
  private readonly pauseButton = viewChild.required<ElementRef<HTMLButtonElement>>('pauseControl');
  private readonly skipButton = viewChild.required<ElementRef<HTMLButtonElement>>('skipControl');

  constructor() {
    afterNextRender(() => this.skipButton().nativeElement.focus({ preventScroll: true }));
  }

  /** All other atlas controls are hidden during this in-app modal view. */
  protected keepFocus(event: Event): void {
    if (!(event instanceof KeyboardEvent)) return;
    const pause = this.pauseButton().nativeElement;
    const skip = this.skipButton().nativeElement;
    const first = pause.disabled ? skip : pause;
    const focused = document.activeElement;
    if (event.shiftKey && focused === first) {
      event.preventDefault();
      skip.focus();
    } else if (!event.shiftKey && focused === skip) {
      event.preventDefault();
      first.focus();
    }
  }
}
