import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { EraDetailPage } from './era-detail-page';

describe('chronicle event links', () => {
  it('shows exact journey episodes alongside existing map links', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(EraDetailPage);
    const host: HTMLElement = fixture.nativeElement;
    fixture.componentRef.setInput('slug', 'third-age');
    fixture.detectChanges();
    const event = host.querySelector('#event-pelargir-fleet')!;
    expect(event.querySelector('.timeline-jump')).not.toBeNull();
    const query = new URL(
      event.querySelector('.event-journeys a')!.getAttribute('href')!,
      'https://example.test',
    ).searchParams;
    expect([query.get('journey'), query.get('stop'), query.get('t')]).toEqual([
      'aragorn-grey-company',
      'aragorn-pelargir',
      'TA-3019',
    ]);
    expect(host.querySelector('#event-gladden-fields .event-journeys')).toBeNull();
    fixture.componentRef.setInput('slug', 'years-of-the-trees');
    fixture.detectChanges();
    const row = host.querySelector('#event-kinslaying');
    expect(row?.querySelectorAll('.event-journeys a')).toHaveLength(2);
    fixture.destroy();
  });
});
