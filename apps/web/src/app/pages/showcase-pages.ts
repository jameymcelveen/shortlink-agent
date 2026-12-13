import { Type } from '@angular/core';

/**
 * The showcase pages, in tab order. Each one becomes a route and a tab.
 * Pages that are not built yet show a short "coming next" note, so the
 * shell never claims a feature the repo does not have.
 */
export interface ShowcasePage {
  /** The URL path, also used as the tab's permalink. */
  readonly path: string;
  /** The tab label. */
  readonly title: string;
  /** One or two plain sentences on what the page will show. */
  readonly summary: string;
  /** False until the page has real content behind it. */
  readonly built: boolean;
  /** The page's own component. Pages without one use the placeholder page. */
  readonly loadComponent?: () => Promise<Type<unknown>>;
}

export const SHOWCASE_PAGES: readonly ShowcasePage[] = [
  {
    path: 'overview',
    title: 'Overview',
    summary:
      'A short-link service that will get a human-gated LLM agent, built for the Blackbaud Agents for Good tech discussion. The link service works today. The agent comes next.',
    built: true,
  },
  {
    path: 'api-explorer',
    title: 'API explorer',
    summary:
      'Call the live API: create a short link, follow it and read its click stats.',
    built: false,
  },
  {
    path: 'agent-trace',
    title: 'Agent trace',
    summary:
      'Watch the review agent work step by step: the prompt, the tool call, the verdict and the human approval.',
    built: false,
  },
  {
    path: 'evals',
    title: 'Evals',
    summary:
      'The labeled prompt eval cases, their latest pass rate, and latency and cost over time.',
    built: false,
  },
  {
    path: 'security',
    title: 'Security demos',
    summary:
      'Try the guardrails: the SSRF guard, rate limiting and a prompt-injection page the agent must not obey.',
    built: false,
  },
  {
    path: 'architecture',
    title: 'Architecture',
    summary:
      'A metro map of how one short link travels through the browser, Cloudflare, the API, SQL Server and the review agent.',
    built: true,
    loadComponent: () =>
      import('./architecture/architecture-page').then((m) => m.ArchitecturePage),
  },
  {
    path: 'workflow',
    title: 'Dev workflow',
    summary:
      'From brief to Spec Kit to Gherkin scenarios to passing tests, one slice at a time.',
    built: false,
  },
  {
    path: 'claude-code',
    title: 'Claude Code',
    summary:
      'How Claude Code was used: CLAUDE.md, slash commands, hooks, sub-agents and the human review gates.',
    built: false,
  },
  {
    path: 'practices',
    title: 'Practices and CI',
    summary:
      'Analyzers, warnings as errors, format checks and the Nx affected pipeline that runs on every pull request.',
    built: false,
  },
];
