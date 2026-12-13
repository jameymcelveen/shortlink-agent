import {
  ChangeDetectionStrategy,
  Component,
  computed,
  signal,
} from '@angular/core';
import { SkyBoxModule } from '@skyux/layout';
import {
  type SkyProgressIndicatorChange,
  SkyProgressIndicatorModule,
} from '@skyux/progress-indicator';
import { CodeLines } from '../../../code/code-lines';
import { IsoArt } from '../../iso-art/iso-art';
import { CLAUDE_CODE_STEPS, REPO_URL } from './claude-code.steps';

/**
 * The Claude Code walkthrough: the SKY UX waterfall progress indicator on the
 * left, and a SKY box with the current step's real excerpt on the right. Back,
 * Next and Start over are the indicator's own nav and reset buttons, so the
 * indicator owns the step state and this component only follows it. See
 * ADR 0006.
 */
@Component({
  selector: 'sla-claude-code',
  imports: [CodeLines, IsoArt, SkyBoxModule, SkyProgressIndicatorModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './claude-code.html',
  styleUrl: './claude-code.scss',
})
export class ClaudeCode {
  protected readonly steps = CLAUDE_CODE_STEPS;
  protected readonly repoUrl = REPO_URL;

  protected readonly index = signal(0);
  protected readonly step = computed(() => this.steps[this.index()]);
  protected readonly excerptLines = computed(() => this.step().excerpt.split('\n'));

  protected onProgress(change: SkyProgressIndicatorChange): void {
    this.index.set(change.activeIndex ?? 0);
  }
}
