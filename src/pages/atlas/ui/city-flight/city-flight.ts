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
import { placeNameAt, type PlaceEntry } from '@entities/place';
import { cityBySlug, historicalModelState, ModelViewer } from '@widgets/model-viewer';
import { formatParam, type ArdaDate } from '@shared/lib';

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
  readonly date = input<ArdaDate>();
  readonly left = output<void>();

  protected readonly displayName = computed(() => placeNameAt(this.place(), this.date()));
  protected readonly city = computed(() => cityBySlug(this.place().slug));
  protected readonly period = computed(() => historicalModelState(this.place().slug, this.date()));
  protected readonly placeParams = computed(() => {
    const date = this.date();
    return this.period() && date ? { t: formatParam(date) } : {};
  });
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    afterNextRender(() => this.dialog().nativeElement.showModal());
  }

  protected cancel(event: Event): void {
    event.preventDefault();
    this.left.emit();
  }
}
