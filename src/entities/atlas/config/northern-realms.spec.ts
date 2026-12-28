import { describe, expect, it } from 'vitest';
import type { ArdaDate, EraId } from '@shared/lib';
import { existsAt } from '../lib/existence';
import { NORTHERN_LABELS, NORTHERN_REALMS } from './northern-realms';

const at = (era: EraId, year: number): ArdaDate => ({ era, year });
const displayedRealms = (date: ArdaDate) =>
  NORTHERN_REALMS.filter((realm) => existsAt(realm.exists, date)).map((realm) => realm.id);

describe('Northern realms on the historical atlas', () => {
  it('does not show Arnor until the Realms in Exile are founded', () => {
    expect(displayedRealms(at('SA', 3319))).toEqual([]);
    expect(displayedRealms(at('SA', 3320))).toEqual(['arnor']);
    expect(displayedRealms(at('TA', 860))).toEqual(['arnor']);
  });

  it('replaces the unified realm with its successors in the year of division', () => {
    expect(displayedRealms(at('TA', 861))).toEqual(['arthedain', 'cardolan', 'rhudaur']);
    expect(displayedRealms(at('TA', 1299))).toEqual(['arthedain', 'cardolan', 'rhudaur']);
    expect(displayedRealms(at('TA', 1300))).toEqual(['arthedain', 'cardolan', 'rhudaur', 'angmar']);
  });

  it('distinguishes the fall of the successor kingdoms from Angmar’s fall', () => {
    expect(displayedRealms(at('TA', 1409))).toEqual(['arthedain', 'cardolan', 'rhudaur', 'angmar']);
    expect(displayedRealms(at('TA', 1410))).toEqual(['arthedain', 'angmar']);
    expect(displayedRealms(at('TA', 1974))).toEqual(['arthedain', 'angmar']);
    expect(displayedRealms(at('TA', 1975))).toEqual(['angmar']);
    expect(displayedRealms(at('TA', 1976))).toEqual([]);
  });

  it('shows the broad restored northern realm from the beginning of the Fourth Age', () => {
    expect(displayedRealms(at('TA', 3019))).toEqual([]);
    expect(displayedRealms(at('FO', 1))).toEqual(['arnor']);
  });

  it('lets labels give way to place markers without drifting out of their timeline', () => {
    for (const realm of NORTHERN_REALMS) {
      expect(NORTHERN_LABELS.find((label) => label.id === realm.id + '-label')?.exists).toEqual(
        realm.exists,
      );
    }
    expect(NORTHERN_LABELS.find((label) => label.id === 'carn-dum-label')?.exists).toEqual(
      NORTHERN_REALMS.find((realm) => realm.id === 'angmar')?.exists,
    );
  });
});
