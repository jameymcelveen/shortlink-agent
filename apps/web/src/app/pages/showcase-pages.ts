/**
 * The showcase pages, in tab order. Each one becomes a route and a tab, and
 * every page but Home gets a card on Home. Pages that are not built yet show
 * a short "coming next" note, so the app never claims a feature the repo
 * does not have.
 */
export interface ShowcasePage {
  /** The URL path, also used as the tab's permalink. */
  readonly path: string;
  /** The tab label. */
  readonly title: string;
  /** A short label above the title on the Home card. */
  readonly kicker: string;
  /** One or two plain sentences on what the page will show. */
  readonly summary: string;
  /** A SKY UX icon name for the page's card. */
  readonly icon: string;
  /** False until the page has real content behind it. */
  readonly built: boolean;
}

export const HOME_PATH = 'home';
export const HOW_ITS_BUILT_PATH = 'how-its-built';

export const SHOWCASE_PAGES: readonly ShowcasePage[] = [
  {
    path: HOME_PATH,
    title: 'Home',
    kicker: 'Start here',
    summary: 'A link shortener with a careful agent inside.',
    icon: 'home',
    built: true,
  },
  {
    path: 'overview',
    title: 'Overview',
    kicker: 'Get going',
    summary:
      'Your new links, what needs attention, and the quickest way into each demo.',
    icon: 'compass-northwest',
    built: true,
  },
  {
    path: 'api-explorer',
    title: 'API explorer',
    kicker: 'Try it live',
    summary:
      'Call the live API: create a short link, follow it and read its click stats.',
    icon: 'code',
    built: true,
  },
  {
    path: 'agent-trace',
    title: 'Agent trace',
    kicker: 'Watch it think',
    summary:
      'Watch the review agent work step by step: the prompt, the tool call, the verdict and the human approval.',
    icon: 'bot',
    built: true,
  },
  {
    path: 'evals',
    title: 'Evals',
    kicker: 'Measure it',
    summary:
      'The labeled prompt eval cases, their latest pass rate, and latency and cost over time.',
    icon: 'data-trending',
    built: true,
  },
  {
    path: 'security',
    title: 'Security demos',
    kicker: 'Try to break it',
    summary:
      'Try the guardrails: the SSRF guard, rate limiting and a prompt-injection page the agent must not obey.',
    icon: 'shield-keyhole',
    built: true,
  },
  {
    path: 'architecture',
    title: 'Architecture',
    kicker: 'Take the tour',
    summary:
      'Ride the metro map from the browser to the model and back, one stop at a time.',
    icon: 'vehicle-subway',
    built: true,
  },
  {
    path: HOW_ITS_BUILT_PATH,
    title: "How it's built",
    kicker: 'See the process',
    summary:
      'From the epic a stakeholder signed to spec, Gherkin and passing tests, the Claude Code workflow, and the CI gates.',
    icon: 'wrench-screwdriver',
    built: true,
  },
];

/** The vertical tabs inside How it's built. Each has its own address. */
export const HOW_ITS_BUILT_SECTIONS: readonly ShowcasePage[] = [
  {
    path: 'inception',
    title: 'Inception',
    kicker: 'Step 1',
    summary:
      'The paper trail before the build: the epic the stakeholders signed, the refinement notes, the brief, the plan and the features.',
    icon: 'document-text',
    built: true,
  },
  {
    path: 'workflow',
    title: 'Dev workflow',
    kicker: 'Step 2',
    summary:
      'From brief to Spec Kit to Gherkin scenarios to passing tests, one slice at a time.',
    icon: 'workflow-teammate-circle',
    built: true,
  },
  {
    path: 'claude-code',
    title: 'Claude Code',
    kicker: 'Step 3',
    summary:
      'How Claude Code was used: CLAUDE.md, slash commands, hooks, sub-agents and the human review gates.',
    icon: 'sparkles',
    built: true,
  },
  {
    path: 'practices',
    title: 'Practices and CI',
    kicker: 'Step 4',
    summary:
      'Analyzers, warnings as errors, format checks, the Nx affected pipeline on every pull request, and releases a person approves.',
    icon: 'checkmark-square',
    built: true,
  },
];

/** Where the code for this whole demo lives. */
export const SOURCE_URL = 'https://github.com/jameymcelveen/shortlink-agent';
