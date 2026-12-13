import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { SkyAlertModule } from '@skyux/indicators';
import { SkyBoxModule } from '@skyux/layout';

/**
 * A simple page body used until each showcase page is built.
 * Route data feeds the inputs through component input binding.
 */
@Component({
  selector: 'sla-showcase-page',
  imports: [SkyAlertModule, SkyBoxModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <sky-box headingLevel="2" [headingText]="title()">
      <sky-box-content>
        <p>{{ summary() }}</p>
        @if (!built()) {
          <sky-alert alertType="info">
            This page is coming in a later slice.
          </sky-alert>
        }
      </sky-box-content>
    </sky-box>
  `,
})
export class ShowcasePage {
  public readonly title = input.required<string>();
  public readonly summary = input.required<string>();
  public readonly built = input(false);
}
