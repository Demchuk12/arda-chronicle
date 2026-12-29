import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import { placeBySlug, placeNameAt } from '@entities/place';
import { GUIDED_JOURNEYS, type GuidedJourney } from '@features/guided-journey';
import { formatShort } from '@shared/lib';
import { BOOK_TITLES } from '@shared/model';

@Component({
  selector: 'ac-guided-journey-panel',
  templateUrl: './guided-journey-panel.html',
  styleUrls: ['./guided-journey-panel.scss', './guided-journey-content.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GuidedJourneyPanel {
  readonly journey = input<GuidedJourney>();
  readonly stopIndex = input(0);
  readonly playing = input(false);

  readonly journeySelected = output<string>();
  readonly stopSelected = output<number>();
  readonly playbackToggle = output<void>();
  readonly closed = output<void>();
  readonly backToList = output<void>();

  protected readonly journeys = GUIDED_JOURNEYS;
  protected readonly bookTitles = BOOK_TITLES;
  protected readonly currentStop = computed(() => this.journey()?.stops[this.stopIndex()]);
  protected readonly lastStop = computed(
    () => this.stopIndex() === (this.journey()?.stops.length ?? 0) - 1,
  );
  protected readonly currentDate = computed(() => {
    const stop = this.currentStop();
    return stop ? (stop.dateLabel ?? formatShort(stop.date)) : '';
  });
  protected readonly stopLocation = computed(() => {
    const stop = this.currentStop();
    const place = stop ? placeBySlug(stop.placeSlug) : undefined;
    return stop && place ? placeNameAt(place, stop.date).uk : '';
  });
  protected readonly playLabel = computed(() =>
    this.playing()
      ? 'Призупинити подорож'
      : this.lastStop()
        ? 'Почати подорож спочатку'
        : 'Відтворити подорож',
  );

  private readonly injector = inject(Injector);
  private readonly title = viewChild<ElementRef<HTMLElement>>('panelTitle');
  private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');
  private readonly stopTitle = viewChild<ElementRef<HTMLElement>>('stopTitle');

  protected selectJourney(slug: string): void {
    this.journeySelected.emit(slug);
    this.focusAfterRender(this.title);
  }

  protected back(): void {
    this.backToList.emit();
    this.focusAfterRender(this.title);
  }

  protected selectStop(index: number, fromItinerary = false): void {
    if (index < 0 || index >= (this.journey()?.stops.length ?? 0)) return;
    this.stopSelected.emit(index);
    afterNextRender(
      () => {
        this.scroller()?.nativeElement.scrollTo({ top: 0 });
        if (fromItinerary) this.stopTitle()?.nativeElement.focus({ preventScroll: true });
      },
      { injector: this.injector },
    );
  }

  private focusAfterRender(target: () => ElementRef<HTMLElement> | undefined): void {
    afterNextRender(() => target()?.nativeElement.focus({ preventScroll: true }), {
      injector: this.injector,
    });
  }
}
