import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { describe, expect, it } from 'vitest';
import { PlacesListPage } from './places-list-page';
import { PlaceDetailPage } from '../place-detail-page/place-detail-page';

describe('catalog article navigation', () => {
  it.each(['list', 'gallery'])(
    'restores %s date and filters from a different-era article',
    async (mode) => {
      TestBed.configureTestingModule({
        providers: [
          provideRouter(
            [
              { path: 'mistsia', component: PlacesListPage },
              { path: 'mistsia/:slug', component: PlaceDetailPage },
            ],
            withComponentInputBinding(),
          ),
        ],
      });
      const original =
        '/mistsia?t=TA-3019&q=Gondolin&kind=city' + (mode === 'gallery' ? '&mode=gallery' : '');
      const harness = await RouterTestingHarness.create(original);
      const list = harness.routeNativeElement!;
      const link = list.querySelector<HTMLAnchorElement>('a[href*="/mistsia/gondolin"]')!;
      const articleUrl = new URL(link.getAttribute('href')!, 'https://example.test');
      expect(articleUrl.searchParams.get('t')).toBe('FA-510');
      expect(articleUrl.searchParams.get('catalogT')).toBe('TA-3019');
      await harness.navigateByUrl(articleUrl.pathname + articleUrl.search);
      const article = harness.routeNativeElement!;
      const back = article.querySelector<HTMLAnchorElement>('a[href^="/mistsia"]')!;
      const returnUrl = new URL(back.getAttribute('href')!, 'https://example.test');
      expect(returnUrl.pathname).toBe('/mistsia');
      expect(returnUrl.searchParams.get('t')).toBe('TA-3019');
      expect(returnUrl.searchParams.get('q')).toBe('Gondolin');
      expect(returnUrl.searchParams.get('kind')).toBe('city');
      expect(returnUrl.searchParams.get('mode')).toBe(mode === 'gallery' ? 'gallery' : null);
      const mapLink = article.querySelector<HTMLAnchorElement>('a[href^="/?"]')!;
      expect(
        new URL(mapLink.getAttribute('href')!, 'https://example.test').searchParams.get('t'),
      ).toBe('FA-510');
      await harness.navigateByUrl(returnUrl.pathname + returnUrl.search);
      const restored = harness.routeNativeElement!;
      expect(restored.querySelector<HTMLInputElement>('#places-search')!.value).toBe('Gondolin');
      expect(restored.querySelector<HTMLSelectElement>('select')!.value).toBe('city');
      expect(restored.querySelectorAll('a[href*="/mistsia/gondolin"]')).toHaveLength(1);
      expect(Boolean(restored.querySelector('.gallery'))).toBe(mode === 'gallery');
    },
  );

  it('does not invent catalogue context for a direct article', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(
          [{ path: 'mistsia/:slug', component: PlaceDetailPage }],
          withComponentInputBinding(),
        ),
      ],
    });
    const harness = await RouterTestingHarness.create('/mistsia/tarlangs-neck?t=TA-3019');
    expect(harness.routeNativeElement!.querySelector('a.ac-back')!.getAttribute('href')).toBe(
      '/mistsia',
    );
  });
});
