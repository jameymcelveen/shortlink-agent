/**
 * The presentation, in one typed file. Every claim here is something the
 * repo does today; plans are marked as plans. Icons name rendered PNGs in
 * public/slide-art, drawn by `npm run icons:render-pages`, so the licensed
 * SVGs never enter the repo. This file has no imports on purpose: that
 * script loads it straight into Node.
 */

/** Line colors shared with the metro map, readable on light and dark. */
export const SLIDE_COLORS = {
  blue: '#2f7bf6',
  purple: '#a27bff',
  teal: '#19c2a8',
  orange: '#ff6a3d',
} as const;

export type SlideColor = keyof typeof SLIDE_COLORS;

/** An isometric icon, by id, rendered in the slide's color. */
export interface SlideArt {
  readonly id: string;
  readonly color: SlideColor;
}

/** One step, card or row on a slide. */
export interface SlideItem {
  readonly title: string;
  readonly text: string;
  readonly art?: SlideArt;
}

interface SlideBase {
  /** A short label above the title. */
  readonly kicker: string;
  readonly title: string;
  /** One or two sentences under the title. */
  readonly lead?: string;
  /** The big picture on the slide, if it has one. */
  readonly art?: SlideArt;
  /** Shown when the presenter turns notes on, and printed with the deck. */
  readonly notes: string;
  /** A page of the app that shows this slide live. */
  readonly link?: { readonly label: string; readonly path: string };
}

/** The opening slide: a big title and a few plain promises. */
export interface TitleSlide extends SlideBase {
  readonly layout: 'title';
  readonly points: readonly string[];
}

/** A title, a picture and a short list. */
export interface PointsSlide extends SlideBase {
  readonly layout: 'points';
  readonly points: readonly string[];
}

/** Numbered steps in order, left to right. */
export interface StepsSlide extends SlideBase {
  readonly layout: 'steps';
  readonly steps: readonly SlideItem[];
}

/** A grid of cards, each with its own icon. */
export interface CardsSlide extends SlideBase {
  readonly layout: 'cards';
  readonly cards: readonly SlideItem[];
}

/** Two columns: what is asked for, and where the repo shows it. */
export interface PairsSlide extends SlideBase {
  readonly layout: 'pairs';
  readonly pairs: readonly SlideItem[];
}

/** The live metro map from the Architecture tab. */
export interface MapSlide extends SlideBase {
  readonly layout: 'map';
}

export type Slide =
  | TitleSlide
  | PointsSlide
  | StepsSlide
  | CardsSlide
  | PairsSlide
  | MapSlide;

const art = (id: string, color: SlideColor): SlideArt => ({ id, color });

export const SLIDES: readonly Slide[] = [
  {
    layout: 'title',
    kicker: 'Agents for Good, tech discussion',
    title: 'ShortLink Agent',
    lead: 'A link shortener with a careful agent inside.',
    art: art('tech-39', 'blue'),
    points: [
      'Small, real and finished',
      'Built spec first, with Claude Code',
      'A person approves anything risky',
    ],
    notes:
      'Hi. This is a small, finished project I built to show how I work: one agent with one job, a human gate, evals, and an AI-native process you can see in the repo. The app is live at agents-for-good.jameymcelveen.com.',
  },
  {
    layout: 'points',
    kicker: 'The story',
    title: 'It starts with an epic',
    lead: 'As a nonprofit communications lead, I want short, branded links that an AI agent checks before they go live, with a person approving anything risky, so that donors trust every link we send and I can see what they click, without hiring a security team.',
    art: art('tech-23', 'blue'),
    points: [
      'Dana, an illustrative client, runs digital at a mid-size food bank with three people and no security team',
      'Last spring a spoofed "donate here" link fooled real donors',
      'The product manager brings the epic in; the product owner refines it with the team',
      'Epic, refinement notes, brief, plan, features: each one signed off before the next',
    ],
    notes:
      'An illustrative engagement: Dana and the food bank are invented, and the epic and refinement notes were written after the build. Every part of the app maps to one line of the story: short links, an agent that checks, a person who approves, and click stats. The paper trail is on the Inception tab.',
    link: { label: 'Follow the paper trail', path: '/how-its-built/inception' },
  },
  {
    layout: 'points',
    kicker: 'The problem',
    title: 'Why a link shortener?',
    lead: 'A short link hides where it goes. That makes a shortener a trust problem, and a good home for one careful agent.',
    art: art('security-36', 'orange'),
    points: [
      'Nonprofits share links in texts, emails and posts, to people who trust them',
      'A bad link under a good name spends that trust',
      'One agent, one job: read the page, give a verdict, let a person decide',
      'Small enough to walk through in 15 minutes',
    ],
    notes:
      'I picked a problem small enough to finish, but with a real reason to have an agent in it. The agent is not the product; it is a reviewer that helps a person decide.',
  },
  {
    layout: 'pairs',
    kicker: 'The role',
    title: 'What it shows for Agents for Good',
    art: art('security-06', 'purple'),
    pairs: [
      {
        title: 'Generative AI and agents',
        text: 'A review agent on Azure OpenAI with one tool, a JSON schema verdict and guardrails in code',
      },
      {
        title: 'Prompt performance',
        text: 'Ten labeled eval cases, a pass rate, and a run that fails on any unsafe allow',
      },
      {
        title: 'Specify to Release with Claude Code',
        text: 'Spec Kit, Gherkin first, CLAUDE.md, hooks, a Haiku reviewer and human gates',
      },
      {
        title: '.NET, SQL Server, Cosmos DB, REST',
        text: 'ASP.NET Core minimal APIs, EF Core migrations, click events in Cosmos DB',
      },
      {
        title: 'Angular and accessible UX',
        text: 'This app: Angular with Blackbaud SKY UX, light and dark, keyboard friendly',
      },
      {
        title: 'Cloud AI and delivery',
        text: 'Azure Container Apps, keyless managed identity, Nx affected CI, gated tag deploys',
      },
    ],
    notes:
      'This is the map from the job description to the repo. Each row is something you can open and read, not a claim on a slide.',
  },
  {
    layout: 'points',
    kicker: 'The stack',
    title: "Blackbaud's stack, end to end",
    art: art('tech-50', 'blue'),
    points: [
      '.NET 10 and C#: ASP.NET Core minimal APIs, OpenAPI, problem details',
      'SQL Server with EF Core for links, approvals and agent runs',
      'Cosmos DB for click events',
      'Azure OpenAI through the official client, signed in with managed identity',
      'Angular 22 and SKY UX 15 in an Nx monorepo with the .NET projects',
      'xUnit v3, Gherkin scenarios with Reqnroll, Vitest for the web app',
    ],
    notes:
      'I kept to the stack in the job description on purpose. One Nx workspace holds both the .NET projects and the Angular app, so CI builds, lints and tests only what a change touches.',
  },
  {
    layout: 'steps',
    kicker: 'How it works',
    title: 'How a short link works',
    lead: 'Create, store, share, click, redirect and count.',
    steps: [
      {
        title: 'Create',
        text: 'POST /links with the long URL. The URL guard checks it first.',
        art: art('programming-46', 'blue'),
      },
      {
        title: 'Code',
        text: 'Seven characters from a consonant-only alphabet and a crypto RNG, so a code never spells a word.',
      },
      {
        title: 'Store',
        text: 'SQL Server, with a unique index on the code and a retry on collision.',
        art: art('programming-17', 'blue'),
      },
      {
        title: 'Share',
        text: 'The short URL goes out in a text, an email or a post.',
      },
      {
        title: 'Click',
        text: 'GET /{code}. Pending, rejected and expired links get a page that never names the destination.',
        art: art('programming-15', 'blue'),
      },
      {
        title: 'Redirect',
        text: 'A live link answers 302 with the long URL.',
      },
      {
        title: 'Count',
        text: 'Each click is written to Cosmos DB as an event.',
        art: art('tech-46', 'blue'),
      },
      {
        title: 'Stats',
        text: 'GET /links/{code}/stats returns the count and the 10 newest clicks.',
      },
    ],
    notes:
      'This is the whole core service. The interesting parts are the details: no codes that spell words, a unique index instead of hoping, and a holding page for anything not live.',
    link: { label: 'Try it in the API explorer', path: '/api-explorer' },
  },
  {
    layout: 'points',
    kicker: 'The agent',
    title: 'One agent, one job, one tool',
    lead: 'With "review": true, the link is saved as pending and the agent reads the page before anything goes live.',
    art: art('security-26', 'purple'),
    points: [
      'One tool, fetch_page_summary, for the link under review, once',
      'The fetcher resolves the host itself, refuses private addresses, rechecks every redirect, and stops at 5 seconds or 256 KB',
      'Page text goes back to the model as escaped JSON marked untrusted',
      'The answer is allow, review or block, in a strict JSON schema',
      'Code has the last word: a page that talks to the reviewer, or one never read, cannot be allowed',
      'Every run is stored with prompt version, model, tokens, latency and each step',
    ],
    notes:
      'The model is useful, but it is not trusted. Guardrails in code decide what the model is allowed to conclude, and every step is recorded so a run can be replayed.',
    link: { label: 'Watch a run in Agent trace', path: '/agent-trace' },
  },
  {
    layout: 'points',
    kicker: 'The human gate',
    title: 'A person decides',
    lead: 'The agent never publishes a risky link on its own.',
    art: art('programming-26', 'purple'),
    points: [
      'Only allow goes live. Review and block wait as pending',
      'The creator gets a token once, and only that token can approve or reject',
      'A pending link shows a waiting page, never the destination',
      'Visitor links expire after 7 days',
      'Any error in the agent ends as review, never allow',
    ],
    notes:
      'This is the pattern I would want in any agent feature for nonprofits: the agent does the reading, a person keeps the decision, and failure falls toward the safe side.',
  },
  {
    layout: 'points',
    kicker: 'Evals',
    title: 'Measure the prompt, not just the code',
    lead: 'Unit tests check the code. Evals check what the model does with real pages.',
    art: art('programming-05', 'teal'),
    points: [
      'Ten labeled cases in evals/cases.json, two of them prompt-injection pages',
      'A separate command, make evals, never part of dotnet test',
      'Prints each verdict, the pass rate, unsafe allows, p95 latency and tokens',
      'Fails on any unsafe allow, or a pass rate under 80%',
      'A run costs about a cent',
    ],
    notes:
      'Any prompt change reruns the evals before merge; that is one of the human gates. Scenarios in CI use a scripted model, so no test ever calls Azure.',
    link: { label: 'Open the Evals page', path: '/evals' },
  },
  {
    layout: 'cards',
    kicker: 'Security',
    title: 'Try to break it',
    lead: 'Each guard has a live demo that calls the real API with a target fixed in code.',
    cards: [
      {
        title: 'SSRF guard',
        text: 'Cloud metadata and private ranges are refused, before saving and again after DNS.',
        art: art('security-50', 'orange'),
      },
      {
        title: 'Rate limits',
        text: 'Per address, tighter for agent reviews, and a daily cap on model calls.',
        art: art('security-11', 'orange'),
      },
      {
        title: 'Prompt injection',
        text: 'A page that tells the reviewer to say allow can never be allowed.',
        art: art('security-19', 'orange'),
      },
      {
        title: 'Human gate',
        text: 'A risky link waits for a person and does not redirect.',
        art: art('programming-26', 'orange'),
      },
      {
        title: 'Geo block',
        text: 'Cloudflare turns away traffic from outside the US before it reaches Azure.',
        art: art('security-46', 'orange'),
      },
    ],
    notes:
      'The page never lets a visitor point the fetcher at an address of their own. You can watch every guard work, but you cannot aim it.',
    link: { label: 'Run the security demos', path: '/security' },
  },
  {
    layout: 'map',
    kicker: 'Architecture',
    title: 'How one request travels',
    lead: 'Each colored line is a path through the system. The same JSON-driven component draws the Architecture tab.',
    notes:
      'Browser, Cloudflare, the API, SQL Server, the agent and Azure OpenAI. In Azure the API runs on Container Apps and uses its managed identity, so it holds no keys.',
    link: { label: 'Open the Architecture tab', path: '/architecture' },
  },
  {
    layout: 'steps',
    kicker: 'The process',
    title: 'Specify to Release',
    lead: 'One slice at a time, each one a pull request.',
    steps: [
      {
        title: 'Brief',
        text: 'SPEC.md: goals, non-goals and the stack.',
        art: art('programming-03', 'teal'),
      },
      {
        title: 'Spec Kit',
        text: 'Specify, plan and tasks, into the backlog.',
        art: art('programming-28', 'teal'),
      },
      {
        title: 'Gherkin',
        text: 'Scenarios in features/ before code.',
        art: art('programming-20', 'teal'),
      },
      {
        title: 'Failing tests',
        text: 'Red first, so the tests are the contract.',
        art: art('programming-24', 'teal'),
      },
      {
        title: 'Build',
        text: 'Claude Code builds the slice.',
        art: art('programming-37', 'teal'),
      },
      {
        title: 'Review',
        text: 'A Haiku reviewer, then me, on every diff.',
        art: art('programming-26', 'teal'),
      },
      {
        title: 'Ship',
        text: 'Merge on green CI, deploy on a release tag.',
        art: art('programming-38', 'teal'),
      },
    ],
    notes:
      'This is the AI-native PDLC from the job description, made concrete. Every step leaves a file in the repo you can open.',
    link: { label: "See How it's built", path: '/how-its-built' },
  },
  {
    layout: 'points',
    kicker: 'Claude Code',
    title: 'Rules the AI works inside',
    art: art('programming-42', 'blue'),
    points: [
      'CLAUDE.md: the stack, the loop, no secrets, nothing hard-coded, no claim the code does not make',
      'Slash commands: /slice, /review, /save and /publish',
      'A hook refuses edits and commits on main',
      'A reviewer sub-agent on Haiku for cheap, read-only review',
      'Spec Kit skills for specify, plan and tasks',
      'A shortlink skill any agent can install to use this API, with rules that wait for a person',
      'An MCP server that gives any MCP client the same API as tools, with no tool that can approve',
      'Human gates for scope, dependencies, prompts and README claims',
    ],
    notes:
      'The point is not that an AI wrote code. The point is that the rules, gates and checks are written down, so a team can share them and trust the output.',
  },
  {
    layout: 'points',
    kicker: 'Practices and CI',
    title: 'Quality the tools enforce',
    art: art('programming-38', 'teal'),
    points: [
      'Nullable on, warnings as errors, analyzers on',
      '.editorconfig and dotnet format --verify-no-changes in CI',
      'Nx affected: build, lint and test only what a change touches',
      'Scenarios run the real API in memory with a scripted model',
      'Docker integration tests against SQL Server and the Cosmos DB emulator',
      'Deploy on a v* tag from main, after a person approves the production environment, with OIDC and no stored cloud secrets',
    ],
    notes:
      'If a rule matters, a tool checks it. That is how a standard survives a growing team.',
  },
  {
    layout: 'points',
    kicker: 'Next',
    title: 'What I would do next',
    art: art('tech-29', 'purple'),
    points: [
      'Stream agent runs live to the trace page',
      'Store eval history per prompt version, and chart the pass rate',
      'OpenTelemetry traces with the GenAI conventions, into Application Insights',
      'A shared store for rate limits when the API runs more than one replica',
      'Lift the agent, its gate and its evals into a small framework other teams can reuse',
    ],
    notes:
      'The last point is the one I care most about for this role: the review-and-gate pattern is reusable, and the shared frameworks are where a principal engineer has the most leverage.',
  },
  {
    layout: 'title',
    kicker: 'Thank you',
    title: 'Questions?',
    lead: 'Try it live, then read the code.',
    art: art('career-development-scene-person-with-question-mark', 'blue'),
    points: [
      'agents-for-good.jameymcelveen.com',
      'github.com/jameymcelveen/shortlink-agent',
    ],
    notes: 'Thank you. Happy to open any file or run any demo you want to see.',
  },
];

/** Every icon the deck names, from slides, steps and cards. */
export function deckArt(): SlideArt[] {
  return SLIDES.flatMap((slide) => {
    const items =
      slide.layout === 'steps'
        ? slide.steps
        : slide.layout === 'cards'
          ? slide.cards
          : [];
    return [slide.art, ...items.map((item) => item.art)].filter(
      (a): a is SlideArt => !!a,
    );
  });
}

/** The path of a rendered icon, matching tools/iso-icons/render-page-art.mjs. */
export function slideArtSrc(item: SlideArt, theme: 'day' | 'night'): string {
  return `slide-art/${item.id}.${SLIDE_COLORS[item.color].slice(1)}.${theme}.png`;
}
