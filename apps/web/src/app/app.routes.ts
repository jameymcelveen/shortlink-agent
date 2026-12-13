import { Route } from '@angular/router';
import { SHOWCASE_PAGES } from './pages/showcase-pages';

export const appRoutes: Route[] = [
  { path: '', pathMatch: 'full', redirectTo: SHOWCASE_PAGES[0].path },
  ...SHOWCASE_PAGES.map(
    (page): Route => ({
      path: page.path,
      title: `${page.title} | ShortLink Agent`,
      data: { title: page.title, summary: page.summary, built: page.built },
      loadComponent:
        page.loadComponent ??
        (() => import('./pages/showcase-page').then((m) => m.ShowcasePage)),
    }),
  ),
  { path: '**', redirectTo: SHOWCASE_PAGES[0].path },
];
