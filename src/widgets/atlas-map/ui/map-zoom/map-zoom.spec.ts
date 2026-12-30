import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { DEFAULT_LAYERS, MapZoom } from './map-zoom';

describe('MapZoom reset', () => {
  it('keeps the same action but labels its comparison-specific meaning', () => {
    const fixture = TestBed.createComponent(MapZoom);
    fixture.componentRef.setInput('styleChoice', 'engraving');
    fixture.componentRef.setInput('reliefAvailable', false);
    fixture.componentRef.setInput('layers', DEFAULT_LAYERS);
    let resets = 0;
    fixture.componentInstance.resetRequested.subscribe(() => resets++);
    fixture.detectChanges();
    const reset: HTMLButtonElement = fixture.nativeElement.querySelector('.reset');
    expect(reset.getAttribute('aria-label')).toBe('Огляд епохи');
    reset.click();
    fixture.componentRef.setInput('comparisonActive', true);
    fixture.detectChanges();
    expect(reset.getAttribute('aria-label')).toBe('Початковий ракурс порівняння');
    expect(reset.title).toBe('Початковий ракурс порівняння');
    reset.click();
    expect(resets).toBe(2);
    fixture.destroy();
  });
});
