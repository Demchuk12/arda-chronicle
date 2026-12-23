import { effect, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';

/** Names the browser tab after the entry on the page. An unknown entry keeps the title of the route. */
export function nameTab(name: () => string | undefined): void {
  const title = inject(Title);
  effect(() => {
    const entry = name();
    if (entry) title.setTitle(`${entry} · Хроніки Арди`);
  });
}
