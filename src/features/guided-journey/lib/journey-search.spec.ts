import { describe, expect, it } from 'vitest';
import { GUIDED_JOURNEYS } from '../config/guided-journeys';
import { searchGuidedJourneys } from './journey-search';

describe('journey catalog search', () => {
  it('returns the existing catalog unfiltered and finds titles without inventing episode hits', () => {
    expect(searchGuidedJourneys('').map(({ journey }) => journey.slug)).toEqual(
      GUIDED_JOURNEYS.map(({ slug }) => slug),
    );
    expect(searchGuidedJourneys('  ').every(({ hits }) => !hits.length)).toBe(true);
    const results = searchGuidedJourneys('Сіра дружина');
    expect(results.map(({ journey }) => journey.slug)).toEqual(['aragorn-grey-company']);
    expect(results[0].hits).toEqual([]);
    expect(searchGuidedJourneys('not-a-real-place-or-person')).toEqual([]);
  });

  it('preserves every separate numbered visit and the return waypoint through registry aliases', () => {
    const results = searchGuidedJourneys('Rivendell');
    const summary = results.map(({ journey, hits }) => [
      journey.slug,
      hits.map((hit) => hit.stopSlug),
    ]);
    expect(summary).toEqual([
      ['frodo-sam', ['frodo-rivendell', 'frodo-bywater']],
      ['bilbo', ['bilbo-rivendell', 'bilbo-return-rivendell']],
    ]);
    for (const alias of ['Рівендел', 'IMLADRIS', 'Імладріс']) {
      expect(searchGuidedJourneys(alias)).toEqual(results);
    }
    expect(results[0].hits[1].title).toContain('Проміжний орієнтир');
    expect(results[0].hits[1].detail).toContain('До зупинки 24');
    expect(results[1].hits[0].detail).toContain('2941');
    expect(results[1].hits[1].detail).toContain('2942');
  });

  it('finds documented participants by Ukrainian, original and alias names at actual entry stops', () => {
    const results = searchGuidedJourneys('Mithrandir');
    expect(
      results.map(({ journey, hits }) => [journey.slug, hits.map((hit) => hit.stopSlug)]),
    ).toEqual([
      ['frodo-sam', ['frodo-rivendell']],
      ['bilbo', ['bilbo-shire']],
      ['three-hunters', ['hunters-fangorn']],
    ]);
    expect(searchGuidedJourneys('Мітрандір')).toEqual(results);
    expect(searchGuidedJourneys('Olorin')).toEqual(results);
    expect(searchGuidedJourneys('Gandalf')).toEqual(results);
  });

  it('matches named attested waypoints, never approximate bend text or unrelated registry places', () => {
    const results = searchGuidedJourneys('Tarlang’s Neck');
    expect(results.map(({ journey }) => journey.slug)).toEqual(['aragorn-grey-company']);
    expect(results[0].hits[0]).toMatchObject({
      stopSlug: 'aragorn-calembel',
      title: 'Проміжний орієнтир: Шия Тарланґа',
    });
    expect(results[0].hits[0].detail).toContain('До зупинки 5');
    expect(searchGuidedJourneys('Шия Тарланга')).toEqual(results);
    expect(searchGuidedJourneys('Північний підхід до Гарроудейлу')).toEqual([]);
    expect(searchGuidedJourneys('Форност')).toEqual([]);
  });

  it('finds the western Emyn Muil descent and downs as separate attested pursuit waypoints', () => {
    for (const [query, title] of [
      ['East Wall of Rohan', 'Східна стіна Рогану'],
      ['Eastemnet Downs', 'Пагорби Істемнету'],
    ]) {
      const results = searchGuidedJourneys(query);
      expect(results.map(({ journey }) => journey.slug)).toEqual(['three-hunters']);
      expect(results[0].hits[0]).toMatchObject({
        stopSlug: 'hunters-fangorn',
        title: 'Проміжний орієнтир: ' + title,
      });
    }
  });

  it('finds actual episode titles and always returns unique hit identities per route', () => {
    const results = searchGuidedJourneys('Короткий перепочинок');
    expect(
      results.map(({ journey, hits }) => [journey.slug, hits.map((hit) => hit.stopSlug)]),
    ).toEqual([['bilbo', ['bilbo-rivendell']]]);
    for (const { hits } of searchGuidedJourneys('а')) {
      expect(new Set(hits.map(({ id }) => id)).size).toBe(hits.length);
    }
  });
});
