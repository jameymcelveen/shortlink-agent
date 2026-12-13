import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SkyLabelModule } from '@skyux/indicators';
import { SkyBoxModule } from '@skyux/layout';
import { IsoArt } from '../../iso-art/iso-art';
import { REPO_URL } from '../claude-code/claude-code.steps';
import { ADRS, PIPELINES, PRACTICES } from './practices.data';

/**
 * Practices and CI: the two pipelines a change goes through, then one box
 * per practice with the files that enforce it, then the decision records.
 */
@Component({
  selector: 'sla-practices',
  imports: [IsoArt, SkyBoxModule, SkyLabelModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './practices.html',
  styleUrl: './practices.scss',
})
export class Practices {
  protected readonly pipelines = PIPELINES;
  protected readonly practices = PRACTICES;
  protected readonly adrs = ADRS;
  protected readonly repoUrl = REPO_URL;
}
