import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FIGURES, RACE_LABELS, type Figure, type Race } from '@entities/figure';
import { formatShort } from '@shared/lib';

const RACES: readonly Race[] = ['hobbit', 'man', 'elf', 'dwarf', 'maia', 'vala'];

@Component({
  selector: 'ac-figures-list-page',
  imports: [RouterLink],
  templateUrl: './figures-list-page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FiguresListPage {
  protected readonly races = RACES;
  protected readonly raceLabels = RACE_LABELS;
  protected readonly selectedRace = signal<Race | null>(null);
  protected readonly query = signal('');

  protected readonly filtered = computed(() => {
    const race = this.selectedRace();
    const q = this.query().trim().toLowerCase();
    return FIGURES.filter((f) => {
      if (race && f.race !== race) return false;
      if (!q) return true;
      return (
        f.name.uk.toLowerCase().includes(q) ||
        f.name.original.toLowerCase().includes(q) ||
        (f.name.aliases?.some(
          (a) => a.uk.toLowerCase().includes(q) || a.original.toLowerCase().includes(q),
        ) ??
          false)
      );
    });
  });

  protected setQuery(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  protected lifeSpan(figure: Figure): string {
    const start = figure.born ? formatShort(figure.born) : '—';
    const end = figure.died
      ? formatShort(figure.died)
      : figure.departed
        ? `${formatShort(figure.departed)} (Захід)`
        : '—';
    return start === '—' && end === '—' ? '—' : `${start} — ${end}`;
  }
}
