/**
 * QikLog live logs for local debugging. The development build calls this
 * before the app starts. When apps/web/qiklog.local.json (git-ignored,
 * served only by the development build) holds
 * { "link": "https://qiklog.com/l/..." }, it loads the QikLog browser script,
 * which gives each API call an x-correlation-id header and logs its method,
 * path, status and time to that link. With no file it does nothing.
 */
export const QIKLOG_SCRIPT = 'https://qiklog.com/browser/0.1/qiklog.js';

/** The longest the app waits for the link file or the script before it starts anyway. */
export const LIVE_LOGS_WAIT_MS = 2000;

const LINK = /^https:\/\/qiklog\.com\/l\/[A-Za-z0-9]+$/;

export async function loadLiveLogs(
  apiBaseUrl: string,
  doc: Document = document,
  fetchFn: typeof fetch = fetch,
  waitMs = LIVE_LOGS_WAIT_MS,
): Promise<boolean> {
  const link = await withinTime(readLink(fetchFn), waitMs, undefined);
  if (!link) {
    return false;
  }

  const loaded = new Promise<boolean>((resolve) => {
    const script = doc.createElement('script');
    script.src = QIKLOG_SCRIPT;
    script.dataset['qiklog'] = link;
    // The API is on another port, so it must be named or its calls are left alone.
    script.dataset['origins'] = apiBaseUrl;
    script.onload = () => resolve(true);
    // If QikLog cannot be reached, the app starts anyway.
    script.onerror = () => resolve(false);
    doc.head.append(script);
  });
  return withinTime(loaded, waitMs, false);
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

async function readLink(fetchFn: typeof fetch): Promise<string | undefined> {
  try {
    const response = await fetchFn('/qiklog.local.json', {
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
    // No file, or the dev server answered with the app's own page.
    return undefined;
  }
}
