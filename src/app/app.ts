import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ThemePicker } from './theme-picker/theme-picker';

@Component({
  imports: [RouterOutlet, RouterLink, RouterLinkActive, ThemePicker],
  selector: 'ac-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  protected closeMobileMenu(menu: HTMLDetailsElement, event: Event): void {
    if (menu.open) {
      event.preventDefault();
      menu.open = false;
      menu.querySelector('summary')?.focus();
    }
  }

  protected readonly nav = [
    { link: '/', label: 'Карта', exact: true },
    { link: '/mistsia', label: 'Місця', exact: false },
    { link: '/bytvy', label: 'Битви', exact: false },
    { link: '/postati', label: 'Постаті', exact: false },
    { link: '/artefakty', label: 'Артефакти', exact: false },
    { link: '/epokhy/third-age', label: 'Епохи', exact: false },
  ];
}
