import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SkyAlertModule, SkyLabelModule } from '@skyux/indicators';
import { SkyBoxModule, SkyDescriptionListModule } from '@skyux/layout';
import { IsoArt } from '../../iso-art/iso-art';
import { REPO_URL } from '../claude-code/claude-code.steps';
import { HOW_ITS_BUILT_PATH } from '../../showcase-pages';
import { INCEPTION_README, PRODUCT_ROLES, TRAIL } from './inception.data';

/**
 * Inception: the paper trail before the build. The two product roles, then
 * one sheet per document from the client's epic to the features, each with
 * who wrote it, what went in and out, who signed it off and the real file.
 */
@Component({
  selector: 'sla-inception',
  imports: [
    IsoArt,
    RouterLink,
    SkyAlertModule,
    SkyBoxModule,
    SkyDescriptionListModule,
    SkyLabelModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './inception.html',
  styleUrl: './inception.scss',
})
export class Inception {
  protected readonly roles = PRODUCT_ROLES;
  protected readonly trail = TRAIL;
  protected readonly repoUrl = REPO_URL;
  protected readonly readme = INCEPTION_README;
  protected readonly workflowLink = ['/', HOW_ITS_BUILT_PATH, 'workflow'];
  protected readonly firstHandoff = TRAIL.findIndex((doc) => doc.handoff);
}
