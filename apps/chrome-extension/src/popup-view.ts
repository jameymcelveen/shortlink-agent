import type { PopupState } from './popup-state.js';
import type { ReviewSummary } from './shorten.js';

export interface PopupActions {
  approve(): void;
  reject(): void;
  copy(): void;
}

/**
 * Draws one state into the popup. Text from the API (the agent's reason, its flags) is set with textContent,
 * never as HTML, so a page that talks the agent into echoing markup cannot run anything here.
 */
export function render(
  root: HTMLElement,
  state: PopupState,
  actions: PopupActions,
): void {
  root.replaceChildren(...content(root.ownerDocument, state, actions));
  root.setAttribute('aria-busy', String(state.kind === 'working'));
}

function content(
  doc: Document,
  state: PopupState,
  actions: PopupActions,
): Node[] {
  switch (state.kind) {
    case 'working':
      return [status(doc, 'working', state.message)];
    case 'unsupported':
      return [
        status(
          doc,
          'info',
          'Only web pages (http or https) can be shortened. Open a page and try again.',
        ),
      ];
    case 'error':
      return [status(doc, 'error', state.message)];
    case 'live':
      return [
        status(
          doc,
          'success',
          state.copied ? 'Copied to your clipboard.' : 'Your link is live.',
        ),
        shortLink(doc, state.shortUrl),
        ...review(doc, state.review),
        button(
          doc,
          state.copied ? 'Copy again' : 'Copy link',
          'primary',
          actions.copy,
        ),
      ];
    case 'pending':
      return [
        status(
          doc,
          'warning',
          'The agent wants a person to look at this page. Nothing is copied until you approve.',
        ),
        ...review(doc, state.link.review),
        paragraph(
          doc,
          'Approve only if you trust this page. Until then the short link shows a waiting page.',
          'hint',
        ),
        actionBar(doc, [
          button(doc, 'Approve and copy', 'primary', actions.approve),
          button(doc, 'Reject', 'default', actions.reject),
        ]),
      ];
    case 'rejected':
      return [
        status(
          doc,
          'info',
          'Rejected. The short link will never open this page, and nothing was copied.',
        ),
      ];
  }
}

function status(doc: Document, tone: string, text: string): HTMLElement {
  const element = doc.createElement('p');
  element.className = `status status-${tone}`;
  element.setAttribute('role', tone === 'error' ? 'alert' : 'status');
  element.dataset['tone'] = tone;
  element.textContent = text;
  return element;
}

function shortLink(doc: Document, url: string): HTMLElement {
  const element = doc.createElement('a');
  element.className = 'short-link';
  element.href = url;
  element.target = '_blank';
  element.rel = 'noopener noreferrer';
  element.textContent = url;
  return element;
}

function review(doc: Document, summary: ReviewSummary | null): Node[] {
  if (!summary) {
    return [];
  }
  const section = doc.createElement('section');
  section.className = 'review';
  section.setAttribute('aria-label', 'Agent review');

  const verdict = doc.createElement('p');
  verdict.className = 'verdict';
  verdict.textContent = `Agent verdict: ${summary.verdict}`;
  section.append(verdict, paragraph(doc, summary.reason, 'reason'));

  if (summary.flags.length > 0) {
    const flags = doc.createElement('ul');
    flags.className = 'flags';
    for (const flag of summary.flags) {
      const item = doc.createElement('li');
      item.textContent = flag;
      flags.append(item);
    }
    section.append(flags);
  }
  return [section];
}

function paragraph(
  doc: Document,
  text: string,
  className: string,
): HTMLElement {
  const element = doc.createElement('p');
  element.className = className;
  element.textContent = text;
  return element;
}

function actionBar(doc: Document, buttons: HTMLElement[]): HTMLElement {
  const bar = doc.createElement('div');
  bar.className = 'actions';
  bar.append(...buttons);
  return bar;
}

function button(
  doc: Document,
  label: string,
  style: 'primary' | 'default',
  onClick: () => void,
): HTMLElement {
  const element = doc.createElement('button');
  element.type = 'button';
  element.className = `sky-btn sky-btn-${style}`;
  element.textContent = label;
  element.addEventListener('click', onClick);
  return element;
}
