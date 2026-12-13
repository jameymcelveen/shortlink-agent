import {
  ChangeDetectionStrategy,
  Component,
  computed,
  signal,
} from '@angular/core';
import { SkyBoxModule } from '@skyux/layout';
import { IsoArt } from '../../iso-art/iso-art';
import { CLAUDE_CODE_STEPS, REPO_URL } from './claude-code.steps';

/**
 * The Claude Code walkthrough: a numbered step list beside one step at a
 * time. Each step shows a real excerpt from the repo and links to the whole
 * file on GitHub. The step list is styled like the SKY UX waterfall progress
 * indicator; see ADR 0006 for why it is not that package.
 */
@Component({
  selector: 'sla-claude-code',
  imports: [IsoArt, SkyBoxModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './claude-code.html',
  styleUrl: './claude-code.scss',
})
export class ClaudeCode {
  protected readonly steps = CLAUDE_CODE_STEPS;
  protected readonly repoUrl = REPO_URL;

  protected readonly index = signal(0);
  /** The furthest step the visitor has reached, so earlier ones show done. */
  protected readonly reached = signal(0);
  protected readonly step = computed(() => this.steps[this.index()]);
  protected readonly isFirst = computed(() => this.index() === 0);
  protected readonly isLast = computed(
    () => this.index() === this.steps.length - 1,
  );

  public goTo(index: number): void {
    const next = Math.min(Math.max(index, 0), this.steps.length - 1);
    this.index.set(next);
    this.reached.update((r) => Math.max(r, next));
  }

  protected back(): void {
    this.goTo(this.index() - 1);
  }

  protected next(): void {
    this.goTo(this.index() + 1);
  }

  protected stateOf(i: number): 'current' | 'done' | 'next' {
    if (i === this.index()) {
      return 'current';
    }
    return i <= this.reached() ? 'done' : 'next';
  }
}
