import { renderApp, settle } from '../../../testing/render';
import { DEV_WORKFLOW } from './dev-workflow';
import {
  BEATS,
  FINISHED,
  stopStates,
  toolState,
  toWorkflow,
  WorkflowData,
} from './workflow-timeline';

const stations = DEV_WORKFLOW.stations;

describe('Dev workflow timeline', () => {
  it('runs brief, spec, scenarios, tests, build, review and ship in order', () => {
    expect(stations.map((s) => s.label)).toEqual([
      'Brief',
      'Spec Kit',
      'Gherkin',
      'Failing tests',
      'Build',
      'Review',
      'Ship',
    ]);
  });

  it('shows the tests red before anything is built', () => {
    const beat = BEATS.findIndex((b) => b.station === 'tests');
    expect(stopStates(stations, beat)).toEqual([
      'done',
      'done',
      'done',
      'failed',
      'queued',
      'queued',
      'queued',
    ]);
  });

  it('sends a review that asks for changes back to Build', () => {
    const failed = BEATS.findIndex(
      (b) => b.station === 'review' && b.kind === 'failed',
    );
    expect(BEATS[failed + 1]).toEqual({ station: 'build', kind: 'repair' });
    expect(stopStates(stations, failed + 1)[5]).toBe('queued');
  });

  it('ends with every stop and tool done', () => {
    const states = stopStates(stations, FINISHED);
    expect(states.every((s) => s === 'done')).toBe(true);
    for (const tool of DEV_WORKFLOW.tools) {
      expect(toolState(tool, stations, states)).toBe('done');
    }
  });

  it('lights a tool while any of its stops is working', () => {
    const tool = DEV_WORKFLOW.tools.find((t) => t.name === 'Reqnroll, xUnit, Vitest');
    const build = BEATS.findIndex((b) => b.station === 'build');
    expect(tool && toolState(tool, stations, stopStates(stations, build))).toBe(
      'live',
    );
  });

  it('refuses a tool that names a stop that does not exist', () => {
    const broken: WorkflowData = {
      ...DEV_WORKFLOW,
      tools: [{ name: 'Ghost', does: '', where: '', stations: ['nowhere'] }],
    };
    expect(() => toWorkflow(broken)).toThrow(/nowhere/);
  });
});

describe('Dev workflow page', () => {
  async function open() {
    const rendered = await renderApp('/how-its-built/workflow');
    const el = rendered.fixture.nativeElement as HTMLElement;
    const button = (name: string): HTMLButtonElement => {
      const found = Array.from(el.querySelectorAll('button')).find(
        (b) => b.textContent?.trim() === name,
      );
      if (!found) {
        throw new Error(`No ${name} button`);
      }
      return found;
    };
    await settle(rendered.fixture);
    return { ...rendered, el, button };
  }

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('does not play on its own when motion may be unwelcome', async () => {
    const { button } = await open();
    expect(button('Play')).toBeTruthy();
  });

  it('autoplays a review that asks for changes back to Build over the arc', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    const { el, button, fixture } = await open();
    button('Pause').click();
    fixture.detectChanges();
    vi.useFakeTimers();
    const failedReview = BEATS.findIndex(
      (b) => b.station === 'review' && b.kind === 'failed',
    );
    for (let i = 0; i < failedReview; i++) {
      button('Next').click();
    }
    fixture.detectChanges();
    button('Play').click();
    vi.advanceTimersByTime(3000);
    fixture.detectChanges();
    expect(el.querySelector('.wf-token')?.classList).toContain('on-arc');
    vi.advanceTimersByTime(1500);
    fixture.detectChanges();
    const token = (el.querySelector('.wf-token') as SVGGElement).style.transform;
    const build = el.querySelectorAll('.wf-pad')[4];
    expect(token).toBe(
      `translate(${build.getAttribute('cx')}px, ${build.getAttribute('cy')}px)`,
    );
    expect(el.querySelector('.wf-token')?.classList).not.toContain('on-arc');
    expect(el.querySelector('.wf-caption')?.textContent).toContain('Fix what the review found');
    button('Pause').click();
  });

  it('draws one stop per station with its icon', async () => {
    const { el } = await open();
    const stops = el.querySelectorAll('.wf-stop');
    expect(stops.length).toBe(7);
    const first = el.querySelector('.wf-icon')?.getAttribute('href');
    expect(first).toMatch(/^metro-icons\/programming-03\.ff6a3d\.(day|night)\.png$/);
  });

  it('starts on the brief and shows its real file', async () => {
    const { el } = await open();
    expect(el.querySelector('.wf-file-name')?.textContent).toContain(
      'tasks/BACKLOG.md',
    );
    expect(el.querySelector('.wf-caption')?.textContent).toContain('Brief');
  });

  it('steps to the Gherkin scenarios with Next', async () => {
    const { el, button, fixture } = await open();
    button('Next').click();
    button('Next').click();
    await settle(fixture);
    expect(el.querySelector('.wf-file-name')?.textContent).toContain(
      'features/links.feature',
    );
    expect(el.querySelector('.wf-file-body')?.textContent).toContain(
      'When I create 1000 links',
    );
    const live = el.querySelector('.wf-tool[data-state="live"] .wf-tool-name');
    expect(live?.textContent).toBe('Gherkin');
  });

  it('lights the outputs when the slice ships', async () => {
    const { el, button, fixture } = await open();
    for (let i = 0; i < FINISHED; i++) {
      button('Next').click();
    }
    await settle(fixture);
    expect(el.querySelectorAll('.wf-output.is-lit').length).toBe(3);
    expect(button('Next').disabled).toBe(true);
  });
});
