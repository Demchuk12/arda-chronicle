import { Routes } from '@angular/router';

const SITE = 'Хроніки Арди';
const page = (path: string, heading: string): Routes[number] => ({
  path,
  title: path ? `${heading} · ${SITE}` : SITE,
  data: { heading },
  loadComponent: () => import('@pages/placeholder').then((m) => m.PlaceholderPage),
});

export const routes: Routes = [
  {
    path: '',
    title: SITE,
    loadComponent: () => import('@pages/atlas').then((m) => m.AtlasPage),
  },
  page('bytvy', 'Битви'),
  page('bytvy/:slug', 'Битва'),
  page('postati', 'Постаті'),
  page('postati/:slug', 'Постать'),
  page('artefakty', 'Артефакти'),
  page('artefakty/:slug', 'Артефакт'),
  page('mistsia/:slug', 'Місце'),
  page('epokhy/:slug', 'Епоха'),
  { path: '**', redirectTo: '' },
];
