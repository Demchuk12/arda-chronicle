import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { OuterWorldSchema } from './outer-world-schema';

describe('OuterWorldSchema', () => {
  it('derives its starting topology from the article date and allows accessible comparison', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(OuterWorldSchema);
    fixture.componentRef.setInput('date', { era: 'YT', year: 1089 });
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    expect(host.querySelector('svg')?.getAttribute('data-topology')).toBe('inland');
    expect(host.querySelector('[data-land="connected-middle-earth"]')).not.toBeNull();
    expect(host.querySelector('[data-land="dark-land"]')).toBeNull();
    expect(host.querySelector('.schema-atlas-link')?.getAttribute('href')).toBe(
      '/?t=YT-1089&place=sea-of-ringil',
    );
    const buttons = host.querySelectorAll('button');
    expect(buttons[0].getAttribute('aria-pressed')).toBe('true');
    expect(buttons[1].getAttribute('aria-pressed')).toBe('false');
    buttons[1].click();
    fixture.detectChanges();
    expect(host.querySelector('svg')?.getAttribute('data-topology')).toBe('connected');
    expect(host.querySelector('[data-land="dark-land"]')).not.toBeNull();
    expect(host.querySelector('[data-water="ringil-straits"]')).not.toBeNull();
    expect(host.querySelector('[data-water="ringil"]')).toBeNull();
    expect(buttons[1].getAttribute('aria-pressed')).toBe('true');
    expect(host.querySelector('.schema-atlas-link')?.getAttribute('href')).toBe(
      '/?t=YT-1099&place=sea-of-ringil',
    );
    expect(host.querySelector('figcaption')?.textContent).toContain('Два відокремлені');

    fixture.componentRef.setInput('date', { era: 'YT', year: 1090 });
    fixture.detectChanges();
    expect(host.querySelector('svg')?.getAttribute('data-topology')).toBe('inland');
    expect(host.querySelector('.schema-warning')?.textContent).toContain('невідомо');
    fixture.destroy();
  });
});
