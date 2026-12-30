import { ATLAS_GEOGRAPHY, WORLD } from '@entities/atlas';
import { battleBySlug } from '@entities/battle';
import { ERA_ENTRIES } from '@entities/era';
import { eventBySlug } from '@entities/event';
import { figureBySlug } from '@entities/figure';
import { placeBySlug, placeVisibleAt } from '@entities/place';
import { compareDates, formatParam, parseDate } from '@shared/lib';
import { BOOK_TITLES } from '@shared/model';
import { describe, expect, it } from 'vitest';
import {
  findGuidedJourney,
  GUIDED_JOURNEYS,
  journeyStopBySlug,
  journeysVisitingPlace,
  journeysForFigure,
  journeysForChronicleEntry,
  journeyEpisodeReferences,
} from '../index';

describe('guided journeys', () => {
  it('connects only explicitly related battle/event records with matching historical dates', () => {
    const visits = (kind: 'event' | 'battle', slug: string) =>
      journeysForChronicleEntry(kind, slug).map(({ journey, stop }) => [
        journey.slug,
        stop.slug,
        formatParam(stop.date),
      ]);
    expect(visits('battle', 'five-armies')).toEqual([['bilbo', 'bilbo-ravenhill', 'TA-2941']]);
    expect(visits('battle', 'pelennor')).toEqual([
      ['aragorn-grey-company', 'aragorn-harlond', 'TA-3019'],
    ]);
    expect(visits('event', 'event-kinslaying')).toEqual([
      ['feanor-exile', 'feanor-alqualonde', 'YT-1495'],
      ['fingolfin-ice', 'fingolfin-alqualonde', 'YT-1495'],
    ]);
    expect(visits('event', 'event-first-sunrise')).toEqual([
      ['fingolfin-ice', 'fingolfin-mithrim', 'FA-1'],
    ]);
    expect(visits('event', 'event-smaug-esgaroth')).toEqual([['bilbo', 'bilbo-erebor', 'TA-2941']]);
    expect(visits('event', 'event-fellowship-lorien')).toEqual([
      ['frodo-sam', 'frodo-lorien', 'TA-3019'],
    ]);
    expect(visits('event', 'event-ring-destroyed')).toEqual([
      ['frodo-sam', 'frodo-orodruin', 'TA-3019'],
    ]);
    expect(visits('event', 'event-pelargir-fleet')).toEqual([
      ['aragorn-grey-company', 'aragorn-pelargir', 'TA-3019'],
    ]);
    expect(visits('battle', 'hornburg')).toEqual([
      ['three-hunters', 'hunters-hornburg', 'TA-3019'],
    ]);
    expect(visits('event', 'event-breaking-fellowship')).toEqual([
      ['frodo-sam', 'frodo-parth-galen', 'TA-3019'],
      ['three-hunters', 'hunters-parth-galen', 'TA-3019'],
    ]);
    expect(visits('event', 'event-ent-march-isengard')).toEqual([
      ['three-hunters', 'hunters-isengard', 'TA-3019'],
    ]);
    for (const slug of ['morannon', 'bywater-battle', 'unknown'])
      expect(visits('battle', slug)).toEqual([]);
    for (const slug of [
      'event-assaults-lorien',
      'event-ring-forged',
      'event-fall-of-amon-sul',
      'unknown',
    ])
      expect(visits('event', slug)).toEqual([]);
    let total = 0;
    for (const journey of GUIDED_JOURNEYS)
      for (const stop of journey.stops) {
        const refs = stop.related ?? [];
        total += refs.length;
        expect(journeyEpisodeReferences(stop)).toHaveLength(refs.length);
        for (const ref of refs) {
          const entry = ref.kind === 'battle' ? battleBySlug(ref.slug) : eventBySlug(ref.slug);
          expect(entry, ref.slug).toBeDefined();
          expect(compareDates(entry!.date, stop.date), ref.slug).toBe(0);
          expect(
            entry!.sources.some((s) => stop.sources.some((t) => s.book === t.book)),
            ref.slug,
          ).toBe(true);
          expect(ref.note).toBeTruthy();
          expect(journeysForChronicleEntry(ref.kind, ref.slug).some((x) => x.stop === stop)).toBe(
            true,
          );
          if (ref.kind === 'event')
            expect(
              ERA_ENTRIES.some((e) => e.keyEvents.includes(ref.slug)),
              ref.slug,
            ).toBe(true);
        }
      }
    expect(total).toBe(20);
    const good = findGuidedJourney('bilbo')!.stops.find((s) => s.slug === 'bilbo-ravenhill')!;
    expect(journeyEpisodeReferences({ ...good, date: { era: 'TA', year: 3019 } })).toEqual([]);
  });

  it('links registered participants to their own entry episodes without unrelated mentions', () => {
    const entries = (figure: string) =>
      journeysForFigure(figure).map(({ journey, stop }) => [
        journey.slug,
        stop.slug,
        formatParam(stop.date),
      ]);
    expect(entries('aragorn')).toEqual([
      ['frodo-sam', 'frodo-bree', 'TA-3018'],
      ['aragorn-grey-company', 'aragorn-hornburg', 'TA-3019'],
      ['three-hunters', 'hunters-parth-galen', 'TA-3019'],
    ]);
    expect(entries('legolas')).toEqual([
      ['frodo-sam', 'frodo-rivendell', 'TA-3018'],
      ['aragorn-grey-company', 'aragorn-hornburg', 'TA-3019'],
      ['three-hunters', 'hunters-parth-galen', 'TA-3019'],
    ]);
    expect(entries('gandalf')).toEqual([
      ['frodo-sam', 'frodo-rivendell', 'TA-3018'],
      ['bilbo', 'bilbo-shire', 'TA-2941'],
      ['three-hunters', 'hunters-fangorn', 'TA-3019'],
    ]);
    expect(entries('merry')).toEqual([['frodo-sam', 'frodo-bucklebury-ferry', 'TA-3018']]);
    expect(entries('gollum')).toEqual([['frodo-sam', 'frodo-emyn-muil', 'TA-3019']]);
    expect(entries('luthien')).toEqual([['beren-luthien', 'beren-doriath', 'FA-464']]);
    expect(entries('finrod').map(([route, stop]) => [route, stop])).toEqual([
      ['beren-luthien', 'beren-nargothrond'],
      ['fingolfin-ice', 'fingolfin-helcaraxe'],
    ]);
    expect(journeysForFigure('thingol')[0].participant.note).toContain('не пливе до Аману');
    expect(journeysForFigure('boromir')[0].participant.note).toContain('Парта-Ґалена');
    for (const slug of ['elrond', 'bard', 'sauron', 'unknown', ''])
      expect(entries(slug)).toEqual([]);
    let total = 0;
    for (const journey of GUIDED_JOURNEYS) {
      const participants = journey.participants ?? [];
      expect(participants.length).toBeGreaterThan(0);
      expect(new Set(participants.map((x) => x.figureSlug)).size).toBe(participants.length);
      total += participants.length;
      for (const entry of participants) {
        expect(figureBySlug(entry.figureSlug), entry.figureSlug).toBeDefined();
        const stop = journeyStopBySlug(journey, entry.entryStopSlug);
        expect(stop?.sources.length).toBeGreaterThan(0);
        expect(entry.note).toBeTruthy();
        expect(
          journeysForFigure(entry.figureSlug).some((x) => x.stop === stop && x.journey === journey),
        ).toBe(true);
      }
    }
    expect(total).toBe(32);
  });

  it('finds repeated stops and attested via anchors without treating schematic bends as visits', () => {
    const r = journeysVisitingPlace('rivendell');
    expect(
      r
        .filter((x) => x.journey.slug === 'bilbo')
        .map((x) => [x.kind, x.stop.slug, formatParam(x.stop.date)]),
    ).toEqual([
      ['stop', 'bilbo-rivendell', 'TA-2941'],
      ['stop', 'bilbo-return-rivendell', 'TA-2942'],
    ]);
    expect(
      r.filter((x) => x.journey.slug === 'frodo-sam').map((x) => [x.kind, x.stop.slug]),
    ).toEqual([
      ['stop', 'frodo-rivendell'],
      ['waypoint', 'frodo-bywater'],
    ]);
    const [pass] = journeysVisitingPlace('tarlangs-neck');
    expect(pass).toMatchObject({
      kind: 'waypoint',
      title: 'Шия Тарланґа',
      dateLabel: '9 березня 3019',
      journey: { slug: 'aragorn-grey-company' },
      stop: { slug: 'aragorn-calembel' },
    });
    expect(journeysVisitingPlace('gondolin').map((x) => [x.kind, x.stop.slug])).toEqual([
      ['stop', 'tuor-gondolin'],
    ]);
    expect(journeysVisitingPlace('ringlo-vale')).toEqual([]);
    expect(journeysVisitingPlace('')).toEqual([]);
    expect(journeysVisitingPlace('not-a-place')).toEqual([]);
    for (const journey of GUIDED_JOURNEYS)
      for (const stop of journey.stops) {
        const hits = journeysVisitingPlace(stop.placeSlug);
        expect(
          hits.some((x) => x.kind === 'stop' && x.stop === stop && x.journey === journey),
        ).toBe(true);
        expect(new Set(hits.map((x) => x.id)).size).toBe(hits.length);
        for (const waypoint of stop.via ?? [])
          if (waypoint.certainty === 'attested' && waypoint.placeSlug)
            expect(
              journeysVisitingPlace(waypoint.placeSlug).some(
                (x) => x.kind === 'waypoint' && x.stop === stop && x.title === waypoint.title,
              ),
            ).toBe(true);
      }
  });

  it('keeps the Three Hunters on the west bank and records the documented Rohan itinerary', () => {
    const route = findGuidedJourney('three-hunters')!;
    expect(route.stops.map(({ placeSlug }) => placeSlug)).toEqual([
      'parth-galen',
      'fangorn',
      'edoras',
      'helms-deep',
      'isengard',
    ]);
    expect(route.stops.map(({ dateLabel }) => dateLabel)).toEqual([
      '26 лютого 3019',
      '30 лютого – 1 березня 3019',
      '2 березня 3019',
      '3–4 березня 3019',
      '5 березня 3019',
    ]);
    expect(
      route.stops.every(
        ({ date, sources }) =>
          formatParam(date) === 'TA-3019' &&
          sources.some(({ book }) => book === 'lotr-appendices') &&
          sources.some(({ book }) => book === 'lotr-tt'),
      ),
    ).toBe(true);
    expect(route.note).toContain('календаря Гобітанії');
    expect(route.stops[1].note).toContain('не точне місце');
    expect(route.stops[1].coords[0]).toBeLessThan(route.stops[0].coords[0]);
    expect(route.stops[2].coords[1]).toBeGreaterThan(route.stops[1].coords[1]);
    expect(route.stops[3].coords[0]).toBeLessThan(route.stops[2].coords[0]);
    expect(route.stops[3].via).toBeUndefined();
    const pursuit = route.stops[1].via!;
    expect(pursuit.map(({ placeSlug }) => placeSlug)).toEqual([
      'east-wall-rohan',
      'eastemnet-downs',
    ]);
    expect(pursuit.map(({ dateLabel }) => dateLabel)).toEqual([
      '27 лютого 3019',
      '29–30 лютого 3019',
    ]);
    let lastX = route.stops[0].coords[0];
    for (const waypoint of pursuit) {
      expect(waypoint.certainty).toBe('attested');
      expect(waypoint.coords).toBe(placeBySlug(waypoint.placeSlug!)!.coords);
      expect(waypoint.coords[0]).toBeLessThan(lastX);
      lastX = waypoint.coords[0];
    }
    expect(route.stops[1].coords[0]).toBeLessThan(lastX);

    const ford = route.stops[4].via![0];
    expect(ford.coords).toBe(placeBySlug('fords-of-isen')!.coords);
    expect(ford.certainty).toBe('attested');
    expect(ford.coords[1]).toBeLessThan(route.stops[3].coords[1]);
    expect(ford.coords[1]).toBeGreaterThan(route.stops[4].coords[1]);
    expect(
      journeysVisitingPlace('fords-of-isen').some(
        (entry) => entry.journey === route && entry.kind === 'waypoint',
      ),
    ).toBe(true);
    expect(journeysForFigure('merry').some((entry) => entry.journey === route)).toBe(false);
  });

  it('follows the Grey Company through the mountain pass, southern Gondor and upriver to Harlond', () => {
    const route = findGuidedJourney('aragorn-grey-company')!;
    expect(route.stops.map(({ placeSlug }) => placeSlug)).toEqual([
      'helms-deep',
      'dunharrow',
      'dark-door',
      'erech',
      'calembel',
      'ethring',
      'linhir',
      'pelargir',
      'harlond-gondor',
    ]);
    expect(route.stops.map(({ dateLabel }) => dateLabel)).toEqual([
      '7 березня 3019',
      '7 березня 3019',
      '8 березня 3019',
      '8 березня 3019, опівночі',
      '9 березня 3019',
      '10 березня 3019',
      '11 березня 3019',
      '13 березня 3019',
      '15 березня 3019',
    ]);
    expect(
      route.stops.every(
        ({ date, sources }) =>
          formatParam(date) === 'TA-3019' &&
          sources.some(({ book }) => book === 'lotr-appendices') &&
          sources.some(({ book }) => book === 'lotr-rotk'),
      ),
    ).toBe(true);
    expect(route.stops[2].via?.map(({ placeSlug }) => placeSlug)).toEqual(['dimholt']);
    expect(route.stops[3].via).toBeUndefined();
    const tarlang = route.stops[4].via![0];
    expect(tarlang).toMatchObject({
      placeSlug: 'tarlangs-neck',
      certainty: 'attested',
      coords: [980, 1000],
      dateLabel: '9 березня 3019',
    });
    expect(tarlang.coords).toBe(placeBySlug('tarlangs-neck')!.coords);
    expect(route.stops[3].note).toContain('підземну трасу не реконструйовано');
    expect(route.note).toContain('не прибувають на Пеленнор');
    expect(route.stops[7].summary).toContain('відпускає їх');
    const river = route.stops[8].via!;
    expect(river.every(({ certainty }) => certainty === 'approximate')).toBe(true);
    expect(river.every(({ coords }, i) => i === 0 || coords[1] < river[i - 1].coords[1])).toBe(
      true,
    );
    expect(river[0].coords).toEqual([1219, 1163]);
    expect(river.at(-1)?.coords).toEqual([1274, 1023]);
    expect(ATLAS_GEOGRAPHY.rivers.find(({ id }) => id === 'anduin')!.d).toContain('1219 1163');
  });

  it('keeps Tuor on the 495 land itinerary and uses the actual Sirion ford', () => {
    const route = findGuidedJourney('tuor-gondolin')!;
    expect(route.stops.map(({ placeSlug }) => placeSlug)).toEqual([
      'androth',
      'annon-in-gelydh',
      'vinyamar',
      'woods-of-nuath',
      'ivrin-north-bank',
      'old-south-road',
      'brithiach',
      'gondolin',
    ]);
    expect(route.stops.every(({ date }) => formatParam(date) === 'FA-495')).toBe(true);
    expect(route.note).toContain('496');
    expect(route.note).toContain('Морська подорож Воронве');
    expect(route.stops[4].coords).not.toEqual(placeBySlug('ivrin')!.coords);
    expect(route.stops[5].coords).not.toEqual(placeBySlug('tol-sirion')!.coords);
    expect(ATLAS_GEOGRAPHY.rivers.find(({ id }) => id === 'sirion')!.d).toContain(
      'T22 377 Q18 404 43 427',
    );
    const t = 0.6;
    const [x, y] = route.stops[6].coords;
    expect(x).toBeCloseTo((1 - t) ** 2 * 22 + 2 * t * (1 - t) * 18 + t * t * 43, 6);
    expect(y).toBeCloseTo((1 - t) ** 2 * 377 + 2 * t * (1 - t) * 404 + t * t * 427, 6);
    expect(route.stops.at(-1)!.via!.map(({ certainty }) => certainty)).toEqual([
      'approximate',
      'approximate',
      'approximate',
    ]);
    expect(
      route.stops.every(
        ({ placeSlug }) => !placeVisibleAt(placeBySlug(placeSlug)!, { era: 'SA', year: 1 }),
      ),
    ).toBe(true);
  });

  it('has stable unique journey IDs and globally unique stop IDs', () => {
    expect(GUIDED_JOURNEYS.map(({ slug }) => slug)).toEqual([
      'frodo-sam',
      'bilbo',
      'great-journey',
      'beren-luthien',
      'feanor-exile',
      'fingolfin-ice',
      'tuor-gondolin',
      'aragorn-grey-company',
      'three-hunters',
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
    expect(frodo.stops).toHaveLength(24);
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
    expect(journeyStopBySlug(frodo, 'frodo-henneth-annun')?.dateLabel).toBe('7 березня 3019');
    expect(journeyStopBySlug(frodo, 'frodo-ithilien-crossroads')?.dateLabel).toBe(
      '10 березня 3019',
    );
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

  it('keeps the sea voyage and grinding ice separate within the Annals chronology', () => {
    const sea = findGuidedJourney('feanor-exile')!;
    const ice = findGuidedJourney('fingolfin-ice')!;
    expect(sea.stops.map(({ placeSlug }) => placeSlug)).toEqual([
      'tirion',
      'alqualonde',
      'araman',
      'losgar',
      'mithrim-north-bank',
    ]);
    expect(ice.stops.map(({ placeSlug }) => placeSlug)).toEqual([
      'alqualonde',
      'araman',
      'helcaraxe',
      'lammoth',
      'mithrim-north-bank',
    ]);
    expect(sea.stops.map(({ date }) => formatParam(date))).toEqual([
      'YT-1495',
      'YT-1495',
      'YT-1496',
      'YT-1497',
      'YT-1497',
    ]);
    expect(ice.stops.map(({ date }) => formatParam(date))).toEqual([
      'YT-1495',
      'YT-1496',
      'YT-1497',
      'YT-1500',
      'FA-1',
    ]);
    expect(
      journeyStopBySlug(sea, 'feanor-losgar')?.via?.map(({ coords }) => coords),
    ).toContainEqual([-550, 300]);
    expect(
      journeyStopBySlug(ice, 'fingolfin-helcaraxe')?.via?.map(({ coords }) => coords),
    ).toContainEqual([-399, 43]);
    expect(
      journeyStopBySlug(ice, 'fingolfin-lammoth')?.via?.map(({ coords }) => coords),
    ).toContainEqual([-288, 6]);
    expect(ice.note).toContain('не суцільний льодовий міст');
    expect(sea.note).toContain('не пливло з ними');
    for (const route of [sea, ice]) {
      for (const item of route.stops) {
        expect(item.sources.some(({ book }) => book === 'silmarillion')).toBe(true);
        expect(
          item.sources.some(({ book }) => book === 'morgoths-ring' || book === 'war-of-the-jewels'),
        ).toBe(true);
      }
    }
    expect(placeVisibleAt(placeBySlug('helcaraxe')!, { era: 'YT', year: 1500 })).toBe(true);
    expect(placeVisibleAt(placeBySlug('helcaraxe')!, { era: 'FA', year: 587 })).toBe(true);
    expect(placeVisibleAt(placeBySlug('helcaraxe')!, { era: 'FA', year: 588 })).toBe(false);
    expect(placeVisibleAt(placeBySlug('helcaraxe')!, { era: 'YL', year: 1000 })).toBe(false);
    expect(placeVisibleAt(placeBySlug('araman')!, { era: 'SA', year: 3319 })).toBe(true);
    expect(placeVisibleAt(placeBySlug('araman')!, { era: 'SA', year: 3320 })).toBe(false);
  });
});
