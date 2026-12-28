import { describe, expect, it } from 'vitest';
import { islandSubsidence, swellRadius } from './numenor-motion';

describe('Downfall motion, continuous in either direction', () => {
  it('keeps the following swells behind the first crest throughout their travel', () => {
    for (let i = 0; i <= 1000; i++) {
      const phase = i / 1000;
      expect(swellRadius(phase, 0)).toBeGreaterThanOrEqual(swellRadius(phase, 1));
      expect(swellRadius(phase, 1)).toBeGreaterThanOrEqual(swellRadius(phase, 2));
    }
  });

  it('travels from the western sea through the island before reaching the eastern ocean', () => {
    expect(swellRadius(0.32, 0)).toBeGreaterThan(60);
    expect(swellRadius(0.42, 0)).toBeLessThan(320);
    expect(swellRadius(0.55, 0)).toBeGreaterThan(430);
    expect(swellRadius(0.74, 0)).toBeGreaterThan(620);
  });

  it('lowers a connected island progressively, not a set of independently dissolved pixels', () => {
    expect(islandSubsidence(0)).toBe(0);
    expect(islandSubsidence(0.4)).toBeLessThan(4);
    expect(islandSubsidence(0.54)).toBeLessThan(12);
    expect(islandSubsidence(0.65)).toBeGreaterThan(21);
    expect(islandSubsidence(0.65)).toBeLessThan(35);
    expect(islandSubsidence(0.74)).toBeGreaterThan(58);
    expect(islandSubsidence(1)).toBe(112);
    for (let i = 0; i < 999; i++) {
      const at = i / 1000;
      const next = at + 0.001;
      expect(islandSubsidence(next)).toBeGreaterThanOrEqual(islandSubsidence(at));
      expect(islandSubsidence(next) - islandSubsidence(at)).toBeLessThan(1);
      expect(swellRadius(next, 0) - swellRadius(at, 0)).toBeLessThan(2);
    }
  });
});
