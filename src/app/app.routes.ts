import { Routes } from '@angular/router';

const SITE = 'Хроніки Арди';

export const routes: Routes = [
  {
    path: '',
    title: SITE,
    loadComponent: () => import('@pages/atlas').then((m) => m.AtlasPage),
  },
  {
    path: 'bytvy',
    title: `Битви · ${SITE}`,
    loadComponent: () => import('@pages/battles').then((m) => m.BattlesListPage),
  },
  {
    path: 'bytvy/:slug',
    title: `Битва · ${SITE}`,
    loadComponent: () => import('@pages/battles').then((m) => m.BattleDetailPage),
  },
  {
    path: 'postati',
    title: `Постаті · ${SITE}`,
    loadComponent: () => import('@pages/figures').then((m) => m.FiguresListPage),
  },
  {
    path: 'postati/rodovody',
    title: `Родоводи · ${SITE}`,
    loadComponent: () => import('@pages/figures').then((m) => m.GenealogyPage),
  },
  {
    path: 'postati/:slug',
    title: `Постать · ${SITE}`,
    loadComponent: () => import('@pages/figures').then((m) => m.FigureDetailPage),
  },
  {
    path: 'artefakty',
    title: `Артефакти · ${SITE}`,
    loadComponent: () => import('@pages/artifacts').then((m) => m.ArtifactsListPage),
  },
  {
    path: 'artefakty/:slug',
    title: `Артефакт · ${SITE}`,
    loadComponent: () => import('@pages/artifacts').then((m) => m.ArtifactDetailPage),
  },
  {
    path: 'mistsia',
    title: `Місця · ${SITE}`,
    loadComponent: () => import('@pages/places/list').then((m) => m.PlacesListPage),
  },
  {
    path: 'mistsia/:slug',
    title: `Місце · ${SITE}`,
    loadComponent: () => import('@pages/places/detail').then((m) => m.PlaceDetailPage),
  },
  {
    path: 'epokhy/:slug',
    title: `Епоха · ${SITE}`,
    loadComponent: () => import('@pages/eras').then((m) => m.EraDetailPage),
  },
  { path: '**', redirectTo: '' },
];
