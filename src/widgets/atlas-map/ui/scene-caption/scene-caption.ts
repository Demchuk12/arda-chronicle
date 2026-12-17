import { Component, input, output } from '@angular/core';
import type { SceneCaption } from '../../lib/journey';
@Component({
  selector: 'ac-scene-caption',
  templateUrl: './scene-caption.html',
  styleUrl: './scene-caption.scss',
})
export class SceneCaptionComponent {
  readonly scene = input.required<SceneCaption>();
  readonly skip = output<void>();
}
