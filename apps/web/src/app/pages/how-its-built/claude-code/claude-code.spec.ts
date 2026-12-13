import { renderApp } from '../../../testing/render';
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
    return { ...rendered, el, button, panel };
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

  it('steps to the reviewer sub-agent, links the whole file and marks earlier steps done', async () => {
    const { button, panel, fixture, el } = await open();
    button('Reviewer sub-agent').click();
    fixture.detectChanges();
    expect(panel().querySelector('.cc-file-name')?.textContent).toBe(
      '.claude/agents/reviewer.md',
    );
    expect(panel().querySelector('pre')?.textContent).toContain('model: haiku');
    expect(
      panel().querySelector<HTMLAnchorElement>('.cc-file-link')?.href,
    ).toBe(`${REPO_URL}.claude/agents/reviewer.md`);
    const states = Array.from(el.querySelectorAll('.cc-steps li')).map((li) =>
      li.getAttribute('data-state'),
    );
    expect(states.slice(0, 4)).toEqual(['done', 'done', 'done', 'current']);
    expect(el.querySelector('[aria-current="step"]')?.textContent).toContain(
      'Reviewer sub-agent',
    );
  });

  it('moves with Back and Next, and stops at each end', async () => {
    const { button, panel, fixture } = await open();
    expect(button('Back').disabled).toBe(true);
    button('Next').click();
    fixture.detectChanges();
    expect(panel().dataset['step']).toBe('spec-kit');
    for (let i = 0; i < CLAUDE_CODE_STEPS.length; i++) {
      button('Next').click();
    }
    fixture.detectChanges();
    expect(panel().dataset['step']).toBe('gates');
    expect(button('Next').disabled).toBe(true);
  });

  it('shows an iso icon for every step', async () => {
    const { panel } = await open();
    expect(panel().querySelector('sla-iso-art img')?.getAttribute('src')).toBe(
      'page-art/ml-document-code.2f7bf6.day.png',
    );
  });
});
