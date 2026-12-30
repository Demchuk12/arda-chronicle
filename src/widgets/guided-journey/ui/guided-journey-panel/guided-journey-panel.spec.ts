import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { findGuidedJourney } from '@features/guided-journey';
import { BOOK_TITLES } from '@shared/model';
import { beforeEach, describe, expect, it } from 'vitest';
import { GuidedJourneyPanel } from './guided-journey-panel';

describe('guided journey map key and leg disclosure', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter([])] }));
  it('filters the catalog, emits an exact visit, and supports clearing an empty result', () => {
    const fixture = TestBed.createComponent(GuidedJourneyPanel);
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    const input = host.querySelector<HTMLInputElement>('input[type="search"]')!;
    const query = (value: string) => {
      input.value = value;
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    };
    expect(host.querySelectorAll('.journey-choice')).toHaveLength(9);
    query('Imladris');
    expect(host.querySelectorAll('.journey-choice')).toHaveLength(2);
    const hits = Array.from(host.querySelectorAll<HTMLButtonElement>('.journey-hit'));
    expect(hits).toHaveLength(4);
    const selected: { journeySlug: string; stopSlug: string }[] = [];
    fixture.componentInstance.journeyEntrySelected.subscribe((entry) => selected.push(entry));
    hits.find((hit) => hit.textContent?.includes('2942'))!.click();
    expect(selected).toEqual([{ journeySlug: 'bilbo', stopSlug: 'bilbo-return-rivendell' }]);
    query('no results please');
    expect(host.querySelectorAll('.journey-choice')).toHaveLength(0);
    expect(host.querySelector('[role="status"]')?.textContent).toContain('Нічого не знайдено');
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(input.value).toBe('');
    expect(host.querySelectorAll('.journey-choice')).toHaveLength(9);
    query('Tarlang’s Neck');
    host.querySelector<HTMLButtonElement>('.journey-hit')!.click();
    expect(selected[1]).toEqual({
      journeySlug: 'aragorn-grey-company',
      stopSlug: 'aragorn-calembel',
    });
    host.querySelector<HTMLButtonElement>('.search-reset')!.click();
    fixture.detectChanges();
    expect(input.value).toBe('');
    expect(host.querySelectorAll('.journey-choice')).toHaveLength(9);
    fixture.destroy();
  });

  it('offers the exact battle article only during its related episode', () => {
    const f = TestBed.createComponent(GuidedJourneyPanel);
    f.componentRef.setInput('journey', findGuidedJourney('bilbo'));
    f.componentRef.setInput('stopIndex', 8);
    f.detectChanges();
    const host: HTMLElement = f.nativeElement;
    expect(host.querySelector('.related-battles a')?.getAttribute('href')).toBe(
      '/bytvy/five-armies',
    );
    f.componentRef.setInput('stopIndex', 7);
    f.detectChanges();
    expect(host.querySelector('.related-battles')).toBeNull();
    f.destroy();
  });

  it('offers only the chronicle rows genuinely related to the current episode', () => {
    const fixture = TestBed.createComponent(GuidedJourneyPanel);
    const journey = findGuidedJourney('bilbo')!;
    fixture.componentRef.setInput('journey', journey);
    fixture.componentRef.setInput('stopIndex', 7);
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    const links = Array.from(host.querySelectorAll('.related-events a'));
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/epokhy/third-age#event-quest-of-erebor',
      '/epokhy/third-age#event-smaug-esgaroth',
    ]);
    expect(host.querySelector('.related-events')?.textContent).toContain(
      'сам Більбо був біля Еребору',
    );
    fixture.componentRef.setInput('stopIndex', 8);
    fixture.detectChanges();
    expect(host.querySelector('.related-events')).toBeNull();
    expect(host.querySelector('.related-battles a')?.getAttribute('href')).toBe(
      '/bytvy/five-armies',
    );
    for (const [route, stop] of [
      ['feanor-exile', 'feanor-alqualonde'],
      ['fingolfin-ice', 'fingolfin-alqualonde'],
    ]) {
      const next = findGuidedJourney(route)!;
      fixture.componentRef.setInput('journey', next);
      fixture.componentRef.setInput(
        'stopIndex',
        next.stops.findIndex(({ slug }) => slug === stop),
      );
      fixture.detectChanges();
      expect(host.querySelector('.related-events a')?.getAttribute('href')).toBe(
        '/epokhy/years-of-the-trees#event-kinslaying',
      );
    }
    fixture.destroy();
  });

  it('links each Rivendell visit to its own year without changing the stop heading', () => {
    const fixture = TestBed.createComponent(GuidedJourneyPanel);
    const journey = findGuidedJourney('bilbo')!;
    fixture.componentRef.setInput('journey', journey);
    const host: HTMLElement = fixture.nativeElement;
    for (const [slug, year] of [
      ['bilbo-rivendell', 2941],
      ['bilbo-return-rivendell', 2942],
    ]) {
      const index = journey.stops.findIndex((stop) => stop.slug === slug);
      fixture.componentRef.setInput('stopIndex', index);
      fixture.detectChanges();
      expect(host.querySelector('.stop-place-link')?.getAttribute('href')).toBe(
        '/mistsia/rivendell?t=TA-' + year,
      );
      expect(host.querySelector('.stop-heading .date')?.textContent).toContain('Рівендел');
      expect(host.querySelector('.stop-title')?.textContent).toBe(journey.stops[index].title);
      expect(host.querySelector('.stop-place-link')?.textContent).toContain('Опис місця: Рівендел');
    }
    fixture.destroy();
  });

  it('links only existing named and attested waypoints, retaining the route caveat and date', () => {
    const fixture = TestBed.createComponent(GuidedJourneyPanel);
    const journey = findGuidedJourney('aragorn-grey-company')!;
    const index = journey.stops.findIndex((stop) => stop.slug === 'aragorn-calembel');
    const stop = journey.stops[index];
    fixture.componentRef.setInput('journey', journey);
    fixture.componentRef.setInput('stopIndex', index);
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    expect(host.querySelector('.waypoint-place-link')?.getAttribute('href')).toBe(
      '/mistsia/tarlangs-neck?t=TA-3019',
    );
    expect(host.querySelector('.waypoint-kind')?.textContent).toContain('9 березня 3019');
    expect(host.querySelector('.waypoint-explainer')?.textContent).toContain(
      'Координати реконструйовані',
    );
    const known = stop.via![0];
    fixture.componentRef.setInput('journey', {
      ...journey,
      stops: [
        {
          ...stop,
          placeSlug: 'unknown-stop',
          via: [
            known,
            { ...known, certainty: 'approximate' },
            { ...known, placeSlug: 'nonexistent-waypoint' },
            { ...known, placeSlug: undefined },
            { ...known, dateLabel: undefined },
          ],
        },
      ],
    });
    fixture.componentRef.setInput('stopIndex', 0);
    fixture.detectChanges();
    expect(host.querySelector('.stop-place-link')).toBeNull();
    const rows = Array.from(host.querySelectorAll('.waypoints > li'));
    expect(
      rows.map((row) => row.querySelector('.waypoint-place-link')?.getAttribute('href')),
    ).toEqual([
      '/mistsia/tarlangs-neck?t=TA-3019',
      undefined,
      undefined,
      undefined,
      '/mistsia/tarlangs-neck?t=TA-3019',
    ]);
    expect(rows[1].textContent).toContain('Умовний орієнтир');
    expect(rows[4].textContent).toContain('рік маршруту:');
    fixture.destroy();
  });

  it('explains line progress rather than certainty and shows no disclosure at the first stop', () => {
    const fixture = TestBed.createComponent(GuidedJourneyPanel);
    fixture.componentRef.setInput('journey', findGuidedJourney('frodo-sam'));
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    const key = host.querySelector('.route-key')!;
    expect(key.getAttribute('aria-label')).toBe('Умовні позначення маршруту');
    expect(key.textContent).toContain('Пройдено');
    expect(key.textContent).toContain('Попереду');
    expect(key.textContent).toContain('а не достовірність');
    expect(key.textContent).toContain('Номери — зупинки');
    expect(host.querySelector('.incoming-leg')).toBeNull();
    fixture.destroy();
  });

  it('discloses the ordered attested and approximate waypoints and their own citations', () => {
    const fixture = TestBed.createComponent(GuidedJourneyPanel);
    const journey = findGuidedJourney('frodo-sam')!;
    fixture.componentRef.setInput('journey', journey);
    fixture.componentRef.setInput('stopIndex', journey.stops.length - 1);
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    const disclosure = host.querySelector<HTMLDetailsElement>('.incoming-leg')!;
    expect(disclosure.open).toBe(false);
    expect(disclosure.querySelector('summary')?.textContent).toContain('Шлях до цієї зупинки');
    const rows = Array.from(disclosure.querySelectorAll('.waypoints > li'));
    const waypoints = journey.stops.at(-1)!.via!;
    expect(rows).toHaveLength(waypoints.length);
    for (const [i, waypoint] of waypoints.entries()) {
      expect(rows[i].getAttribute('data-certainty')).toBe(waypoint.certainty);
      expect(rows[i].querySelector('strong')?.textContent).toBe(waypoint.title);
      expect(rows[i].textContent).toContain(
        waypoint.certainty === 'attested' ? 'Засвідчені відвідини' : 'Умовний орієнтир',
      );
      if (waypoint.dateLabel) expect(rows[i].textContent).toContain(waypoint.dateLabel);
      for (const source of waypoint.sources) {
        expect(rows[i].querySelector('.waypoint-sources')?.textContent).toContain(
          BOOK_TITLES[source.book],
        );
        expect(rows[i].querySelector('.waypoint-sources')?.textContent).toContain(source.section);
      }
    }
    expect(host.querySelectorAll('.itinerary-stop')).toHaveLength(journey.stops.length);
    fixture.destroy();
  });

  it('closes the prior leg disclosure when moving to another waypoint-bearing stop', () => {
    const fixture = TestBed.createComponent(GuidedJourneyPanel);
    const journey = findGuidedJourney('frodo-sam')!;
    fixture.componentRef.setInput('journey', journey);
    fixture.componentRef.setInput('stopIndex', journey.stops.length - 1);
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    const previous = host.querySelector<HTMLDetailsElement>('.incoming-leg')!;
    previous.open = true;
    fixture.componentRef.setInput(
      'stopIndex',
      journey.stops.findIndex(({ slug }) => slug === 'frodo-black-gate'),
    );
    fixture.detectChanges();
    const next = host.querySelector<HTMLDetailsElement>('.incoming-leg')!;
    expect(next).not.toBe(previous);
    expect(next.open).toBe(false);
    expect(next.textContent).toContain('Мертвобагниці');
    expect(next.textContent).not.toContain('Едорас');
    fixture.destroy();
  });

  it('toggles overview without changing the selected stop and retains a native button', () => {
    const fixture = TestBed.createComponent(GuidedJourneyPanel);
    fixture.componentRef.setInput('journey', findGuidedJourney('frodo-sam'));
    fixture.componentRef.setInput('stopIndex', 3);
    fixture.detectChanges();
    let viewEvents = 0,
      stopEvents = 0;
    fixture.componentInstance.overviewToggle.subscribe(() => viewEvents++);
    fixture.componentInstance.stopSelected.subscribe(() => stopEvents++);
    const host: HTMLElement = fixture.nativeElement;
    const button = host.querySelector<HTMLButtonElement>('.overview-button')!;
    expect(button.getAttribute('aria-label')).toBe('Увесь маршрут');
    button.click();
    fixture.componentRef.setInput('overview', true);
    fixture.detectChanges();
    expect(button.getAttribute('aria-label')).toBe('До поточної зупинки');
    button.click();
    expect(viewEvents).toBe(2);
    expect(stopEvents).toBe(0);
    expect(host.querySelector('.counter')?.textContent).toContain('Зупинка 4 з 24');
    fixture.destroy();
  });
});
