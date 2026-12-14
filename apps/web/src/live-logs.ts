/**
 * QikLog live logs. start-live-logs.ts calls this before the app starts. It
 * reads { "link": "https://qiklog.com/l/..." } from linkSource: the API's
 * GET /live-logs on the deployed site, or the git-ignored
 * apps/web/qiklog.local.json in development. With a link, it loads the QikLog
 * browser script, which gives each API call an x-correlation-id header and
 * logs its method, path, status and time to that link. With no link (a 404,
 * no file, or no answer in time) it does nothing.
 */
export const QIKLOG_SCRIPT = 'https://qiklog.com/browser/0.1/qiklog.js';

/** The longest the app waits for the link and the script, together, before it starts anyway. */
export const LIVE_LOGS_WAIT_MS = 2000;

/** Where the deployed site asks for its link: the API's GET /live-logs. */
export function apiLinkSource(apiBaseUrl: string): string {
  return `${apiBaseUrl}/live-logs`;
}

let foundLink: string | undefined;

/** The link found at startup, for the live log panel. Undefined while live logs are off. */
export function liveLogLink(): string | undefined {
  return foundLink;
}

const LINK = /^https:\/\/qiklog\.com\/l\/[A-Za-z0-9]+$/;

export function loadLiveLogs(
  apiBaseUrl: string,
  linkSource: string,
  doc: Document = document,
  fetchFn: typeof fetch = fetch,
  waitMs = LIVE_LOGS_WAIT_MS,
): Promise<boolean> {
  // One deadline for the link and the script together.
  return withinTime(load(apiBaseUrl, linkSource, doc, fetchFn), waitMs, false);
}

/** The deployed site: ask the API's GET /live-logs, which answers 404 while live logs are off. */
export function loadLiveLogsFromApi(
  apiBaseUrl: string,
  doc: Document = document,
  fetchFn: typeof fetch = fetch,
  waitMs = LIVE_LOGS_WAIT_MS,
): Promise<boolean> {
  return loadLiveLogs(apiBaseUrl, apiLinkSource(apiBaseUrl), doc, fetchFn, waitMs);
}

async function load(
  apiBaseUrl: string,
  linkSource: string,
  doc: Document,
  fetchFn: typeof fetch,
): Promise<boolean> {
  const link = await readLink(linkSource, fetchFn);
  foundLink = link;
  if (!link) {
    return false;
  }

  return new Promise<boolean>((resolve) => {
    const script = doc.createElement('script');
    script.src = QIKLOG_SCRIPT;
    script.dataset['qiklog'] = link;
    // The API is on another origin, so it must be named or its calls are left alone.
    script.dataset['origins'] = apiBaseUrl;
    script.onload = () => resolve(true);
    // If QikLog cannot be reached, the app starts anyway.
    script.onerror = () => resolve(false);
    doc.head.append(script);
  });
}

function withinTime<T>(work: Promise<T>, waitMs: number, fallback: T): Promise<T> {
  return new Promise<T>((resolve) => {
    const timer = setTimeout(() => resolve(fallback), waitMs);
    work.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      () => {
        clearTimeout(timer);
        resolve(fallback);
      },
    );
  });
}

async function readLink(
  linkSource: string,
  fetchFn: typeof fetch,
): Promise<string | undefined> {
  try {
    const response = await fetchFn(linkSource, {
      headers: { accept: 'application/json' },
    });
    if (!response.ok) {
      return undefined;
    }
    const body: unknown = await response.json();
    const link =
      typeof body === 'object' && body !== null && 'link' in body
        ? body.link
        : undefined;
    return typeof link === 'string' && LINK.test(link) ? link : undefined;
  } catch {
    // No answer, or the dev server answered with the app's own page.
    return undefined;
  }
}
