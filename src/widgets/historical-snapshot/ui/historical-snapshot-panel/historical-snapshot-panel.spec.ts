import { TestBed } from '@angular/core/testing';
import { SNAPSHOT_PAIRS } from '@features/historical-snapshots';
import { formatShort } from '@shared/lib';
import { BOOK_TITLES } from '@shared/model';
import { describe, expect, it } from 'vitest';
import { HistoricalSnapshotPanel, type SnapshotSide } from './historical-snapshot-panel';

describe('HistoricalSnapshotPanel', () => {
  it('lists every canonical pair in order and emits the chosen preset id', () => {
    const fixture = TestBed.createComponent(HistoricalSnapshotPanel);
    let selected = '';
    fixture.componentInstance.pairSelected.subscribe((id) => (selected = id));
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    const rows = Array.from(host.querySelectorAll<HTMLButtonElement>('.snapshot-choice'));
    expect(rows).toHaveLength(6);
    rows.forEach((row, index) => {
      expect(row.textContent).toContain(SNAPSHOT_PAIRS[index].title);
      expect(row.textContent).toContain(formatShort(SNAPSHOT_PAIRS[index].from));
      expect(row.textContent).toContain(formatShort(SNAPSHOT_PAIRS[index].to));
    });
    rows[2].click();
    expect(selected).toBe(SNAPSHOT_PAIRS[2].id);
    fixture.destroy();
  });

  it('shows the before/after dates, accurate pressed state and cited uncertainty', () => {
    const fixture = TestBed.createComponent(HistoricalSnapshotPanel);
    const pair = SNAPSHOT_PAIRS[4];
    const actions: SnapshotSide[] = [];
    fixture.componentInstance.sideSelected.subscribe((side) => actions.push(side));
    fixture.componentRef.setInput('pair', pair);
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    const buttons = Array.from(host.querySelectorAll<HTMLButtonElement>('.snapshot-side'));
    expect(buttons[0].textContent).toContain(formatShort(pair.from));
    expect(buttons[1].textContent).toContain(formatShort(pair.to));
    expect(buttons.map((button) => button.getAttribute('aria-pressed'))).toEqual(['true', 'false']);
    buttons[1].click();
    expect(actions).toEqual(['after']);
    // The panel requests the state; only a controller input update changes the selected side.
    expect(buttons[0].getAttribute('aria-pressed')).toBe('true');
    fixture.componentRef.setInput('side', 'after');
    fixture.detectChanges();
    expect(buttons.map((button) => button.getAttribute('aria-pressed'))).toEqual(['false', 'true']);
    expect(host.querySelector('.event-date')?.textContent).toContain(pair.dateLabel);
    expect(host.querySelector('.uncertainty')?.textContent).toContain(pair.note);
    for (const source of pair.sources) {
      expect(host.querySelector('.sources')?.textContent).toContain(BOOK_TITLES[source.book]);
      expect(host.querySelector('.sources')?.textContent).toContain(source.section);
    }
    fixture.destroy();
  });

  it('requests sharing, back and close independently without launching a cinematic', () => {
    const fixture = TestBed.createComponent(HistoricalSnapshotPanel);
    fixture.componentRef.setInput('pair', SNAPSHOT_PAIRS[0]);
    const events: string[] = [];
    fixture.componentInstance.shareRequested.subscribe(() => events.push('share'));
    fixture.componentInstance.backToList.subscribe(() => events.push('back'));
    fixture.componentInstance.closed.subscribe(() => events.push('close'));
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    host.querySelector<HTMLButtonElement>('.share-button')!.click();
    host.querySelector<HTMLButtonElement>('[aria-label="До списку порівнянь"]')!.click();
    host.querySelector<HTMLButtonElement>('[aria-label="Закрити порівняння"]')!.click();
    expect(events).toEqual(['share', 'back', 'close']);
    fixture.destroy();
  });
});
