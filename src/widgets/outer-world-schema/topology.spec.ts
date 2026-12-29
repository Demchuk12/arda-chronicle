import { describe, expect, it } from 'vitest';
import { ringilTopologyAt, showsOuterWorldSchema, topologyWarning } from './topology';

describe('Ambarkanta topology display', () => {
  it('defaults to the later map without altering chronology or claiming a split day', () => {
    expect(ringilTopologyAt()).toBe('connected');
    expect(ringilTopologyAt({ era: 'YT', year: 1089 })).toBe('inland');
    expect(ringilTopologyAt({ era: 'YT', year: 1098 })).toBe('inland');
    expect(ringilTopologyAt({ era: 'YT', year: 1099 })).toBe('connected');
    expect(ringilTopologyAt({ era: 'SA', year: 3319 })).toBe('connected');
    expect(topologyWarning({ era: 'YT', year: 1099 })).toContain('невідомо');
  });

  it('does not present either schematic as evidence for unavailable cosmologies', () => {
    expect(topologyWarning({ era: 'YL', year: 2 })).toContain('після падіння Світильників');
    expect(topologyWarning({ era: 'SA', year: 3320 })).toContain('невідома');
    expect(topologyWarning({ era: 'TA', year: 2941 })).toContain('невідома');
    expect(topologyWarning({ era: 'FO', year: 1 })).toContain('невідома');
  });

  it('only attaches to the five directly connected geographic subjects', () => {
    for (const slug of ['dark-land', 'lands-of-sun', 'walls-of-sun', 'sea-of-ringil', 'east-sea']) {
      expect(showsOuterWorldSchema(slug)).toBe(true);
    }
    for (const slug of ['harad', 'erebor', 'numenor', 'helcar', 'ringil']) {
      expect(showsOuterWorldSchema(slug)).toBe(false);
    }
  });
});
