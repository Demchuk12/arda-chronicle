import { ARTIFACTS } from '@entities/artifact';
import { exhibitBySlug } from './exhibits';

describe('exhibits', () => {
  it.each(ARTIFACTS.map(({ slug }) => slug))('%s has a complete model entry', (slug) => {
    const exhibit = exhibitBySlug(slug);
    expect(exhibit?.description).toMatch(/^Тривимірна модель /);
    expect(new Set(exhibit?.views.map((view) => view.id)).size).toBe(exhibit?.views.length);
    for (const view of exhibit?.views ?? []) expect(view.note).not.toBe('');
  });
});
