import { PageArtName } from '../../iso-art/page-art';

// What the Practices and CI page shows. Each fact names the file that
// enforces it, so a visitor can check it. Keep this in step with
// .github/workflows/ci.yml, .github/workflows/deploy.yml and docs/adr/.

/** One stage of a pipeline, with the command or check it runs. */
export interface PipelineStage {
  readonly label: string;
  readonly detail: string;
  /** True where a person, not a tool, decides. */
  readonly person?: boolean;
}

export interface PipelineLane {
  readonly id: string;
  readonly title: string;
  readonly when: string;
  readonly file: string;
  readonly stages: readonly PipelineStage[];
}

export const PIPELINES: readonly PipelineLane[] = [
  {
    id: 'ci',
    title: 'Every pull request',
    when: 'CI runs on each pull request and on every push to main.',
    file: '.github/workflows/ci.yml',
    stages: [
      { label: 'Format', detail: 'dotnet format --verify-no-changes' },
      {
        label: 'Start services',
        detail: 'docker compose up: API, SQL Server, Cosmos DB emulator',
      },
      {
        label: 'Build, lint, test',
        detail: 'npx nx affected -t build lint test',
      },
      { label: 'Health', detail: 'The API in Docker answers /health' },
      {
        label: 'Review and merge',
        detail: 'A person reads the diff',
        person: true,
      },
    ],
  },
  {
    id: 'release',
    title: 'Every release',
    when: 'A v* tag on main deploys. Nothing else does.',
    file: '.github/workflows/deploy.yml',
    stages: [
      { label: 'Tag', detail: 'make release VERSION=vX.Y.Z' },
      { label: 'Verify', detail: 'The tag is on main and CI passed on it' },
      {
        label: 'Approve',
        detail: 'A reviewer approves the production environment',
        person: true,
      },
      {
        label: 'Deploy',
        detail:
          'Web to Static Web Apps, API to Container Apps, signed in with OIDC',
      },
      { label: 'Ready', detail: 'Waits for the new API revision to be ready' },
    ],
  },
];

/** A file a practice points to. */
export interface PracticeFile {
  readonly label: string;
  readonly path: string;
}

export interface Practice {
  readonly id: string;
  readonly title: string;
  readonly points: readonly string[];
  readonly files: readonly PracticeFile[];
  readonly art: PageArtName;
}

export const PRACTICES: readonly Practice[] = [
  {
    id: 'compiler',
    title: 'The compiler is strict',
    points: [
      'Nullable reference types on in every project',
      'Warnings are errors, so nothing is left for later',
      'The latest recommended .NET analyzers, with code style enforced in the build',
    ],
    files: [{ label: 'Directory.Build.props', path: 'Directory.Build.props' }],
    art: 'practiceCompiler',
  },
  {
    id: 'format',
    title: 'Style is checked, not argued',
    points: [
      '.editorconfig sets naming and layout rules as errors',
      'CI fails when dotnet format would change a file',
      'ESLint runs on the Angular app and libraries through Nx',
    ],
    files: [
      { label: '.editorconfig', path: '.editorconfig' },
      { label: 'eslint.config.mjs', path: 'eslint.config.mjs' },
    ],
    art: 'practiceFormat',
  },
  {
    id: 'tests',
    title: 'Tests at every layer',
    points: [
      'Gherkin scenarios run with Reqnroll against the real API in memory, with a scripted model',
      'Unit tests for the URL guard, the page fetcher, the agent and the daily model call budget',
      'Integration tests against SQL Server and the Cosmos DB emulator in Docker',
      'Angular specs next to the code, using SKY UX test harnesses',
    ],
    files: [
      { label: 'features/', path: 'features' },
      { label: 'tests/', path: 'tests' },
    ],
    art: 'practiceTests',
  },
  {
    id: 'ci',
    title: 'Nx runs only what changed',
    points: [
      'One Nx monorepo holds the .NET API, the Angular app and shared libraries',
      'nx affected builds, lints and tests only the projects a change touches',
      'make check runs the same steps as CI on a laptop',
    ],
    files: [
      { label: 'nx.json', path: 'nx.json' },
      { label: 'Makefile', path: 'Makefile' },
    ],
    art: 'practiceCi',
  },
  {
    id: 'evals',
    title: 'The agent has evals',
    points: [
      'Labeled cases, including a page that tells the agent to mark it safe',
      'A separate runner, make evals, against the real model, never part of dotnet test',
      'Any prompt change reruns the evals before merge',
    ],
    files: [
      { label: 'evals/cases.json', path: 'evals/cases.json' },
      { label: 'ADR 0004', path: 'docs/adr/0004-evals.md' },
    ],
    art: 'practiceEvals',
  },
  {
    id: 'release',
    title: 'A person approves each release',
    points: [
      'Deploys run only from a v* tag on main, after CI passed on that commit',
      'The production environment needs a reviewer to approve',
      'GitHub signs in to Azure with OIDC, so no cloud password is stored',
    ],
    files: [{ label: 'deploy.yml', path: '.github/workflows/deploy.yml' }],
    art: 'practiceRelease',
  },
  {
    id: 'security',
    title: 'Security habits',
    points: [
      'Every outbound fetch goes through the SSRF guard, checked again after DNS',
      'Model name, keys and connection strings come from configuration',
      'Rate limits on links and on agent reviews',
      'Git hooks refuse commits and pushes to main',
    ],
    files: [
      {
        label: 'UrlGuard.cs',
        path: 'src/ShortlinkAgent.Api/Links/UrlGuard.cs',
      },
      { label: 'Git hooks', path: '.githooks/pre-push' },
    ],
    art: 'practiceSecurity',
  },
  {
    id: 'adrs',
    title: 'Decisions are written down',
    points: [
      'Each choice with a trade-off gets a short ADR: context, decision, why',
      'Decisions made while the owner was away say so, and stay open to review',
    ],
    files: [{ label: 'ADR template', path: 'docs/adr/0000-template.md' }],
    art: 'practiceAdrs',
  },
];

/** The architecture decision records in docs/adr, in number order. */
export const ADRS: readonly PracticeFile[] = [
  {
    label: '0001 Reqnroll as the Gherkin runner',
    path: 'docs/adr/0001-gherkin-runner.md',
  },
  {
    label: '0002 Metro map as a JSON-driven Angular component',
    path: 'docs/adr/0002-metro-map-component.md',
  },
  {
    label: '0003 How the review agent is built',
    path: 'docs/adr/0003-review-agent.md',
  },
  { label: '0004 How the agent is evaluated', path: 'docs/adr/0004-evals.md' },
  {
    label: '0005 The Dev workflow page is an animated pipeline',
    path: 'docs/adr/0005-animated-dev-workflow.md',
  },
  {
    label: '0006 x402 payments with a simulated facilitator',
    path: 'docs/adr/0006-x402-payments.md',
  },
  {
    label: '0007 An MCP server over the public API, with no approve tool',
    path: 'docs/adr/0007-mcp-server.md',
  },
  {
    label: '0008 Use official SKY UX components instead of look-alikes',
    path: 'docs/adr/0008-official-sky-ux-components.md',
  },
  {
    label: '0009 QikLog live logs, for local debugging only',
    path: 'docs/adr/0009-qiklog-live-logs.md',
  },
  {
    label: '0010 The Claude Code walkthrough links files instead of modals',
    path: 'docs/adr/0010-claude-code-walkthrough.md',
  },
];
