import { renderApp } from '../../../testing/render';
import { PAGE_ART } from '../../iso-art/page-art';
import { REPO_URL } from '../claude-code/claude-code.steps';
import { PRODUCT_ROLES, TRAIL } from './inception.data';

describe('Inception page', () => {
  function open() {
    return renderApp('/how-its-built/inception');
  }

  it('shows the paper trail from epic to features, in order', async () => {
    const { element } = await open();
    const titles = Array.from(
      element.querySelectorAll('.inc-doc .inc-doc-title'),
    ).map((t) => t.textContent?.trim());
    expect(titles).toEqual([
      'Epic',
      'Refinement notes',
      'Brief',
      'Plan',
      'Features',
    ]);
  });

  it('stamps every document with who, input, output and approved by', async () => {
    const { element } = await open();
    const sheets = Array.from(element.querySelectorAll('.inc-sheet'));
    expect(sheets).toHaveLength(TRAIL.length);
    sheets.forEach((sheet, i) => {
      const text = sheet.querySelector('.inc-facts')?.textContent ?? '';
      const { who, input, output, approvedBy } = TRAIL[i].stamp;
      for (const fact of ['Who', who, 'Input', input, 'Output', output]) {
        expect(text).toContain(fact);
      }
      expect(text).toContain('Approved by');
      expect(text).toContain(approvedBy);
    });
  });

  it('links every document to its real file in the repo', async () => {
    const { element } = await open();
    const links = Array.from(
      element.querySelectorAll<HTMLAnchorElement>('.inc-file'),
    ).map((a) => a.href);
    expect(links).toEqual(TRAIL.map((doc) => REPO_URL + doc.file));
  });

  it('marks the plan and the features as handed off to the Dev workflow', async () => {
    const { element } = await open();
    const handedOff = Array.from(
      element.querySelectorAll('.inc-doc.is-handoff'),
    ).map((d) => d.getAttribute('data-doc'));
    expect(handedOff).toEqual(['plan', 'features']);
    const next = element.querySelector<HTMLAnchorElement>('.inc-next a');
    expect(next?.getAttribute('href')).toBe('/how-its-built/workflow');
  });

  it('says the engagement is illustrative', async () => {
    const { element } = await open();
    expect(element.querySelector('.inc-note')?.textContent).toContain(
      'An illustrative engagement.',
    );
  });

  it('tells the product manager from the product owner', async () => {
    const { element } = await open();
    const faces = Array.from(element.querySelectorAll('.inc-role')).map(
      (box) => [
        box.getAttribute('data-role'),
        box.querySelector('.inc-faces')?.textContent?.trim(),
      ],
    );
    expect(faces).toEqual([
      ['pm', 'Faces the customer'],
      ['po', 'Faces the team'],
    ]);
    expect(PRODUCT_ROLES).toHaveLength(2);
  });

  it('only names art that exists in the page art list', () => {
    for (const doc of TRAIL) {
      expect(PAGE_ART[doc.art]).toBeDefined();
    }
  });
});
