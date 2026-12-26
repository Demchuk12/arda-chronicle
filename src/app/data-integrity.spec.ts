import { ARTIFACTS } from '@entities/artifact';
import { ATLAS_GEOGRAPHY, WORLD } from '@entities/atlas';
import { BATTLES, BATTLE_MARKERS } from '@entities/battle';
import { ERA_ENTRIES } from '@entities/era';
import { EVENTS } from '@entities/event';
import { FIGURES } from '@entities/figure';
import { PLACES } from '@entities/place';
import {
  compareDates,
  extractSlugLinks,
  formatParam,
  parseDate,
  type ArdaDate,
  type Existence,
} from '@shared/lib';

describe('Chronicle data integrity', () => {
  const eraSlugs = new Set(ERA_ENTRIES.map((e) => e.slug));
  const placeSlugs = new Set(PLACES.map((p) => p.slug));
  const eventSlugs = new Set(EVENTS.map((e) => e.slug));
  const battleSlugs = new Set(BATTLES.map((b) => b.slug));
  const battleMarkerSlugs = new Set(BATTLE_MARKERS.map((b) => b.slug));
  const figureSlugs = new Set(FIGURES.map((f) => f.slug));
  const artifactSlugs = new Set(ARTIFACTS.map((a) => a.slug));

  const allSlugs = new Set([
    ...eraSlugs,
    ...placeSlugs,
    ...eventSlugs,
    ...battleSlugs,
    ...battleMarkerSlugs,
    ...figureSlugs,
    ...artifactSlugs,
  ]);

  function expectValidDate(date: ArdaDate | undefined, context: string): void {
    if (!date) return;
    const formatted = formatParam(date);
    expect(parseDate(formatted), `${context}: invalid date ${formatted}`).not.toBeNull();
  }

  function expectOrderedExistence(exists: Existence, context: string): void {
    if (!exists) return;
    expect(exists.length, `${context}: empty existence array`).toBeGreaterThan(0);
    for (let i = 0; i < exists.length; i++) {
      const span = exists[i];
      expectValidDate(span.from, `${context}[${i}].from`);
      expectValidDate(span.to, `${context}[${i}].to`);
      if (span.to) {
        expect(
          compareDates(span.from, span.to),
          `${context}[${i}]: from must be <= to`,
        ).toBeLessThanOrEqual(0);
      }
      if (i > 0) {
        const prev = exists[i - 1];
        expect(
          prev.to,
          `${context}[${i - 1}]: open span cannot precede another span`,
        ).toBeDefined();
        if (prev.to) {
          expect(
            compareDates(prev.to, span.from),
            `${context}[${i}]: intervals must be strictly ordered`,
          ).toBeLessThan(0);
        }
      }
    }
  }

  function expectValidTextLinks(text: string | undefined, context: string): void {
    if (!text) return;
    for (const slug of extractSlugLinks(text)) {
      expect(allSlugs.has(slug), `${context}: unresolved [[${slug}]]`).toBe(true);
    }
  }

  it('meets the counts from ROADMAP.md', () => {
    expect(ERA_ENTRIES).toHaveLength(6);
    expect(BATTLES).toHaveLength(16);
    expect(BATTLE_MARKERS).toHaveLength(2);
    expect(FIGURES).toHaveLength(51);
    expect(ARTIFACTS).toHaveLength(23);
  });

  it('has globally unique slugs across all entity slices', () => {
    const total =
      ERA_ENTRIES.length +
      PLACES.length +
      EVENTS.length +
      BATTLES.length +
      BATTLE_MARKERS.length +
      FIGURES.length +
      ARTIFACTS.length;
    expect(allSlugs.size).toBe(total);
  });

  it('validates all era references, links, and sources', () => {
    for (const era of ERA_ENTRIES) {
      expect(era.sources.length, `era:${era.slug} must have sources`).toBeGreaterThan(0);
      expectValidTextLinks(era.summary, `era:${era.slug}.summary`);
      expectValidTextLinks(era.retelling, `era:${era.slug}.retelling`);
      for (const slug of era.keyEvents) {
        expect(eventSlugs.has(slug), `era:${era.slug} unknown event ${slug}`).toBe(true);
      }
    }
  });

  it('validates all place coordinates, intervals, links, and sources', () => {
    for (const place of PLACES) {
      expect(place.sources.length, `place:${place.slug} must have sources`).toBeGreaterThan(0);
      expect(place.coords[0]).toBeGreaterThanOrEqual(WORLD.x);
      expect(place.coords[0]).toBeLessThanOrEqual(WORLD.x + WORLD.width);
      expect(place.coords[1]).toBeGreaterThanOrEqual(WORLD.y);
      expect(place.coords[1]).toBeLessThanOrEqual(WORLD.y + WORLD.height);
      expectOrderedExistence(place.exists, `place:${place.slug}.exists`);
      expectValidTextLinks(place.summary, `place:${place.slug}.summary`);
      expectValidTextLinks(place.retelling, `place:${place.slug}.retelling`);
      expectValidTextLinks(place.note, `place:${place.slug}.note`);
    }
  });

  it('validates all event dates, references, links, and sources', () => {
    for (const event of EVENTS) {
      expect(event.sources.length, `event:${event.slug} must have sources`).toBeGreaterThan(0);
      expectValidDate(event.date, `event:${event.slug}.date`);
      expectValidDate(event.endDate, `event:${event.slug}.endDate`);
      if (event.endDate) {
        expect(compareDates(event.date, event.endDate)).toBeLessThanOrEqual(0);
      }
      if (event.placeSlug) {
        expect(placeSlugs.has(event.placeSlug), `event:${event.slug} unknown place`).toBe(true);
      }
      if (event.battleSlug) {
        expect(battleSlugs.has(event.battleSlug), `event:${event.slug} unknown battle`).toBe(true);
      }
      for (const slug of event.figures) {
        expect(figureSlugs.has(slug), `event:${event.slug} unknown figure ${slug}`).toBe(true);
      }
      for (const slug of event.artifacts ?? []) {
        expect(artifactSlugs.has(slug), `event:${event.slug} unknown artifact ${slug}`).toBe(true);
      }
      expectValidTextLinks(event.summary, `event:${event.slug}.summary`);
    }
  });

  it('validates all battle dates, phases, commanders, links, and sources', () => {
    for (const battle of BATTLES) {
      expect(battle.sources.length, `battle:${battle.slug} must have sources`).toBeGreaterThan(0);
      expect(
        battle.phases.length,
        `battle:${battle.slug} must have 3-6 phases`,
      ).toBeGreaterThanOrEqual(3);
      expect(
        battle.phases.length,
        `battle:${battle.slug} must have 3-6 phases`,
      ).toBeLessThanOrEqual(6);
      expectValidDate(battle.date, `battle:${battle.slug}.date`);
      expect(placeSlugs.has(battle.placeSlug), `battle:${battle.slug} unknown place`).toBe(true);
      expectValidTextLinks(battle.outcome, `battle:${battle.slug}.outcome`);
      expectValidTextLinks(battle.retelling, `battle:${battle.slug}.retelling`);
      expectValidTextLinks(battle.note, `battle:${battle.slug}.note`);
      for (const side of battle.sides) {
        for (const slug of side.commanderSlugs) {
          expect(figureSlugs.has(slug), `battle:${battle.slug} unknown commander ${slug}`).toBe(
            true,
          );
        }
      }
      const unitIds = new Set(battle.tactical.units.map((u) => u.id));
      expect(unitIds.size, `battle:${battle.slug} unit ids must be unique`).toBe(
        battle.tactical.units.length,
      );
      expect(battle.tactical.terrain.length, `battle:${battle.slug} needs terrain`).toBeGreaterThan(
        0,
      );
      for (const phase of battle.phases) {
        expectValidTextLinks(phase.summary, `battle:${battle.slug}.phase:${phase.title}`);
        expect(phase.positions.length, `battle:${battle.slug} phase needs unit positions`).toBe(
          battle.tactical.units.length,
        );
        for (const pos of phase.positions) {
          expect(unitIds.has(pos.unitId), `battle:${battle.slug} unknown unit ${pos.unitId}`).toBe(
            true,
          );
          expect(pos.x).toBeGreaterThanOrEqual(0);
          expect(pos.x).toBeLessThanOrEqual(battle.tactical.width);
          expect(pos.y).toBeGreaterThanOrEqual(0);
          expect(pos.y).toBeLessThanOrEqual(battle.tactical.height);
        }
      }
    }

    for (const marker of BATTLE_MARKERS) {
      expect(marker.sources.length, `marker:${marker.slug} must have sources`).toBeGreaterThan(0);
      expectValidDate(marker.date, `marker:${marker.slug}.date`);
      expect(placeSlugs.has(marker.placeSlug), `marker:${marker.slug} unknown place`).toBe(true);
      expectValidTextLinks(marker.summary, `marker:${marker.slug}.summary`);
    }
  });

  it('validates all figure dates, timelines, references, links, and sources', () => {
    for (const figure of FIGURES) {
      expect(figure.sources.length, `figure:${figure.slug} must have sources`).toBeGreaterThan(0);
      expectValidDate(figure.born, `figure:${figure.slug}.born`);
      expectValidDate(figure.died, `figure:${figure.slug}.died`);
      expectValidDate(figure.departed, `figure:${figure.slug}.departed`);
      if (figure.born && figure.died) {
        expect(compareDates(figure.born, figure.died)).toBeLessThanOrEqual(0);
      }
      if (figure.born && figure.departed) {
        expect(compareDates(figure.born, figure.departed)).toBeLessThanOrEqual(0);
      }
      expectValidTextLinks(figure.summary, `figure:${figure.slug}.summary`);
      expectValidTextLinks(figure.retelling, `figure:${figure.slug}.retelling`);
      expectValidTextLinks(figure.note, `figure:${figure.slug}.note`);

      let prevDate: ArdaDate | undefined;
      for (const item of figure.timeline) {
        expectValidDate(item.date, `figure:${figure.slug}.timeline`);
        if (prevDate) {
          expect(
            compareDates(prevDate, item.date),
            `figure:${figure.slug}.timeline must be chronologically ordered`,
          ).toBeLessThanOrEqual(0);
        }
        prevDate = item.date;
        if (item.placeSlug) {
          expect(
            placeSlugs.has(item.placeSlug),
            `figure:${figure.slug} unknown timeline place`,
          ).toBe(true);
        }
        if (item.battleSlug) {
          expect(
            battleSlugs.has(item.battleSlug),
            `figure:${figure.slug} unknown timeline battle`,
          ).toBe(true);
        }
        if (item.eventSlug) {
          expect(
            eventSlugs.has(item.eventSlug),
            `figure:${figure.slug} unknown timeline event`,
          ).toBe(true);
        }
        expectValidTextLinks(item.text, `figure:${figure.slug}.timeline`);
      }

      for (const slug of figure.battleSlugs) {
        expect(battleSlugs.has(slug), `figure:${figure.slug} unknown battle ${slug}`).toBe(true);
      }
      for (const slug of figure.artifactSlugs) {
        expect(artifactSlugs.has(slug), `figure:${figure.slug} unknown artifact ${slug}`).toBe(
          true,
        );
      }
      for (const slug of figure.placeSlugs) {
        expect(placeSlugs.has(slug), `figure:${figure.slug} unknown place ${slug}`).toBe(true);
      }
    }
  });

  it('validates all artifact dates, owner histories, references, links, and sources', () => {
    for (const artifact of ARTIFACTS) {
      expect(
        artifact.sources.length,
        `artifact:${artifact.slug} must have sources`,
      ).toBeGreaterThan(0);
      expectValidDate(artifact.created, `artifact:${artifact.slug}.created`);
      expectValidDate(artifact.destroyed, `artifact:${artifact.slug}.destroyed`);
      if (artifact.created && artifact.destroyed) {
        expect(compareDates(artifact.created, artifact.destroyed)).toBeLessThanOrEqual(0);
      }
      if (artifact.makerSlug) {
        expect(figureSlugs.has(artifact.makerSlug), `artifact:${artifact.slug} unknown maker`).toBe(
          true,
        );
      }
      expectValidTextLinks(artifact.summary, `artifact:${artifact.slug}.summary`);
      expectValidTextLinks(artifact.retelling, `artifact:${artifact.slug}.retelling`);
      expectValidTextLinks(artifact.note, `artifact:${artifact.slug}.note`);

      for (const owner of artifact.owners) {
        if (owner.ownerSlug) {
          expect(figureSlugs.has(owner.ownerSlug), `artifact:${artifact.slug} unknown owner`).toBe(
            true,
          );
        }
        expectValidDate(owner.from, `artifact:${artifact.slug}.owner.from`);
        expectValidDate(owner.to, `artifact:${artifact.slug}.owner.to`);
        if (owner.from && owner.to) {
          expect(compareDates(owner.from, owner.to)).toBeLessThanOrEqual(0);
        }
        expectValidTextLinks(owner.note, `artifact:${artifact.slug}.owner.note`);
      }

      for (const slug of artifact.placeSlugs) {
        expect(placeSlugs.has(slug), `artifact:${artifact.slug} unknown place ${slug}`).toBe(true);
      }
    }
  });

  it('validates atlas contour intervals', () => {
    for (const layer of [
      ATLAS_GEOGRAPHY.ranges,
      ATLAS_GEOGRAPHY.rivers,
      ATLAS_GEOGRAPHY.forests,
      ATLAS_GEOGRAPHY.roads,
    ]) {
      for (const item of layer) expectOrderedExistence(item.exists, item.id);
    }
    for (const coast of ATLAS_GEOGRAPHY.coasts) {
      expectOrderedExistence(coast.exists, `coast:${coast.id}`);
    }
    for (const realm of ATLAS_GEOGRAPHY.realms) {
      expectOrderedExistence(realm.exists, `realm:${realm.id}`);
    }
    for (const label of ATLAS_GEOGRAPHY.labels) {
      expectOrderedExistence(label.exists, `label:${label.id}`);
    }
  });

  it('letters every name on the map once', () => {
    const ids = ATLAS_GEOGRAPHY.labels.map((label) => label.id);
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
  });
});
