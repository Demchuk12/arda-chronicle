import { TestBed } from '@angular/core/testing';
import { PlaceholderPage } from './placeholder-page';

describe('PlaceholderPage', () => {
  it('shows the heading and the slug of a detail route', async () => {
    const fixture = TestBed.createComponent(PlaceholderPage);
    fixture.componentRef.setInput('heading', 'Битва');
    fixture.componentRef.setInput('slug', 'pelennor');
    await fixture.whenStable();
    const h1 = (fixture.nativeElement as HTMLElement).querySelector('h1');
    expect(h1?.textContent).toBe('Битва: pelennor');
  });
});
