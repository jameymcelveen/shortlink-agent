import { Route } from '@angular/router';
import {
  HOME_PATH,
  HOW_ITS_BUILT_PATH,
  HOW_ITS_BUILT_SECTIONS,
  SHOWCASE_PAGES,
  ShowcasePage,
} from './pages/showcase-pages';

const title = (page: ShowcasePage): string => `${page.title} | ShortLink Agent`;

/** Pages with their own component. The rest use the placeholder page. */
const BUILT_PAGES: Record<string, Route['loadComponent']> = {
  [HOME_PATH]: () => import('./pages/home/home').then((m) => m.Home),
  overview: () => import('./pages/overview/overview').then((m) => m.Overview),
  'api-explorer': () =>
    import('./pages/api-explorer/api-explorer').then((m) => m.ApiExplorer),
  'agent-trace': () =>
    import('./pages/agent-trace/agent-trace').then((m) => m.AgentTrace),
  evals: () => import('./pages/evals/evals').then((m) => m.Evals),
  security: () => import('./pages/security/security').then((m) => m.Security),
  architecture: () =>
    import('./pages/architecture/architecture-page').then(
      (m) => m.ArchitecturePage,
    ),
};

const pageRoutes = SHOWCASE_PAGES.filter(
  (page) => page.path !== HOW_ITS_BUILT_PATH,
).map(
  (page): Route => ({
    path: page.path,
    title: title(page),
    data: { title: page.title, summary: page.summary, built: page.built },
    loadComponent:
      BUILT_PAGES[page.path] ??
      (() => import('./pages/showcase-page').then((m) => m.ShowcasePage)),
  }),
);

const howItsBuilt = SHOWCASE_PAGES.find(
  (page) => page.path === HOW_ITS_BUILT_PATH,
);

export const appRoutes: Route[] = [
  {
    path: 'slides',
    title: 'Slides | ShortLink Agent',
    loadComponent: () => import('./pages/slides/slides').then((m) => m.Slides),
  },
  {
    path: '',
    loadComponent: () => import('./shell/shell').then((m) => m.Shell),
    children: [
      { path: '', pathMatch: 'full', redirectTo: HOME_PATH },
      ...pageRoutes,
      {
        path: HOW_ITS_BUILT_PATH,
        pathMatch: 'full',
        redirectTo: `${HOW_ITS_BUILT_PATH}/${HOW_ITS_BUILT_SECTIONS[0].path}`,
      },
      {
        path: `${HOW_ITS_BUILT_PATH}/:section`,
        title: howItsBuilt ? title(howItsBuilt) : undefined,
        loadComponent: () =>
          import('./pages/how-its-built/how-its-built').then(
            (m) => m.HowItsBuilt,
          ),
      },
      // The process pages used to be top tabs. Keep their old links working.
      ...HOW_ITS_BUILT_SECTIONS.map(
        (section): Route => ({
          path: section.path,
          redirectTo: `${HOW_ITS_BUILT_PATH}/${section.path}`,
        }),
      ),
      { path: '**', redirectTo: HOME_PATH },
    ],
  },
];
