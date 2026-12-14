import {
  apiLinkSource,
  loadLiveLogs,
  loadLiveLogsFromApi,
  QIKLOG_SCRIPT,
} from './live-logs';

const API = 'http://localhost:8080';
const LINK = 'https://qiklog.com/l/examplelink';
const SOURCE = apiLinkSource(API);

function answer(body: unknown, ok = true): typeof fetch {
  return (() =>
    Promise.resolve({
      ok,
      json: () => Promise.resolve(body),
    } as Response)) as typeof fetch;
}

function qikLogScripts(doc: Document): HTMLScriptElement[] {
  return Array.from(doc.querySelectorAll<HTMLScriptElement>('script')).filter(
    (script) => script.src === QIKLOG_SCRIPT,
  );
}

/** jsdom does not fetch scripts, so finish each load as soon as it is added. */
function finishLoads(doc: Document): MutationObserver {
  const observer = new MutationObserver((changes) =>
    changes
      .flatMap((change) => Array.from(change.addedNodes))
      .forEach((node) => (node as HTMLScriptElement).onload?.(new Event('load'))),
  );
  observer.observe(doc.head, { childList: true });
  return observer;
}

describe('loadLiveLogs', () => {
  let doc: Document;

  beforeEach(() => {
    doc = document.implementation.createHTMLDocument('test');
  });

  it('adds the QikLog script with the link and the API origin', async () => {
    const observer = finishLoads(doc);

    const loaded = await loadLiveLogs(API, SOURCE, doc, answer({ link: LINK }));
    observer.disconnect();

    expect(loaded).toBe(true);
    const [script] = qikLogScripts(doc);
    expect(script.dataset['qiklog']).toBe(LINK);
    expect(script.dataset['origins']).toBe(API);
  });

  it('does nothing when there is no local file', async () => {
    const loaded = await loadLiveLogs(API, SOURCE, doc, answer(undefined, false));

    expect(loaded).toBe(false);
    expect(qikLogScripts(doc)).toHaveLength(0);
  });

  it('does nothing when the dev server answers with the app page', async () => {
    const notJson = (() =>
      Promise.resolve({
        ok: true,
        json: () => Promise.reject(new SyntaxError('Unexpected token <')),
      } as Response)) as typeof fetch;

    expect(await loadLiveLogs(API, SOURCE, doc, notJson)).toBe(false);
    expect(qikLogScripts(doc)).toHaveLength(0);
  });

  it('refuses a link that is not a QikLog log link', async () => {
    const loaded = await loadLiveLogs(API, SOURCE, doc,
      answer({ link: 'https://example.com/l/abc' }),
    );

    expect(loaded).toBe(false);
    expect(qikLogScripts(doc)).toHaveLength(0);
  });

  it('starts the app without QikLog when the link file never answers', async () => {
    const never = (() => new Promise<Response>(() => undefined)) as typeof fetch;

    expect(await loadLiveLogs(API, SOURCE, doc, never, 10)).toBe(false);
  });

  it('gives up on a script that never loads', async () => {
    expect(await loadLiveLogs(API, SOURCE, doc, answer({ link: LINK }), 10)).toBe(false);
    expect(qikLogScripts(doc)).toHaveLength(1);
  });

  it('asks the given source for the link', async () => {
    const asked: string[] = [];
    const recording = ((input: RequestInfo | URL) => {
      asked.push(String(input));
      return Promise.resolve({ ok: false } as Response);
    }) as typeof fetch;

    await loadLiveLogs(API, SOURCE, doc, recording);

    expect(asked).toEqual([SOURCE]);
  });

  it('reads the deployed link from the API', () => {
    expect(apiLinkSource('https://lnk.jamey.co')).toBe('https://lnk.jamey.co/live-logs');
  });

  it('on the deployed site, loads QikLog when the API returns a link', async () => {
    const asked: string[] = [];
    const api = ((input: RequestInfo | URL) => {
      asked.push(String(input));
      return answer({ link: LINK })(input);
    }) as typeof fetch;
    const observer = finishLoads(doc);

    const loaded = await loadLiveLogsFromApi('https://lnk.example', doc, api);
    observer.disconnect();

    expect(loaded).toBe(true);
    expect(asked).toEqual(['https://lnk.example/live-logs']);
    const [script] = qikLogScripts(doc);
    expect(script.dataset['qiklog']).toBe(LINK);
    expect(script.dataset['origins']).toBe('https://lnk.example');
  });

  it('on the deployed site, starts without QikLog when the API answers 404', async () => {
    const off = (() =>
      Promise.resolve({ ok: false, status: 404 } as Response)) as typeof fetch;

    expect(await loadLiveLogsFromApi('https://lnk.example', doc, off)).toBe(false);
    expect(qikLogScripts(doc)).toHaveLength(0);
  });

  it('waits once for the link and the script together', async () => {
    const slowLink = (() =>
      new Promise<Response>((resolve) =>
        setTimeout(
          () =>
            resolve({
              ok: true,
              json: () => Promise.resolve({ link: LINK }),
            } as Response),
          15,
        ),
      )) as typeof fetch;
    const started = Date.now();

    expect(await loadLiveLogs(API, SOURCE, doc, slowLink, 25)).toBe(false);
    expect(Date.now() - started).toBeLessThan(40);
  });
});
