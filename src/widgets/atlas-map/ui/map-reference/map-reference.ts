import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'ac-map-reference',
  template: `
    <div class="reference-caption">
      <span>{{ unitsText() }} ум. од.</span>
      <span>×{{ factorText() }}</span>
    </div>
    <span class="reference-bar" [style.width.px]="reading().pixels"></span>
  `,
  styleUrl: './map-reference.scss',
  host: {
    role: 'img',
    '[attr.aria-label]': 'description()',
    title: 'Умовні одиниці реконструкції, не кілометри. ×1 — огляд поточної епохи.',
  },
})
export class MapReference {
  readonly reading = input.required<{ units: number; pixels: number }>();
  readonly factor = input.required<number>();
  private readonly numberFormat = new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 2 });
  protected readonly unitsText = computed(() => this.numberFormat.format(this.reading().units));
  protected readonly factorText = computed(() => this.numberFormat.format(this.factor()));
  protected readonly description = computed(
    () =>
      'Масштабна лінійка: ' +
      this.unitsText() +
      ' умовних одиниць, наближення ×' +
      this.factorText() +
      ' від огляду епохи',
  );
}
