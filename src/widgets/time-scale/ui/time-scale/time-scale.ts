import { Component, computed, input, output } from '@angular/core';
import {
  ERAS,
  eraOf,
  formatLong,
  formatShort,
  fromScale,
  toScale,
  type ArdaDate,
  type Era,
} from '@shared/lib';
import { VdSlider } from '@vadem/ui/slider';

const STEPS = 10000;

/** The "Лік років" bar: era cells like a map's scale bar, with a range input over it. */
@Component({
  selector: 'ac-time-scale',
  imports: [VdSlider],
  templateUrl: './time-scale.html',
  styleUrl: './time-scale.scss',
})
export class TimeScale {
  readonly date = input.required<ArdaDate>();
  readonly dateChange = output<ArdaDate>();

  protected readonly eras = ERAS;
  protected readonly steps = STEPS;
  protected readonly value = computed(() => Math.round(toScale(this.date()) * STEPS));
  protected readonly short = computed(() => formatShort(this.date()));
  protected readonly long = computed(() => formatLong(this.date()));

  protected pickEra(era: Era): void {
    if (era.id !== this.date().era) this.dateChange.emit({ era: era.id, year: era.defaultYear });
  }

  protected slide(event: Event): void {
    const next = fromScale(Number((event.target as HTMLInputElement).value) / STEPS);
    const current = this.date();
    if (next.era !== current.era || next.year !== current.year) this.dateChange.emit(next);
  }

  protected eraName(id: ArdaDate['era']): string {
    return eraOf(id).name;
  }
}
