import { renderApp, settle } from '../../../testing/render';
import { CLAUDE_CODE_STEPS, REPO_URL } from './claude-code.steps';

describe('Claude Code page', () => {
  async function open() {
    const rendered = await renderApp('/how-its-built/claude-code');
    const el = rendered.element;
    const button = (name: string): HTMLButtonElement => {
      const found = Array.from(el.querySelectorAll('button')).find((b) =>
        b.textContent?.trim().endsWith(name),
      );
      if (!found) {
        throw new Error(`No ${name} button`);
      }
      return found;
    };
    const panel = () => el.querySelector('.cc-panel') as HTMLElement;
    /** Presses a button, then lets the progress indicator report the change. */
    const press = async (name: string, times = 1) => {
      for (let i = 0; i < times; i++) {
        button(name).click();
        await settle(rendered.fixture);
      }
    };
    return { ...rendered, el, button, panel, press };
  }

  it('walks CLAUDE.md, Spec Kit, commands, the reviewer, hooks, permissions, the skill, the MCP server and the gates', () => {
    expect(CLAUDE_CODE_STEPS.map((s) => s.label)).toEqual([
      'CLAUDE.md',
      'Spec Kit skills',
      '/slice',
      'Reviewer sub-agent',
      'Hooks',
      'Permissions',
      '/save and /publish',
      'An agent skill',
      'An MCP server',
      'Human gates',
    ]);
  });

  it('starts on CLAUDE.md with its real rules', async () => {
    const { panel } = await open();
    expect(panel().dataset['step']).toBe('claude-md');
    expect(panel().querySelector('pre')?.textContent).toContain(
      'Every outbound fetch goes through the SSRF guard.',
    );
  });

  it('uses the SKY UX waterfall progress indicator, one item per step', async () => {
    const { el } = await open();
    const indicator = el.querySelector(
      'sky-progress-indicator .sky-progress-indicator-mode-vertical',
    );
    expect(indicator).not.toBeNull();
    const titles = Array.from(
      el.querySelectorAll('.sky-progress-indicator-item-heading'),
    ).map((h) => h.textContent?.trim());
    expect(titles).toEqual(
      CLAUDE_CODE_STEPS.map((s, i) => `${i + 1} - ${s.label}`),
    );
  });

  it('steps to the reviewer sub-agent, links the whole file and marks earlier steps done', async () => {
    const { press, panel, el } = await open();
    await press('Next', 3);
    expect(panel().querySelector('.cc-file-name')?.textContent).toBe(
      '.claude/agents/reviewer.md',
    );
    expect(panel().querySelector('pre')?.textContent).toContain('model: haiku');
    expect(
      panel().querySelector<HTMLAnchorElement>('.cc-file-link')?.href,
    ).toBe(`${REPO_URL}.claude/agents/reviewer.md`);
    const states = Array.from(
      el.querySelectorAll('.sky-progress-indicator-item'),
    ).map((item) =>
      ['complete', 'active', 'incomplete'].find((s) =>
        item.classList.contains(`sky-progress-indicator-item-status-${s}`),
      ),
    );
    expect(states.slice(0, 5)).toEqual([
      'complete',
      'complete',
      'complete',
      'active',
      'incomplete',
    ]);
  });

  it('moves with Back and Next, stops at each end, and starts over', async () => {
    const { button, panel, press } = await open();
    expect(button('Back').disabled).toBe(true);
    await press('Next');
    expect(panel().dataset['step']).toBe('spec-kit');
    await press('Back');
    expect(panel().dataset['step']).toBe('claude-md');
    await press('Next', CLAUDE_CODE_STEPS.length);
    expect(panel().dataset['step']).toBe('gates');
    expect(button('Next').disabled).toBe(true);
    await press('Start over');
    expect(panel().dataset['step']).toBe('claude-md');
  });

  it('shows an iso icon for every step', async () => {
    const { panel } = await open();
    expect(panel().querySelector('sla-iso-art img')?.getAttribute('src')).toBe(
      'page-art/ml-document-code.2f7bf6.day.png',
    );
  });
});
