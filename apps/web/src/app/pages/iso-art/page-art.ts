// The isometric art the showcase pages show beside their boxes. This file
// has no imports on purpose: tools/iso-icons/render-page-art.mjs loads it
// straight into Node and renders one PNG per entry and look, so the PNGs in
// apps/web/public/page-art always match this list.
//
// Colors follow the metro map lines: orange for the agent and security,
// teal for evals, purple for the agent trace and blue for requests.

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
  humanGate: { icon: 'security-20', color: ORANGE },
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
} as const satisfies Record<string, PageArt>;

export type PageArtName = keyof typeof PAGE_ART;
