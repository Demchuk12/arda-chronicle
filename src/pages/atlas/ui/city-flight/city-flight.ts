import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  input,
  output,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import type { PlaceEntry } from '@entities/place';
import { cityBySlug, ModelViewer } from '@widgets/model-viewer';

/** A 3D city over the atlas. Mist covers the change from the drawn plan to the model. */
@Component({
  selector: 'ac-city-flight',
  imports: [ModelViewer, RouterLink],
  templateUrl: './city-flight.html',
  styleUrl: './city-flight.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CityFlight {
  readonly place = input.required<PlaceEntry>();
  readonly left = output<void>();

  protected readonly city = computed(() => cityBySlug(this.place().slug));
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    afterNextRender(() => this.dialog().nativeElement.showModal());
  }

  protected cancel(event: Event): void {
    event.preventDefault();
    this.left.emit();
  }
}
