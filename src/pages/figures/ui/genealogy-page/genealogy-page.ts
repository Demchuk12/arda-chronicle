import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { FAMILY_TREES, familyMembers, figureBySlug } from '@entities/figure';
import { nameTab } from '@shared/lib';
import { BOOK_TITLES } from '@shared/model';

@Component({
  selector: 'ac-genealogy-page',
  imports: [RouterLink, NgTemplateOutlet],
  templateUrl: './genealogy-page.html',
  styleUrl: './genealogy-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GenealogyPage {
  readonly rod = input<string>();
  readonly osoba = input<string>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly trees = FAMILY_TREES;
  protected readonly bookTitles = BOOK_TITLES;
  protected readonly tree = computed(
    () => FAMILY_TREES.find((item) => item.id === this.rod()) ?? FAMILY_TREES[0],
  );

  protected readonly selectedPerson = computed(() => {
    const slug = this.osoba();
    return slug && familyMembers(this.tree().root).includes(slug) ? figureBySlug(slug) : undefined;
  });

  protected focusPerson(): void {
    const selected = this.host.nativeElement.querySelector<HTMLElement>('.highlighted a');
    if (!selected) return;
    selected.scrollIntoView({ block: 'center' });
    selected.focus({ preventScroll: true });
  }

  constructor() {
    nameTab(() => 'Родоводи · ' + this.tree().title);
  }
}
