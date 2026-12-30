import { describe, expect, it } from 'vitest';
import { ATLAS_GEOGRAPHY } from './atlas-geography';
import { ITHILIEN_JUNCTIONS } from './ithilien';
import { placeBySlug } from '../../place/config/places';

const road = (id: string) => ATLAS_GEOGRAPHY.roads.find((entry) => entry.id === id)!.d;
const river = (id: string) => ATLAS_GEOGRAPHY.rivers.find((entry) => entry.id === id)!.d;

describe('Ithilien source-based geography', () => {
  it('joins the Morgulduin south of Osgiliath and connects both road crossings', () => {
    const j = ITHILIEN_JUNCTIONS;
    expect(river('morgulduin').endsWith(j.morgulduinAnduin)).toBe(true);
    expect(river('anduin')).toContain(j.morgulduinAnduin);
    expect(road('gondor-road')).toContain(j.morgulBridge);
    expect(river('morgulduin')).toContain(j.morgulBridge);
    expect(road('harad-road')).toContain(j.southRoadRiver);
    expect(river('morgulduin')).toContain(j.southRoadRiver);
    expect(road('ithilien-north-road').endsWith(j.crossroads)).toBe(true);
    expect(road('harad-road').startsWith('M' + j.crossroads)).toBe(true);
    expect(road('gondor-road')).toContain(j.crossroads);
    expect(placeBySlug('ithilien-crossroads')!.coords.join(' ')).toBe(j.crossroads);
  });
  it('places the named refuge northwest of the crossroads and south of Black Gate', () => {
    const refuge = placeBySlug('henneth-annun')!;
    expect(river('henneth-stream')).toContain(refuge.coords.join(' '));
    expect(refuge.coords[0]).toBeLessThan(placeBySlug('ithilien-crossroads')!.coords[0]);
    expect(refuge.coords[1]).toBeLessThan(placeBySlug('ithilien-crossroads')!.coords[1]);
    expect(refuge.coords[1]).toBeGreaterThan(placeBySlug('black-gate')!.coords[1]);
    expect(refuge.dateWindowKind).toBe('reconstruction');
    expect(refuge.sources.length).toBeGreaterThan(1);
  });
});
