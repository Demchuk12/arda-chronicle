import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { ARDA_ICON_PATHS, type ArdaIconName } from './icon-paths';

/** Decorative only: place names, control labels and button names must remain text. */
@Component({
  selector: 'ac-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  template: `
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.65"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      @for (path of paths(); track path) {
        <path [attr.d]="path" />
      }
    </svg>
  `,
  styles: `
    :host {
      display: inline-flex;
      flex: 0 0 auto;
      inline-size: var(--ac-icon-size, 1.25em);
      block-size: var(--ac-icon-size, 1.25em);
      line-height: 1;
      vertical-align: -0.17em;
      pointer-events: none;
    }
    svg {
      display: block;
      inline-size: 100%;
      block-size: 100%;
    }
  `,
})
export class ArdaIcon {
  readonly name = input.required<ArdaIconName>();
  protected readonly paths = computed(() => ARDA_ICON_PATHS[this.name()]);
}
