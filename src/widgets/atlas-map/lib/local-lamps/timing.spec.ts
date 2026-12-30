import { describe, expect, it } from 'vitest';
import { localStageFrame, LOCAL_STAGE_WINDOW } from '../local-mordor/transition';
import { lampShockRadius } from './environment';
import {
  lampSiteAt,
  lampsInternalVeil,
  LAMP_SITE_X,
  LAMPS_INTERNAL_CUT,
  LAMPS_STORY_CHECKPOINTS,
  LAMPS_SOUTH_AFTERMATH_CHECKPOINTS,
} from './timing';

describe('the separate Lamp sites', () => {
  it('switches from Illuin to Ormal only when the dust is fully opaque', () => {
    expect(LAMP_SITE_X[1] - LAMP_SITE_X[0]).toBe(7000);
    expect(lampSiteAt(0.24)).toBe(0);
    expect(lampSiteAt(LAMPS_INTERNAL_CUT - 0.00001)).toBe(0);
    expect(lampSiteAt(LAMPS_INTERNAL_CUT)).toBe(1);
    expect(lampSiteAt(0.76)).toBe(1);
    expect(LAMPS_STORY_CHECKPOINTS).toContain(0.445);
    expect(lampsInternalVeil(0.445)).toBe(0);
    expect(lampsInternalVeil(0.4575)).toBeCloseTo(0.5);
    expect(lampsInternalVeil(LAMPS_INTERNAL_CUT)).toBeCloseTo(1);
    expect(lampsInternalVeil(0.49)).toBeCloseTo(0.5);
    expect(lampsInternalVeil(0.51)).toBe(0);
  });

  it('samples visible regional Ormal rupture before the authored departure', () => {
    const checkpoints = LAMPS_SOUTH_AFTERMATH_CHECKPOINTS;
    expect(checkpoints).toEqual([0.71, 0.735, 0.755]);
    expect(checkpoints.every((phase) => phase < LOCAL_STAGE_WINDOW.departure)).toBe(true);
    expect(lampShockRadius(1, checkpoints[0])).toBeGreaterThan(500);
    expect(lampShockRadius(1, checkpoints[2])).toBeGreaterThan(1100);
    for (const phase of checkpoints) {
      expect(LAMPS_STORY_CHECKPOINTS).toContain(phase);
      expect(lampSiteAt(phase)).toBe(1);
      expect(lampsInternalVeil(phase)).toBe(0);
      expect(localStageFrame(phase)).toEqual({ local: true, veil: 0 });
    }
  });
});
