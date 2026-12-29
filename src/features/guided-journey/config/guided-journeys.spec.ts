import { WORLD } from '@entities/atlas';
import { eventBySlug } from '@entities/event';
import { figureBySlug } from '@entities/figure';
import { placeBySlug, placeVisibleAt } from '@entities/place';
import { compareDates, formatParam, parseDate } from '@shared/lib';
import { BOOK_TITLES } from '@shared/model';
import { describe, expect, it } from 'vitest';
import { findGuidedJourney, GUIDED_JOURNEYS, journeyStopBySlug } from '../index';

describe('guided journeys', () => {
  it('has stable unique journey IDs and globally unique stop IDs', () => {
    expect(GUIDED_JOURNEYS.map(({ slug }) => slug)).toEqual([
      'frodo-sam',
      'bilbo',
      'great-journey',
      'beren-luthien',
    ]);
    const slugs = GUIDED_JOURNEYS.flatMap(({ stops }) => stops.map(({ slug }) => slug));
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const journey of GUIDED_JOURNEYS) {
      expect(findGuidedJourney(journey.slug)).toBe(journey);
      expect(journey.stops.length).toBeGreaterThanOrEqual(5);
      expect(journey.note).toBeTruthy();
      for (const stop of journey.stops) expect(journeyStopBySlug(journey, stop.slug)).toBe(stop);
      expect(journeyStopBySlug(journey, 'not-a-stop')).toBeUndefined();
    }
    expect(findGuidedJourney('not-a-journey')).toBeUndefined();
  });

  it('uses canonical map points and atlas-visible dates in chronological order', () => {
    for (const journey of GUIDED_JOURNEYS) {
      for (const [index, stop] of journey.stops.entries()) {
        const place = placeBySlug(stop.placeSlug);
        expect(place, stop.slug).toBeDefined();
        expect(stop.coords, stop.slug).toBe(place!.coords);
        expect(placeVisibleAt(place!, stop.date), stop.slug).toBe(true);
        expect(parseDate(formatParam(stop.date)), stop.slug).toEqual(stop.date);
        const [x, y] = stop.coords;
        expect(Number.isFinite(x) && Number.isFinite(y), stop.slug).toBe(true);
        expect(x).toBeGreaterThanOrEqual(WORLD.x);
        expect(x).toBeLessThanOrEqual(WORLD.x + WORLD.width);
        expect(y).toBeGreaterThanOrEqual(WORLD.y);
        expect(y).toBeLessThanOrEqual(WORLD.y + WORLD.height);
        if (index)
          expect(compareDates(journey.stops[index - 1].date, stop.date)).toBeLessThanOrEqual(0);
        expect(stop.title && stop.summary, stop.slug).toBeTruthy();
        expect(stop.sources.length, stop.slug).toBeGreaterThan(0);
        for (const { book, section } of stop.sources) {
          expect(BOOK_TITLES[book], stop.slug).toBeTruthy();
          expect(section, stop.slug).toBeTruthy();
        }
      }
    }
  });

  it('keeps intermediate geography sourced, finite and separate from numbered stops', () => {
    for (const journey of GUIDED_JOURNEYS) {
      for (const [index, stop] of journey.stops.entries()) {
        for (const waypoint of stop.via ?? []) {
          expect(index).toBeGreaterThan(0);
          expect(waypoint.title).toBeTruthy();
          expect(waypoint.sources.length).toBeGreaterThan(0);
          const [x, y] = waypoint.coords;
          expect(Number.isFinite(x) && Number.isFinite(y), waypoint.title).toBe(true);
          expect(x).toBeGreaterThanOrEqual(WORLD.x);
          expect(x).toBeLessThanOrEqual(WORLD.x + WORLD.width);
          expect(y).toBeGreaterThanOrEqual(WORLD.y);
          expect(y).toBeLessThanOrEqual(WORLD.y + WORLD.height);
          if (waypoint.certainty === 'attested') {
            const place = placeBySlug(waypoint.placeSlug!);
            expect(place).toBeDefined();
            expect(waypoint.coords).toBe(place!.coords);
            expect(placeVisibleAt(place!, stop.date)).toBe(true);
          } else expect(waypoint.placeSlug).toBeUndefined();
          for (const { book, section } of waypoint.sources) {
            expect(BOOK_TITLES[book]).toBeTruthy();
            expect(section).toBeTruthy();
          }
        }
      }
    }
  });

  it('preserves the original itinerary URLs and adds the documented return corridors', () => {
    const frodo = findGuidedJourney('frodo-sam')!;
    const returning = journeyStopBySlug(frodo, 'frodo-bywater')!;
    expect(frodo.stops).toHaveLength(22);
    expect(
      returning.via
        ?.filter(({ certainty }) => certainty === 'attested')
        .map(({ placeSlug }) => placeSlug),
    ).toEqual([
      'edoras',
      'helms-deep',
      'isengard',
      'rivendell',
      'ford-of-bruinen',
      'bree',
      'brandywine-bridge',
    ]);
    expect(returning.via?.some(({ certainty }) => certainty === 'approximate')).toBe(true);
    const bilbo = findGuidedJourney('bilbo')!;
    expect(bilbo.stops).toHaveLength(11);
    const forestGate = journeyStopBySlug(bilbo, 'bilbo-forest-gate')!;
    const back = journeyStopBySlug(bilbo, 'bilbo-return-rivendell')!;
    expect(Math.min(...back.via!.map(({ coords }) => coords[1]))).toBeLessThan(
      forestGate.coords[1] - 100,
    );
    expect(back.via?.every(({ certainty }) => certainty === 'approximate')).toBe(true);
  });

  it('records pivotal events in source chronology without inventing exact routes', () => {
    const frodo = findGuidedJourney('frodo-sam')!;
    expect(frodo.stops[0].placeSlug).toBe('shire');
    expect(frodo.stops.slice(1, 6).map(({ slug }) => slug)).toEqual([
      'frodo-bucklebury-ferry',
      'frodo-crickhollow',
      'frodo-old-man-willow',
      'frodo-bombadil',
      'frodo-barrow-downs',
    ]);
    expect(journeyStopBySlug(frodo, 'frodo-bucklebury-ferry')?.dateLabel).toBe('25 вересня 3018');
    expect(journeyStopBySlug(frodo, 'frodo-barrow-downs')?.dateLabel).toBe('28 вересня 3018');
    expect(journeyStopBySlug(frodo, 'frodo-orodruin')?.dateLabel).toBe('25 березня 3019');
    expect(journeyStopBySlug(frodo, 'frodo-black-gate')?.note).toContain('не проходять');
    expect(journeyStopBySlug(frodo, 'frodo-morgul')?.note).toContain('не входять');
    expect(frodo.stops.at(-1)?.placeSlug).toBe('bywater');

    const bilbo = findGuidedJourney('bilbo')!;
    expect(bilbo.stops[0].placeSlug).toBe(bilbo.stops.at(-1)?.placeSlug);
    expect(bilbo.stops.at(-1)?.date).toEqual({ era: 'TA', year: 2942 });
    expect(bilbo.stops.filter(({ placeSlug }) => placeSlug === 'rivendell')).toHaveLength(2);
    expect(journeyStopBySlug(bilbo, 'bilbo-forest-gate')?.note).toContain('не біля');

    const elves = findGuidedJourney('great-journey')!;
    expect(elves.stops.map(({ date }) => date.year)).toEqual([1105, 1115, 1125, 1132, 1140]);
    expect(elves.note).toContain('не єдину дорогу всіх ельфів');
    expect(
      elves.stops.every(
        ({ note, sources }) => !!note && sources.some(({ book }) => book === 'morgoths-ring'),
      ),
    ).toBe(true);
  });
  it('follows the eight sourced First Age stops of Beren and Lúthien without inventing a physical road to Mandos', () => {
    const route = findGuidedJourney('beren-luthien')!;
    expect(route.stops.map(({ placeSlug }) => placeSlug)).toEqual([
      'tarn-aeluin',
      'doriath',
      'menegroth',
      'nargothrond',
      'tol-sirion',
      'angband',
      'menegroth',
      'tol-galen',
    ]);
    expect(route.stops.map(({ date }) => formatParam(date))).toEqual([
      'FA-460',
      'FA-464',
      'FA-465',
      'FA-465',
      'FA-465',
      'FA-466',
      'FA-466',
      'FA-470',
    ]);
    expect(
      route.stops.every(
        ({ sources, dateLabel }) =>
          !dateLabel &&
          sources.some(({ book, section }) => book === 'silmarillion' && section.includes('19')) &&
          sources.some(({ book }) => book === 'war-of-the-jewels'),
      ),
    ).toBe(true);
    const forest = journeyStopBySlug(route, 'beren-doriath')!;
    expect(forest.note).toContain('не конкретну галявину');
    expect(forest.via).toHaveLength(1);
    expect(forest.via?.[0]).toMatchObject({
      title: 'Нан-Дунґортеб',
      certainty: 'approximate',
      coords: [172, 364],
    });
    const island = journeyStopBySlug(route, 'beren-tol-in-gaurhoth')!;
    expect(island.title).toContain('Тол-ін-Ґаурхот');
    expect(island.note).toContain('стала географічна назва');
    const liberation = eventBySlug('event-tol-sirion-freed')!;
    const luthien = figureBySlug('luthien')!;
    const timeline = luthien.timeline.find(({ eventSlug }) => eventSlug === liberation.slug);
    expect(timeline?.date).toEqual(island.date);
    expect(liberation.date).toEqual(island.date);
    expect(timeline?.placeSlug).toBe(island.placeSlug);
    expect(luthien.sources.some(({ book }) => book === 'war-of-the-jewels')).toBe(true);
    const home = route.stops.at(-1)!;
    expect(home.note).toContain('народженням Діора');
    expect(home.note).toContain('не позначає шлях до Чертогів Мандоса');
  });
});
