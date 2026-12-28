import { describe, expect, it } from 'vitest';
import { figureBySlug } from '../config/figures';
import { FAMILY_TREES, familyMembers, familyTreesFor, type FamilyNode } from './genealogy';

function flatten(node: FamilyNode): readonly FamilyNode[] {
  return [node, ...(node.children?.flatMap(flatten) ?? [])];
}

describe('selected family trees', () => {
  it('links only existing catalogue entries, with sources for each family', () => {
    for (const tree of FAMILY_TREES) {
      expect(tree.sources.length).toBeGreaterThan(0);
      for (const slug of familyMembers(tree.root)) {
        expect(figureBySlug(slug), slug).toBeDefined();
      }
    }
  });

  it('indexes spouses as well as direct descendants across the family trees', () => {
    expect(familyTreesFor('aragorn').map((tree) => tree.id)).toEqual(['half-elven', 'numenor']);
    expect(familyTreesFor('elrond').map((tree) => tree.id)).toEqual(['finwe', 'half-elven']);
    expect(familyTreesFor('feanor').map((tree) => tree.id)).toEqual(['finwe']);
    expect(familyTreesFor('gandalf')).toHaveLength(0);
  });

  it('explicitly marks skipped generations instead of suggesting direct parentage', () => {
    const numenor = FAMILY_TREES.find((tree) => tree.id === 'numenor')!;
    const nodes = flatten(numenor.root);
    for (const name of ['Аманділ', 'Араґорн II', 'Ар-Ґімілзор']) {
      expect(nodes.find((node) => node.name === name)?.connection).toBe('descendant');
    }
    const elendil = nodes.find((node) => node.slug === 'elendil');
    expect(elendil?.children?.map((node) => node.slug)).toEqual(['isildur', 'anarion']);
  });
});
