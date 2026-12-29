import { describe, expect, it } from 'vitest';
import { placeBySlug } from '../../place/config/places';
import { EVENTS, eventBySlug } from '../../event/config/events';
import { existsAt } from '../lib/existence';
import { ATLAS_GEOGRAPHY } from './atlas-geography';
import { GONDOR_JUNCTIONS } from './southern-gondor';

const river = (id: string) => ATLAS_GEOGRAPHY.rivers.find((r) => r.id === id)!;

describe('Harbor geography and chronology', () => {
  it('joins Poros to the precise lower Anduin centreline without moving the Sirith confluence', () => {
    expect(river('poros').d.endsWith(GONDOR_JUNCTIONS.porosAnduin)).toBe(true);
    expect(river('anduin').d).toContain(GONDOR_JUNCTIONS.porosAnduin);
    expect(river('anduin').d).toContain(GONDOR_JUNCTIONS.sirithAnduin);
    expect(
      ATLAS_GEOGRAPHY.roads
        .find((road) => road.id === 'harad-road')!
        .d.endsWith(placeBySlug('umbar')!.coords.join(' ')),
    ).toBe(true);
  });

  it('only shows the new western stream after inundation and Forlond at the attested date', () => {
    expect(existsAt(river('forlond-stream').exists, { era: 'FA', year: 587 })).toBe(false);
    expect(existsAt(river('forlond-stream').exists, { era: 'FA', year: 588 })).toBe(true);
    expect(existsAt(placeBySlug('forlond')!.exists, { era: 'TA', year: 1974 })).toBe(false);
    expect(existsAt(placeBySlug('forlond')!.exists, { era: 'TA', year: 1975 })).toBe(true);
    expect(placeBySlug('harlond-lindon')!.coords).not.toEqual(
      placeBySlug('harlond-gondor')!.coords,
    );
  });

  it('keeps the two Mithlond shores tied to one historic haven and separates the delta date', () => {
    expect(placeBySlug('mithlond-north-bank')!.coords[1]).toBeLessThan(511);
    expect(placeBySlug('mithlond-south-bank')!.coords[1]).toBeGreaterThan(511);
    expect(existsAt(placeBySlug('ethir-anduin')!.exists, { era: 'SA', year: 3319 })).toBe(false);
    expect(existsAt(placeBySlug('ethir-anduin')!.exists, { era: 'SA', year: 3320 })).toBe(true);
  });

  it('uses sourced dated events for the three places', () => {
    expect(EVENTS.findIndex((event) => event.slug === 'event-castamir-heirs-umbar')).toBeLessThan(
      EVENTS.findIndex((event) => event.slug === 'event-shire-founding'),
    );
    for (const [slug, era, year, place] of [
      ['event-numenoreans-mithlond', 'SA', 600, 'grey-havens'],
      ['event-umbar-stronghold', 'SA', 2280, 'umbar'],
      ['event-umbar-conquest', 'TA', 933, 'umbar'],
      ['event-castamir-heirs-umbar', 'TA', 1448, 'umbar'],
      ['event-fleet-lindon', 'TA', 1975, 'grey-havens'],
      ['event-pelargir-fleet', 'TA', 3019, 'pelargir'],
    ] as const) {
      const event = eventBySlug(slug)!;
      expect(event.date).toEqual({ era, year });
      expect(event.placeSlug).toEqual(place);
      expect(event.sources.length).toBeGreaterThan(0);
    }
  });
});
