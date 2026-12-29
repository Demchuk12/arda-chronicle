import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { ArdaIcon } from './arda-icon';
import { ARDA_ICON_PATHS, type ArdaIconName } from './icon-paths';

describe('ArdaIcon', () => {
  it('renders the original vectors in the SVG namespace and updates without decorative accessibility noise', () => {
    const fixture = TestBed.createComponent(ArdaIcon);
    const host: HTMLElement = fixture.nativeElement;
    const names = Object.keys(ARDA_ICON_PATHS) as ArdaIconName[];
    expect(names).toHaveLength(30);
    for (const name of names) {
      fixture.componentRef.setInput('name', name);
      fixture.detectChanges();
      const svg = host.querySelector('svg')!;
      expect(svg.namespaceURI).toBe('http://www.w3.org/2000/svg');
      expect(svg.getAttribute('viewBox')).toBe('0 0 24 24');
      expect(svg.getAttribute('stroke')).toBe('currentColor');
      expect(svg.getAttribute('focusable')).toBe('false');
      expect(svg.getAttribute('aria-hidden')).toBe('true');
      expect(host.getAttribute('aria-hidden')).toBe('true');
      expect(
        Array.from(svg.querySelectorAll('path')).map((path) => path.getAttribute('d')),
      ).toEqual(ARDA_ICON_PATHS[name]);
      expect(svg.querySelector('title, image, use')).toBeNull();
    }
    fixture.destroy();
  });
});
