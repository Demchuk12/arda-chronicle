import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import { SNAPSHOT_PAIRS, type SnapshotPair } from '@features/historical-snapshots';
import { formatShort } from '@shared/lib';
import { BOOK_TITLES } from '@shared/model';

export type SnapshotSide = 'before' | 'after';

/** Presentational historical state comparison. The page owns date and camera. */
@Component({
  selector: 'ac-historical-snapshot-panel',
  templateUrl: './historical-snapshot-panel.html',
  styleUrls: ['./historical-snapshot-panel.scss', './historical-snapshot-content.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HistoricalSnapshotPanel {
  readonly pair = input<SnapshotPair>();
  readonly side = input<SnapshotSide>('before');

  readonly pairSelected = output<string>();
  readonly sideSelected = output<SnapshotSide>();
  readonly closed = output<void>();
  readonly backToList = output<void>();
  readonly shareRequested = output<MouseEvent>();

  protected readonly pairs = SNAPSHOT_PAIRS;
  protected readonly formatDate = formatShort;
  protected readonly bookTitles = BOOK_TITLES;
  private readonly injector = inject(Injector);
  private readonly heading = viewChild<ElementRef<HTMLElement>>('panelTitle');

  protected selectPair(id: string): void {
    this.pairSelected.emit(id);
    this.focusTitle();
  }

  protected back(): void {
    this.backToList.emit();
    this.focusTitle();
  }

  private focusTitle(): void {
    afterNextRender(() => this.heading()?.nativeElement.focus({ preventScroll: true }), {
      injector: this.injector,
    });
  }
}
