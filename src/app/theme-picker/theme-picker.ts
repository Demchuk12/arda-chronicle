import { Component, DOCUMENT, ElementRef, inject, output, signal, viewChild } from '@angular/core';
import { applyAtlasTheme, initialAtlasTheme, type AtlasTheme } from '@shared/lib';

@Component({
  selector: 'ac-theme-picker',
  templateUrl: './theme-picker.html',
  styleUrl: './theme-picker.scss',
  host: { '(document:pointerdown)': 'dismissTheme($event)' },
})
export class ThemePicker {
  private readonly document = inject(DOCUMENT);
  protected readonly theme = signal(initialAtlasTheme(this.document));
  private readonly disclosure = viewChild<ElementRef<HTMLDetailsElement>>('themeMenu');
  readonly opened = output<void>();

  constructor() {
    applyAtlasTheme(this.document, this.theme());
  }

  close(): void {
    const menu = this.disclosure()?.nativeElement;
    if (menu) menu.open = false;
  }

  protected chooseTheme(theme: AtlasTheme, menu: HTMLDetailsElement): void {
    this.theme.set(theme);
    applyAtlasTheme(this.document, theme, true);
    menu.open = false;
    menu.querySelector('summary')?.focus();
  }

  protected dismissTheme(event: PointerEvent): void {
    const menu = this.disclosure()?.nativeElement;
    if (menu?.open && !menu.contains(event.target as Node | null)) menu.open = false;
  }

  protected closeOnEscape(menu: HTMLDetailsElement, event: Event): void {
    if (!menu.open) return;
    event.preventDefault();
    event.stopPropagation();
    menu.open = false;
    menu.querySelector('summary')?.focus();
  }
}
