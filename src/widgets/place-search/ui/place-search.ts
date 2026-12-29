import {
  ChangeDetectionStrategy,
  afterRenderEffect,
  Component,
  computed,
  ElementRef,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { ArdaIcon } from '@shared/ui';
import { searchPlaces, type PlaceSearchHit } from '@entities/place';
import {
  ERAS,
  eraOf,
  formatParam,
  formatShort,
  parseDate,
  type ArdaDate,
  type EraId,
} from '@shared/lib';

@Component({
  selector: 'ac-place-search',
  imports: [RouterLink, ArdaIcon],
  templateUrl: './place-search.html',
  styleUrls: ['./place-search.scss', './place-search-responsive.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlaceSearch {
  readonly date = input.required<ArdaDate>();
  readonly placeSelected = output<PlaceSearchHit>();
  readonly layoutChanged = output<void>();
  readonly dateSelected = output<ArdaDate>();
  protected readonly query = signal('');
  protected readonly expanded = signal(false);
  protected readonly active = signal(0);
  protected readonly allResults = computed(() =>
    this.query().trim() ? searchPlaces(this.query(), this.date()) : [],
  );
  protected readonly results = computed(() => this.allResults().slice(0, 8));
  protected readonly open = computed(() => this.expanded() && !!this.query().trim());
  protected readonly formatShort = formatShort;
  protected readonly formatParam = formatParam;
  protected readonly eras = ERAS;
  protected readonly dateOpen = signal(false);
  protected readonly era = signal<EraId>('TA');
  protected readonly year = signal(1);
  protected readonly maximumYear = computed(() => eraOf(this.era()).length);
  protected readonly dateError = signal('');
  private readonly searchInput = viewChild.required<ElementRef<HTMLInputElement>>('search');
  private readonly dateToggle = viewChild.required<ElementRef<HTMLButtonElement>>('dateToggle');

  constructor() {
    // Search results and the exact date picker are map overlays. Refresh label
    // collision bounds after their visible DOM has changed.
    afterRenderEffect(() => {
      this.open();
      this.dateOpen();
      this.results();
      this.layoutChanged.emit();
    });
  }

  protected setQuery(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
    this.active.set(0);
    this.dateOpen.set(false);
    this.expanded.set(true);
  }

  protected handleKey(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      this.closeSearchEscape(event);
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (!this.results().length) return;
      event.preventDefault();
      const n = this.results().length;
      if (!this.open()) {
        this.expanded.set(true);
        this.active.set(event.key === 'ArrowUp' ? n - 1 : 0);
      } else {
        this.active.set((this.active() + (event.key === 'ArrowDown' ? 1 : n - 1)) % n);
      }
      this.searchInput()
        .nativeElement.ownerDocument.getElementById('atlas-result-' + this.active())
        ?.scrollIntoView({ block: 'nearest' });
    } else if (event.key === 'Enter' && this.open() && this.results()[this.active()]) {
      event.preventDefault();
      this.choose(this.results()[this.active()]);
    }
  }

  protected closeSearchEscape(event: Event): void {
    // A nested search overlay owns its first Escape. Once dismissed, let
    // another Escape reach the enclosing journey or comparison.
    if (!this.open()) return;
    event.preventDefault();
    event.stopPropagation();
    this.searchInput().nativeElement.focus({ preventScroll: true });
    this.expanded.set(false);
  }

  protected closeSearch(event: FocusEvent): void {
    const host = event.currentTarget as HTMLElement;
    if (!host.contains(event.relatedTarget as Node | null)) this.expanded.set(false);
  }

  protected choose(hit: PlaceSearchHit): void {
    this.query.set(hit.place.name.uk);
    this.expanded.set(false);
    this.placeSelected.emit(hit);
    this.searchInput().nativeElement.focus();
    this.expanded.set(false);
  }

  protected toggleDate(): void {
    this.expanded.set(false);
    this.dateOpen.update((value) => !value);
    if (this.dateOpen()) {
      this.era.set(this.date().era);
      this.year.set(this.date().year);
      this.dateError.set('');
    }
  }

  protected closeDate(event: Event): void {
    if (!this.dateOpen()) return;
    event.preventDefault();
    event.stopPropagation();
    this.dateOpen.set(false);
    this.dateToggle().nativeElement.focus({ preventScroll: true });
  }

  protected selectEra(event: Event): void {
    const era = (event.target as HTMLSelectElement).value as EraId;
    this.era.set(era);
    this.year.set(eraOf(era).defaultYear);
    this.dateError.set('');
  }

  protected selectYear(event: Event): void {
    this.year.set((event.target as HTMLInputElement).valueAsNumber);
    this.dateError.set('');
  }

  protected jump(event: Event): void {
    event.preventDefault();
    const date = parseDate(`${this.era()}-${this.year()}`);
    if (!date) {
      this.dateError.set(`Вкажіть рік від 1 до ${this.maximumYear()}.`);
      return;
    }
    this.dateOpen.set(false);
    this.dateSelected.emit(date);
  }
}
