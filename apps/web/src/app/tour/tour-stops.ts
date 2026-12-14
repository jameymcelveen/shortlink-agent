import { SOURCE_URL } from '../pages/showcase-pages';

/** A link from a tour stop to something outside this app. */
export interface TourLink {
  readonly label: string;
  readonly href: string;
}

/**
 * One stop on the guided tour. A stop with a route is checked off when the
 * visitor opens that route. A stop with only links is checked off when the
 * visitor opens one of them, or marks it seen.
 */
export interface TourStop {
  readonly id: string;
  /** The step label in the waterfall. */
  readonly title: string;
  /** Why this stop matters for the Agents for Good role, in one line. */
  readonly why: string;
  /** The app route this stop shows, such as "/security". */
  readonly route?: string;
  /** Where to look on that page, in a few words. */
  readonly look?: string;
  /** Links that leave the app, for stops that live in the repo. */
  readonly links?: readonly TourLink[];
}

/**
 * The tour in the order I want a visitor to see it. Routes match
 * app.routes.ts, so the tour never sends anyone to a page that is not there.
 */
export const TOUR_STOPS: readonly TourStop[] = [
  {
    id: 'home',
    title: 'Home',
    route: '/home',
    why: 'A small, real product: shorten a link and a careful agent reviews it before it goes live.',
    look: 'Try the shortener in the hero card.',
  },
  {
    id: 'overview',
    title: 'Overview',
    route: '/overview',
    why: 'Your links and their review status, and the map of how every part fits together.',
    look: 'Find the How it fits together map.',
  },
  {
    id: 'architecture',
    title: 'Architecture',
    route: '/architecture',
    why: 'The whole system as a metro map, from the browser through the SSRF guard to the model and back.',
    look: 'Ride each line stop by stop.',
  },
  {
    id: 'agent-trace',
    title: 'Agent trace',
    route: '/agent-trace',
    why: 'Agent observability: every prompt, tool call and verdict, and a person approves or rejects a risky link.',
    look: 'Approve or reject a link that is waiting.',
  },
  {
    id: 'security',
    title: 'Security demos',
    route: '/security',
    why: 'Agents for good still need guardrails: SSRF, rate limits and a page that tries prompt injection.',
    look: 'Try to break it.',
  },
  {
    id: 'evals',
    title: 'Evals',
    route: '/evals',
    why: 'How the agent is measured: labeled cases, pass rate, latency and cost per prompt version.',
    look: 'Read the agent report card.',
  },
  {
    id: 'api-explorer',
    title: 'API explorer',
    route: '/api-explorer',
    why: 'The live .NET API, including an x402 paid endpoint that another agent can pay to call.',
    look: 'Call an endpoint, then try the x402 one.',
  },
  {
    id: 'inception',
    title: 'Inception',
    route: '/how-its-built/inception',
    why: 'Where work starts: an epic from a stakeholder, refined by the team into a brief, with who approved each step.',
    look: 'Follow the paper trail.',
  },
  {
    id: 'workflow',
    title: 'Dev workflow',
    route: '/how-its-built/workflow',
    why: 'How work moves from brief to spec to Gherkin to passing tests, one slice at a time.',
    look: 'Step through the workflow.',
  },
  {
    id: 'claude-code',
    title: 'Claude Code',
    route: '/how-its-built/claude-code',
    why: 'AI-native development inside written rules: CLAUDE.md, hooks, sub-agents and human gates.',
    look: 'Walk through the setup.',
  },
  {
    id: 'practices',
    title: 'Practices and CI',
    route: '/how-its-built/practices',
    why: 'The quality bar: analyzers, warnings as errors, Nx affected builds and releases a person approves.',
    look: 'See the gates before production.',
  },
  {
    id: 'slides',
    title: 'Slides',
    route: '/slides',
    why: 'The same story as a short talk, built with SKY UX, including how a short link works.',
    look: 'Present the deck.',
  },
  {
    id: 'agent-surfaces',
    title: 'Beyond the browser',
    why: 'The same API from other agent surfaces: a Chrome extension, a Claude Agent Skill and an MCP server.',
    links: [
      {
        label: 'Chrome extension',
        href: `${SOURCE_URL}/tree/main/apps/chrome-extension`,
      },
      {
        label: 'Claude Agent Skill',
        href: `${SOURCE_URL}/tree/main/skills/shortlink`,
      },
      {
        label: 'MCP server',
        href: `${SOURCE_URL}/tree/main/src/ShortlinkAgent.Mcp`,
      },
    ],
  },
];

/** The stop for a URL, matching its path and ignoring query and fragment. */
export function stopForUrl(url: string): TourStop | undefined {
  const path = url.split(/[?#]/)[0].replace(/\/+$/, '') || '/';
  return TOUR_STOPS.find((stop) => stop.route === path);
}
