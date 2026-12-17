import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'ac-placeholder-page',
  templateUrl: './placeholder-page.html',
  styleUrl: './placeholder-page.scss',
})
export class PlaceholderPage {
  readonly heading = input.required<string>();
  readonly slug = input<string>();

  protected readonly title = computed(() => {
    const slug = this.slug();
    return slug ? `${this.heading()}: ${slug}` : this.heading();
  });
}
