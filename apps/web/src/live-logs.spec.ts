import { loadLiveLogs, QIKLOG_SCRIPT } from './live-logs';

const API = 'http://localhost:8080';
const LINK = 'https://qiklog.com/l/examplelink';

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

    const loaded = await loadLiveLogs(API, doc, answer({ link: LINK }));
    observer.disconnect();

    expect(loaded).toBe(true);
    const [script] = qikLogScripts(doc);
    expect(script.dataset['qiklog']).toBe(LINK);
    expect(script.dataset['origins']).toBe(API);
  });

  it('does nothing when there is no local file', async () => {
    const loaded = await loadLiveLogs(API, doc, answer(undefined, false));

    expect(loaded).toBe(false);
    expect(qikLogScripts(doc)).toHaveLength(0);
  });

  it('does nothing when the dev server answers with the app page', async () => {
    const notJson = (() =>
      Promise.resolve({
        ok: true,
        json: () => Promise.reject(new SyntaxError('Unexpected token <')),
      } as Response)) as typeof fetch;

    expect(await loadLiveLogs(API, doc, notJson)).toBe(false);
    expect(qikLogScripts(doc)).toHaveLength(0);
  });

  it('refuses a link that is not a QikLog log link', async () => {
    const loaded = await loadLiveLogs(
      API,
      doc,
      answer({ link: 'https://example.com/l/abc' }),
    );

    expect(loaded).toBe(false);
    expect(qikLogScripts(doc)).toHaveLength(0);
  });

  it('starts the app without QikLog when the link file never answers', async () => {
    const never = (() => new Promise<Response>(() => undefined)) as typeof fetch;

    expect(await loadLiveLogs(API, doc, never, 10)).toBe(false);
  });

  it('gives up on a script that never loads', async () => {
    expect(await loadLiveLogs(API, doc, answer({ link: LINK }), 10)).toBe(false);
    expect(qikLogScripts(doc)).toHaveLength(1);
  });
});
