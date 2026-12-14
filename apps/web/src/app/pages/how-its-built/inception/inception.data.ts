import { PageArtName } from '../../iso-art/page-art';

// What the Inception page shows: the paper trail from the client's epic to
// the features the team builds. Each document is a real file in the repo.
// The epic and the refinement notes are an illustrative engagement, written
// after the build (see docs/inception/README.md). Keep the excerpts here in
// step with those files.

/** Who signs off on a document, and how it travels. */
export interface TrailStamp {
  readonly who: string;
  readonly input: string;
  readonly output: string;
  readonly approvedBy: string;
}

/** One document in the trail. */
export interface TrailDoc {
  readonly id: string;
  readonly title: string;
  /** One line on what the document is for. */
  readonly what: string;
  readonly art: PageArtName;
  /** The file in the repo, from the repo root. */
  readonly file: string;
  /** A short quote from the file. */
  readonly quote: readonly string[];
  readonly stamp: TrailStamp;
  /** True once the trail has handed off to the Dev workflow. */
  readonly handoff?: boolean;
}

/** The two product roles, and which way each one faces. */
export interface ProductRole {
  readonly id: string;
  readonly short: string;
  readonly title: string;
  readonly faces: string;
  readonly points: readonly string[];
}

export const PRODUCT_ROLES: readonly ProductRole[] = [
  {
    id: 'pm',
    short: 'PM',
    title: 'Product manager',
    faces: 'Faces the customer',
    points: [
      'Brings the problem in from the client and the stakeholders',
      'Owns the why and the what: the outcome, the epic, the non-goals',
      'Asks: is this the right thing to build?',
    ],
  },
  {
    id: 'po',
    short: 'PO',
    title: 'Product owner',
    faces: 'Faces the team',
    points: [
      'Takes the epic to the developers, design and QA',
      'Owns refinement, acceptance criteria and the order of the backlog',
      'Asks: is this ready to build, and what comes first?',
    ],
  },
];

export const TRAIL: readonly TrailDoc[] = [
  {
    id: 'epic',
    title: 'Epic',
    what: "The client's problem as one story, with outcomes, scope and non-goals.",
    art: 'inceptionEpic',
    file: 'docs/inception/epic.md',
    quote: [
      'As a nonprofit communications lead, I want short, branded links that an AI agent checks before they go live, with a person approving anything risky, so that donors trust every link we send and I can see what they click, without hiring a security team.',
    ],
    stamp: {
      who: 'Product manager, with the client',
      input: "The client's problem, in their words",
      output: 'One epic, outcomes, scope and non-goals',
      approvedBy: 'Stakeholders: the sponsor and the digital director',
    },
  },
  {
    id: 'refinement',
    title: 'Refinement notes',
    what: "The team's questions, the answers, acceptance criteria and a slice order.",
    art: 'inceptionRefinement',
    file: 'docs/inception/refinement-notes.md',
    quote: [
      'Q: What does "risky" mean to the agent?',
      'A: Three verdicts: allow, review, block. Only allow goes live on its own.',
    ],
    stamp: {
      who: 'Product owner, with the team',
      input: 'The approved epic',
      output: 'Decisions, acceptance criteria, slice order',
      approvedBy: 'Product owner and product manager',
    },
  },
  {
    id: 'brief',
    title: 'Brief',
    what: 'Goals, non-goals, the stack, the slices and a definition of done.',
    art: 'inceptionBrief',
    file: 'SPEC.md',
    quote: [
      'One small, safe LLM agent: tool use, structured output, a human approval gate, prompt evals.',
    ],
    stamp: {
      who: 'Product owner and tech lead',
      input: 'The refinement notes',
      output: 'The brief every session starts from',
      approvedBy: 'Product manager, then the team at kickoff',
    },
  },
  {
    id: 'plan',
    title: 'Plan',
    what: 'Spec Kit turns the brief into a spec, a technical plan and tasks.',
    art: 'inceptionPlan',
    file: 'specs/001-core-service/plan.md',
    quote: [
      'One ASP.NET Core minimal API project. Links live in SQL Server through EF Core. Click events live in Cosmos DB.',
    ],
    stamp: {
      who: 'Tech lead, with Spec Kit',
      input: 'The brief',
      output: 'Spec, plan and task list',
      approvedBy: 'Tech lead review',
    },
    handoff: true,
  },
  {
    id: 'features',
    title: 'Features',
    what: 'Acceptance criteria as Gherkin scenarios that fail until the code exists.',
    art: 'inceptionFeatures',
    file: 'features/links.feature',
    quote: [
      'Scenario: Create a short link',
      '  When I create a link for "https://example.com/some/long/path"',
      '  Then I get a short code of 7 characters',
    ],
    stamp: {
      who: 'The team',
      input: 'The plan and the acceptance criteria',
      output: 'Scenarios the build must pass',
      approvedBy: 'Product owner, as the acceptance test',
    },
    handoff: true,
  },
];

/** Where the trail and its roles are written down. */
export const INCEPTION_README = 'docs/inception/README.md';
