import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { FreeFlightControls, type FreeFlightAction } from './free-flight-controls';

describe('FreeFlightControls', () => {
  it('renders honest camera readouts and normalizes compass bearings without altitude claims', () => {
    const fixture = TestBed.createComponent(FreeFlightControls);
    fixture.componentRef.setInput('bearing', -45);
    fixture.componentRef.setInput('pitch', 33.8);
    fixture.componentRef.setInput('zoom', 1.45);
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    const state = host.querySelector('.flight-state')!;
    expect(state.textContent).toContain('ПнЗх 315°');
    expect(state.textContent).toContain('34°');
    expect(state.textContent).toContain('1,5×');
    expect(host.querySelector('.needle')?.getAttribute('transform')).toBe('rotate(315 16 16)');
    expect(state.textContent).not.toMatch(/висота|км/);
    fixture.destroy();
  });

  it('emits each discrete action exactly once and leaves the camera controller in charge', () => {
    const fixture = TestBed.createComponent(FreeFlightControls);
    const emitted: FreeFlightAction[] = [];
    fixture.componentInstance.action.subscribe((action) => emitted.push(action));
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    const buttons = Array.from(host.querySelectorAll<HTMLButtonElement>('.flight-button'));
    for (const button of buttons) {
      expect(button.getAttribute('aria-label')).toBeTruthy();
      button.click();
    }
    expect(emitted).toEqual([
      'pan-left',
      'pan-up',
      'pan-down',
      'pan-right',
      'zoom-out',
      'zoom-in',
      'orbit-left',
      'orbit-right',
      'pitch-up',
      'pitch-down',
      'reset',
    ]);
    fixture.destroy();
  });

  it('offers the existing-city shortcut only with a nearby eligible landmark and emits exit independently', () => {
    const fixture = TestBed.createComponent(FreeFlightControls);
    const host: HTMLElement = fixture.nativeElement;
    let city = 0;
    let closed = 0;
    fixture.componentInstance.citySelected.subscribe(() => city++);
    fixture.componentInstance.closed.subscribe(() => closed++);
    fixture.detectChanges();
    expect(host.querySelector('.city-button')).toBeNull();
    fixture.componentRef.setInput('landmark', 'Мінас-Тіріт');
    fixture.componentRef.setInput('landmarkGuide', '≈ 30 од. карти · праворуч');
    fixture.detectChanges();
    expect(host.querySelector('.landmark')?.textContent).toContain('Мінас-Тіріт');
    expect(host.querySelector('.landmark-guide')?.textContent).toContain(
      '≈ 30 од. карти · праворуч',
    );
    expect(host.querySelector('.city-button')).toBeNull();
    fixture.componentRef.setInput('cityAvailable', true);
    fixture.detectChanges();
    host.querySelector<HTMLButtonElement>('.city-button')!.click();
    host.querySelector<HTMLButtonElement>('.exit-button')!.click();
    expect({ city, closed }).toEqual({ city: 1, closed: 1 });
    fixture.destroy();
  });
});
