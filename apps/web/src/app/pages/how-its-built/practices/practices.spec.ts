import { renderApp } from '../../../testing/render';
import { PAGE_ART } from '../../iso-art/page-art';
import { REPO_URL } from '../claude-code/claude-code.steps';
import { PIPELINES, PRACTICES } from './practices.data';

describe('Practices and CI page', () => {
  async function open() {
    const rendered = await renderApp('/how-its-built/practices');
    return rendered;
  }

  it('shows the pull request gates, then the release gates, in order', async () => {
    const { element } = await open();
    const lanes = Array.from(element.querySelectorAll('.pr-lane'));
    expect(lanes.map((l) => l.getAttribute('data-lane'))).toEqual([
      'ci',
      'release',
    ]);
    const labels = (lane: Element) =>
      Array.from(lane.querySelectorAll('.pr-stage-label')).map((s) =>
        s.childNodes[0].textContent?.trim(),
      );
    expect(labels(lanes[0])).toEqual([
      'Format',
      'Start services',
      'Build, lint, test',
      'Health',
      'Review and merge',
    ]);
    expect(labels(lanes[1])).toEqual([
      'Tag',
      'Verify',
      'Approve',
      'Deploy',
      'Ready',
    ]);
  });

  it('marks the stages where a person decides', async () => {
    const { element } = await open();
    const people = Array.from(
      element.querySelectorAll('.pr-stage.is-person .pr-stage-label'),
    ).map((s) => s.childNodes[0].textContent?.trim());
    expect(people).toEqual(['Review and merge', 'Approve']);
  });

  it('gives every practice a box with art and a link to the file that enforces it', async () => {
    const { element } = await open();
    const boxes = Array.from(element.querySelectorAll('.pr-box'));
    expect(boxes.length).toBe(PRACTICES.length);
    for (const box of boxes) {
      const link = box.querySelector<HTMLAnchorElement>('.pr-files a');
      expect(link?.href.startsWith(REPO_URL)).toBe(true);
      expect(box.querySelector('sla-iso-art img')).toBeTruthy();
    }
  });

  it('only names art that exists in the page art list', () => {
    for (const practice of PRACTICES) {
      expect(PAGE_ART[practice.art]).toBeDefined();
    }
    expect(PIPELINES.every((lane) => lane.stages.length > 0)).toBe(true);
  });
});
