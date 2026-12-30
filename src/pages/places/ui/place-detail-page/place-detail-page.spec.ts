import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { PlaceDetailPage } from './place-detail-page';
describe('place journey links', () => {
  it('renders direct deep links only for documented episodes', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(PlaceDetailPage);
    fixture.componentRef.setInput('slug', 'tarlangs-neck');
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    const section = host.querySelector('.place-journeys')!;
    expect(section.textContent).toContain('Проміжний орієнтир');
    expect(section.textContent).toContain('9 березня 3019');
    const href = section.querySelector('a')!.getAttribute('href')!;
    const query = new URL(href, 'https://example.test').searchParams;
    expect(query.get('journey')).toBe('aragorn-grey-company');
    expect(query.get('stop')).toBe('aragorn-calembel');
    expect(query.get('t')).toBe('TA-3019');
    fixture.componentRef.setInput('slug', 'ringlo-vale');
    fixture.detectChanges();
    expect(host.querySelector('.place-journeys')).toBeNull();
    fixture.destroy();
  });
});
