import { describe, expect, it } from 'vitest';
import { chronicleMapTarget } from './map-target';

describe('chronicle map targets', () => {
  it('opens a location and exact year in which the place exists', () => {
    const target = chronicleMapTarget({ era: 'FA', year: 116 }, 'gondolin');
    expect(target.params).toEqual({ t: 'FA-116', place: 'gondolin' });
    expect(target.focused).toBe(true);
  });

  it('jumps to the date without pinning a destroyed city', () => {
    const target = chronicleMapTarget({ era: 'SA', year: 1 }, 'gondolin');
    expect(target.params).toEqual({ t: 'SA-1' });
    expect(target.place?.slug).toBe('gondolin');
    expect(target.focused).toBe(false);
  });

  it('omits the place when the event has no location', () => {
    const target = chronicleMapTarget({ era: 'SA', year: 3319 });
    expect(target.params).toEqual({ t: 'SA-3319' });
    expect(target.place).toBeUndefined();
  });

  it('permits markers revealed by selection at local zoom', () => {
    const target = chronicleMapTarget({ era: 'SA', year: 1000 }, 'armenelos');
    expect(target.params).toEqual({ t: 'SA-1000', place: 'armenelos' });
  });
});
