import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { FigureDetailPage } from './figure-detail-page';

describe('figure journey links', () => {
  it('renders multiple document-backed entry points and reacts to figure changes', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(FigureDetailPage);
    const host: HTMLElement = fixture.nativeElement;
    const query = () =>
      Array.from(host.querySelectorAll('.figure-journeys a')).map(
        (a) => new URL(a.getAttribute('href')!, 'https://example.test').searchParams,
      );
    fixture.componentRef.setInput('slug', 'aragorn');
    fixture.detectChanges();
    expect(query().map((p) => [p.get('journey'), p.get('stop'), p.get('t')])).toEqual([
      ['frodo-sam', 'frodo-bree', 'TA-3018'],
      ['aragorn-grey-company', 'aragorn-hornburg', 'TA-3019'],
      ['three-hunters', 'hunters-parth-galen', 'TA-3019'],
    ]);
    expect(host.querySelector('.figure-journeys')?.textContent).toContain('Від зустрічі в Брі');
    fixture.componentRef.setInput('slug', 'luthien');
    fixture.detectChanges();
    expect(query()[0].get('stop')).toBe('beren-doriath');
    expect(query()[0].get('t')).toBe('FA-464');
    fixture.componentRef.setInput('slug', 'elrond');
    fixture.detectChanges();
    expect(host.querySelector('.figure-journeys')).toBeNull();
    fixture.destroy();
  });
});
