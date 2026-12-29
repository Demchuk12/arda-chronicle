import { InstancedMesh } from 'three';
import { describe, expect, it } from 'vitest';
import { lampShockRadius, lampSiteAftermathHeight, lampSiteHeightAt } from './environment';
import { createLampsLandfall, lampFaultContacts, lampRockAt } from './landfall';

describe('regional local fault contact', () => {
  it('expands rock motion with the shockfront and follows descending scar slopes', () => {
    for (const site of [0, 1] as const) {
      const sign = site === 0 ? 1 : -1;
      const contacts = lampFaultContacts(site, 102);
      expect(contacts).toHaveLength(102);
      expect(contacts).toEqual(lampFaultContacts(site, 102));
      for (const rock of contacts) {
        const distance = Math.hypot(rock.x - 492 * sign, rock.z - 9 * sign);
        expect(lampShockRadius(site, rock.birth)).toBeGreaterThanOrEqual(distance - 0.01);
        expect(lampSiteAftermathHeight(site, rock.x, rock.z)).toBeGreaterThan(
          lampSiteAftermathHeight(site, rock.endX, rock.endZ) + 4,
        );
        expect(lampRockAt(site, rock, rock.birth - 0.0001)).toBeNull();
        for (let phase = rock.birth; phase < rock.birth + rock.flight * 1.5; phase += 0.002) {
          const pose = lampRockAt(site, rock, phase)!;
          expect(pose.y).toBeGreaterThanOrEqual(
            lampSiteHeightAt(site, pose.x, pose.z, phase) + rock.size * 0.8,
          );
        }
        const settled = lampRockAt(site, rock, 0.86)!;
        expect(settled.x).toBeCloseTo(rock.endX);
        expect(settled.z).toBeCloseTo(rock.endZ);
        expect(settled.y).toBeCloseTo(
          lampSiteAftermathHeight(site, rock.endX, rock.endZ) + rock.size * 0.82,
        );
        expect(lampRockAt(site, rock, 0.94)).toEqual(settled);
      }
    }
  });
  it('draws a bounded group only at the visible site, and is exactly seekable', () => {
    const landfall = createLampsLandfall(true);
    const [north, south] = landfall.root.children as InstancedMesh[];
    landfall.update(0.36);
    expect(north.count).toBe(0);
    landfall.update(0.435);
    expect(north.visible).toBe(true);
    expect(north.count).toBeGreaterThan(30);
    expect(north.count).toBeLessThanOrEqual(102);
    const rendered = Array.from(north.instanceMatrix.array.slice(0, north.count * 16));
    landfall.update(0.53);
    expect(north.visible).toBe(false);
    expect(south.count).toBe(0);
    landfall.update(0.78);
    expect(south.visible).toBe(true);
    expect(south.count).toBeGreaterThan(50);
    landfall.update(0.435);
    expect(Array.from(north.instanceMatrix.array.slice(0, north.count * 16))).toEqual(rendered);
    landfall.dispose();
    expect(landfall.root.children).toHaveLength(0);
  });
});
