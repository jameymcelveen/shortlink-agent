/**
 * What the X-ray view knows how to find on a page. Each SKY UX entry names
 * a real component, the package it comes from and its page in the SKY UX
 * docs. Each custom entry names a piece we built ourselves, and why, so the
 * X-ray view is honest about what is not SKY UX.
 */
export interface XrayEntry {
  /** A stable id, also used to track rows. */
  readonly id: string;
  /** The name a person reads, such as "Alert". */
  readonly name: string;
  /** A CSS selector that matches the component's root element. */
  readonly selector: string;
  /** SKY UX components carry a package and a docs link; custom pieces don't. */
  readonly kind: 'sky' | 'custom';
  readonly packageName?: string;
  readonly docsUrl?: string;
  /** For custom pieces: why it is not a SKY UX component. */
  readonly why?: string;
  /** The outline color. Red is kept for custom pieces. */
  readonly color: string;
  /** False for wrappers as big as the page, which are counted, not drawn. */
  readonly outline?: boolean;
}

const DOCS = 'https://developer.blackbaud.com/skyux/components/';

/** The outline color for every custom, non SKY UX piece. */
export const CUSTOM_COLOR = '#e5484d';

export const SKY_ENTRIES: readonly XrayEntry[] = [
  {
    id: 'page',
    name: 'Page',
    selector: 'sky-page',
    packageName: '@skyux/pages',
    docsUrl: `${DOCS}page`,
    color: '#6e56cf',
    outline: false,
  },
  {
    id: 'alert',
    name: 'Alert',
    selector: 'sky-alert',
    packageName: '@skyux/indicators',
    docsUrl: `${DOCS}alert`,
    color: '#0091ff',
  },
  {
    id: 'box',
    name: 'Box',
    selector: 'sky-box',
    packageName: '@skyux/layout',
    docsUrl: `${DOCS}box`,
    color: '#12a594',
  },
  {
    id: 'button',
    name: 'Button',
    selector: '.sky-btn',
    packageName: '@skyux/theme',
    docsUrl: `${DOCS}button`,
    color: '#8e4ec6',
  },
  {
    id: 'checkbox',
    name: 'Checkbox',
    selector: 'sky-checkbox',
    packageName: '@skyux/forms',
    docsUrl: `${DOCS}checkbox`,
    color: '#3e63dd',
  },
  {
    id: 'description-list',
    name: 'Description list',
    selector: 'sky-description-list',
    packageName: '@skyux/layout',
    docsUrl: `${DOCS}description-list`,
    color: '#29a383',
  },
  {
    id: 'icon',
    name: 'Icon',
    selector: 'sky-icon',
    packageName: '@skyux/icon',
    docsUrl: `${DOCS}icon`,
    color: '#ad7f58',
  },
  {
    id: 'input-box',
    name: 'Input box',
    selector: 'sky-input-box',
    packageName: '@skyux/forms',
    docsUrl: `${DOCS}input-box`,
    color: '#0d74ce',
  },
  {
    id: 'key-info',
    name: 'Key info',
    selector: 'sky-key-info',
    packageName: '@skyux/indicators',
    docsUrl: `${DOCS}key-info`,
    color: '#d6409f',
  },
  {
    id: 'label',
    name: 'Label',
    selector: 'sky-label',
    packageName: '@skyux/indicators',
    docsUrl: `${DOCS}label`,
    color: '#f76b15',
  },
  {
    id: 'progress-indicator',
    name: 'Progress indicator',
    selector: 'sky-progress-indicator',
    packageName: '@skyux/progress-indicator',
    docsUrl: `${DOCS}progress-indicator`,
    color: '#5b5bd6',
  },
  {
    id: 'status-indicator',
    name: 'Status indicator',
    selector: 'sky-status-indicator',
    packageName: '@skyux/indicators',
    docsUrl: `${DOCS}status-indicator`,
    color: '#46a758',
  },
  {
    id: 'tabs',
    name: 'Tabs',
    selector: 'sky-tabset',
    packageName: '@skyux/tabs',
    docsUrl: `${DOCS}tabs`,
    color: '#ffc53d',
  },
  {
    id: 'vertical-tabs',
    name: 'Vertical tabs',
    selector: 'sky-vertical-tabset',
    packageName: '@skyux/tabs',
    docsUrl: `${DOCS}vertical-tabs`,
    color: '#7c66dc',
  },
  {
    id: 'wait',
    name: 'Wait',
    selector: 'sky-wait',
    packageName: '@skyux/indicators',
    docsUrl: `${DOCS}wait`,
    color: '#978365',
  },
].map((entry) => ({ ...entry, kind: 'sky' as const }));

export const CUSTOM_ENTRIES: readonly XrayEntry[] = [
  {
    id: 'header-nav',
    name: 'Header nav',
    selector: '.sla-nav',
    why: 'Site links with aria-current. SKY tabs are for views within a page.',
  },
  {
    id: 'color-mode',
    name: 'Color mode toggle',
    selector: 'sla-color-mode-toggle',
    why: 'Switches the SKY UX theme mode. SKY has no ready-made toggle for it.',
  },
  {
    id: 'home-hero',
    name: 'Home hero',
    selector: '.sla-hero',
    why: 'Marketing art and a one-field form, laid out like the approved sketch.',
  },
  {
    id: 'home-cards',
    name: 'Page card',
    selector: '.sla-card',
    why: 'Picture cards for each page. SKY action buttons have no art slot.',
  },
  {
    id: 'metro-map',
    name: 'Metro map',
    selector: 'sla-metro-map',
    why: 'An animated architecture diagram. No SKY UX component draws one.',
  },
  {
    id: 'paper-trail',
    name: 'Paper trail',
    selector: '.inc-trail',
    why: 'Documents as signed sheets on a timeline. SKY UX has no document card.',
  },
  {
    id: 'dev-workflow',
    name: 'Workflow animation',
    selector: '.wf',
    why: 'An animated walk through the dev loop. No SKY UX equivalent.',
  },
  {
    id: 'evals-table',
    name: 'Evals table',
    selector: '.sla-evals-table',
    why: 'The SKY data grid needs AG Grid, too heavy for one small table.',
  },
  {
    id: 'endpoint-list',
    name: 'Endpoint list',
    selector: '.sla-explorer-list',
    why: 'A list of API operations. SKY vertical tabs are a later option.',
  },
  {
    id: 'code-lines',
    name: 'Code highlighter',
    selector: 'sla-code-lines',
    why: 'Syntax highlighting. SKY UX does not color code.',
  },
  {
    id: 'iso-art',
    name: 'Page art',
    selector: 'sla-iso-art',
    why: 'Isometric illustrations from our own icon library.',
  },
].map((entry) => ({ ...entry, kind: 'custom' as const, color: CUSTOM_COLOR }));

export const XRAY_ENTRIES: readonly XrayEntry[] = [
  ...SKY_ENTRIES,
  ...CUSTOM_ENTRIES,
];

/** Marks parts of the page the X-ray view leaves out, such as itself. */
export const XRAY_IGNORE_ATTR = 'data-xray-ignore';

/**
 * Marks a part of the page that stays put while the page scrolls, such as
 * the sticky header. Outlines inside it are pinned to the window, not the
 * page, so they stay on what they outline.
 */
export const XRAY_PINNED_ATTR = 'data-xray-pinned';
