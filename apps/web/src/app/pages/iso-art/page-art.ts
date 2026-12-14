// The isometric art the showcase pages show beside their boxes. This file
// has no imports on purpose: tools/iso-icons/render-page-art.mjs loads it
// straight into Node and renders one PNG per entry and look, so the PNGs in
// apps/web/public/page-art always match this list.
//
// Colors follow the metro map lines: orange for the agent and security,
// teal for evals and the build loop, purple for the agent trace and people,
// and blue for requests and code.

const ORANGE = '#ff6a3d';
const TEAL = '#19c2a8';
const PURPLE = '#a27bff';
const BLUE = '#2f7bf6';

/** One piece of art: an icon id such as security-50, in a line color. */
export interface PageArt {
  readonly icon: string;
  readonly color: string;
}

export const PAGE_ART = {
  // Security demos, one per attack.
  ssrf: { icon: 'security-50', color: ORANGE },
  rateLimit: { icon: 'security-11', color: ORANGE },
  injection: { icon: 'security-26', color: ORANGE },
  humanGate: { icon: 'programming-26', color: ORANGE },
  geoBlock: { icon: 'security-46', color: ORANGE },
  // Evals.
  evalIdea: { icon: 'ml-ab-test', color: TEAL },
  evalAgent: { icon: 'ml-dashboard', color: TEAL },
  evalRun: { icon: 'ml-line-chart', color: TEAL },
  evalCases: { icon: 'programming-28', color: TEAL },
  // Agent trace.
  traceAsk: { icon: 'ml-robot-head-monitor', color: PURPLE },
  traceReplay: { icon: 'ml-flowchart', color: PURPLE },
  // API explorer.
  apiEndpoints: { icon: 'programming-15', color: BLUE },
  apiRequest: { icon: 'ml-document-code', color: BLUE },
  // Overview.
  overviewLinks: { icon: 'ml-chat-binary', color: BLUE },
  overviewAttention: { icon: 'ml-document-search', color: PURPLE },
  overviewAbout: { icon: 'programming-03', color: BLUE },
  actionShorten: { icon: 'ml-network-node', color: BLUE },
  actionAgent: { icon: 'ml-robot-head-monitor', color: PURPLE },
  actionSecurity: { icon: 'security-50', color: ORANGE },
  actionTour: { icon: 'ml-flowchart', color: BLUE },
  // Home: the source code banner.
  source: { icon: 'programming-46', color: BLUE },
  // How it's built: Claude Code, one per walkthrough step.
  claudeRules: { icon: 'ml-document-code', color: BLUE },
  claudeSpecKit: { icon: 'programming-03', color: TEAL },
  claudeSlice: { icon: 'programming-37', color: TEAL },
  claudeReviewer: { icon: 'security-26', color: PURPLE },
  claudeHooks: { icon: 'security-06', color: PURPLE },
  claudePermissions: { icon: 'security-11', color: ORANGE },
  claudeSave: { icon: 'programming-46', color: BLUE },
  claudeSkill: { icon: 'ml-robot-head-monitor', color: PURPLE },
  claudeMcp: { icon: 'ml-flowchart', color: PURPLE },
  claudeGates: { icon: 'programming-26', color: PURPLE },
  // How it's built: Inception, one per document in the paper trail.
  inceptionEpic: { icon: 'programming-03', color: BLUE },
  inceptionRefinement: { icon: 'ml-chat-binary', color: BLUE },
  inceptionBrief: { icon: 'ml-document-code', color: BLUE },
  inceptionPlan: { icon: 'programming-28', color: TEAL },
  inceptionFeatures: { icon: 'programming-20', color: TEAL },
  // How it's built: Practices and CI, one per practice.
  practiceCompiler: { icon: 'programming-42', color: BLUE },
  practiceFormat: { icon: 'programming-28', color: TEAL },
  practiceTests: { icon: 'programming-24', color: TEAL },
  practiceCi: { icon: 'programming-38', color: TEAL },
  practiceEvals: { icon: 'programming-05', color: TEAL },
  practiceRelease: { icon: 'tech-29', color: PURPLE },
  practiceSecurity: { icon: 'security-36', color: ORANGE },
  practiceAdrs: { icon: 'ml-document-search', color: PURPLE },
} as const satisfies Record<string, PageArt>;

export type PageArtName = keyof typeof PAGE_ART;
