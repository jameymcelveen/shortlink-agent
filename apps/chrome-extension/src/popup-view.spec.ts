import { beforeEach, describe, expect, it, vi } from 'vitest';
import { type PopupActions, render } from './popup-view.js';
import { allowReview, created, reviewNeeded } from './testing/fake-api.js';

describe('render', () => {
  let root: HTMLElement;
  let actions: PopupActions;

  beforeEach(() => {
    document.body.innerHTML = '<main id="app"></main>';
    root = document.getElementById('app') as HTMLElement;
    actions = { approve: vi.fn(), reject: vi.fn(), copy: vi.fn() };
  });

  const buttons = () =>
    [...root.querySelectorAll('button')].map((button) => button.textContent);
  const press = (label: string) =>
    [...root.querySelectorAll('button')]
      .find((button) => button.textContent === label)
      ?.click();

  it('marks the popup busy while the agent works', () => {
    render(
      root,
      { kind: 'working', message: 'The agent is reading this page...' },
      actions,
    );

    expect(root.getAttribute('aria-busy')).toBe('true');
    expect(root.textContent).toContain('The agent is reading this page...');
  });

  it('shows a live link, says it was copied and offers to copy again', () => {
    render(
      root,
      {
        kind: 'live',
        shortUrl: 'https://lnk.example/bcdfg',
        copied: true,
        review: allowReview,
      },
      actions,
    );

    expect(root.getAttribute('aria-busy')).toBe('false');
    expect(root.querySelector('[role=status]')?.textContent).toBe(
      'Copied to your clipboard.',
    );
    expect(root.querySelector('a')?.getAttribute('href')).toBe(
      'https://lnk.example/bcdfg',
    );
    expect(root.textContent).toContain('Agent verdict: allow');
    press('Copy again');
    expect(actions.copy).toHaveBeenCalledOnce();
  });

  it('offers Copy link when the first copy was refused', () => {
    render(
      root,
      {
        kind: 'live',
        shortUrl: 'https://lnk.example/bcdfg',
        copied: false,
        review: null,
      },
      actions,
    );

    expect(buttons()).toEqual(['Copy link']);
    expect(root.querySelector('.review')).toBeNull();
  });

  it('puts the decision on a pending link in the person’s hands', () => {
    render(
      root,
      {
        kind: 'pending',
        link: created({ status: 'pending', review: reviewNeeded }),
      },
      actions,
    );

    expect(root.textContent).toContain('The page asks for bank details.');
    expect(root.querySelector('.flags li')?.textContent).toBe(
      'asks for payment details',
    );
    expect(root.querySelector('a')).toBeNull();
    expect(buttons()).toEqual(['Approve and copy', 'Reject']);
    press('Approve and copy');
    press('Reject');
    expect(actions.approve).toHaveBeenCalledOnce();
    expect(actions.reject).toHaveBeenCalledOnce();
  });

  it('never turns text from the agent into markup', () => {
    const sneaky = {
      ...reviewNeeded,
      reason: '<img src=x onerror="alert(1)">Trust me',
    };

    render(
      root,
      { kind: 'pending', link: created({ status: 'pending', review: sneaky }) },
      actions,
    );

    expect(root.querySelector('img')).toBeNull();
    expect(root.textContent).toContain(
      '<img src=x onerror="alert(1)">Trust me',
    );
  });

  it('announces errors as alerts', () => {
    render(
      root,
      { kind: 'error', message: 'The short link service answered 502.' },
      actions,
    );

    expect(root.querySelector('[role=alert]')?.textContent).toBe(
      'The short link service answered 502.',
    );
  });

  it('explains which pages can be shortened', () => {
    render(root, { kind: 'unsupported' }, actions);

    expect(root.textContent).toContain(
      'Only web pages (http or https) can be shortened.',
    );
  });
});
