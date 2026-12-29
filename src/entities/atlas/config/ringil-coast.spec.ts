import { describe, expect, it } from 'vitest';
import { ATLAS_GEOGRAPHY } from './atlas-geography';
import { existsAt } from '../lib/existence';
import { TRANSITIONS } from '../model/world-history';
import { inlandRingilCoast } from './ringil-coast';

const early = { era: 'YT', year: 1089 } as const;
const boundary = { era: 'YT', year: 1099 } as const;

describe('Ambarkanta coast topology', () => {
  it('selects one joined contour before the war and separate existing contours after it', () => {
    const visible = (date: typeof early | typeof boundary) =>
      ATLAS_GEOGRAPHY.coasts
        .filter((coast) => existsAt(coast.exists, date))
        .map((coast) => coast.id);
    expect(visible(early)).toContain('beleriand-ringil-inland');
    expect(visible(early)).not.toContain('beleriand');
    expect(visible(early)).not.toContain('dark-land');
    expect(visible(boundary)).not.toContain('beleriand-ringil-inland');
    expect(visible(boundary)).toContain('beleriand');
    expect(visible(boundary)).toContain('dark-land');
    expect(TRANSITIONS).toHaveLength(6);
  });

  it('preserves exact unrelated islands and lake contours from the inherited main coast', () => {
    const byId = (id: string) => ATLAS_GEOGRAPHY.coasts.find((coast) => coast.id === id)!.d;
    const main = byId('beleriand');
    const dark = byId('dark-land');
    const joined = byId('beleriand-ringil-inland');
    const unaffected = main.slice(main.indexOf('Z') + 1);
    expect(joined).toBe(inlandRingilCoast(main, dark));
    expect(joined.endsWith(unaffected)).toBe(true);
    expect(joined.match(/M/g)?.length).toBe((main.match(/M/g)?.length ?? 0) + 1);
    expect(joined).toContain('M1476 2058');
    expect(joined).not.toContain('undefined');
  });
});
