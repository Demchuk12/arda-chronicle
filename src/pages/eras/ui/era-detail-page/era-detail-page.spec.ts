import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { describe, expect, it } from 'vitest';
import { EraDetailPage } from './era-detail-page';

describe('chronicle event links', () => {
  it('focuses the requested event after a lazy-route render and on a same-page fragment change', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(
          [{ path: 'epokhy/:slug', loadComponent: async () => EraDetailPage }],
          withComponentInputBinding(),
        ),
      ],
    });
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/epokhy/third-age#event-smaug-esgaroth', EraDetailPage);
    const host = harness.routeNativeElement!;
    const first = host.querySelector('#event-smaug-esgaroth')!;
    expect(first.getAttribute('tabindex')).toBe('-1');
    expect(first.classList.contains('fragment-target')).toBe(true);
    expect(first.ownerDocument.activeElement).toBe(first);

    await harness.navigateByUrl('/epokhy/third-age#event-pelargir-fleet', EraDetailPage);
    const second = host.querySelector('#event-pelargir-fleet')!;
    expect(second.classList.contains('fragment-target')).toBe(true);
    expect(first.classList.contains('fragment-target')).toBe(false);
    expect(second.ownerDocument.activeElement).toBe(second);

    await harness.navigateByUrl('/epokhy/third-age#nonexistent-event', EraDetailPage);
    expect(host.querySelector('.fragment-target')).toBeNull();
  });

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
