import {
  ChangeDetectionStrategy,
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  DOCUMENT,
  inject,
} from '@angular/core';
import { SkyBoxModule } from '@skyux/layout';
import { ColorModeService } from '../shell/color-mode';
import { LIVE_LOG_LINK } from './live-log-link';

/** QikLog's embed: a <qiklog-tail> web component that streams a log link. */
export const QIKLOG_EMBED_SCRIPT =
  'https://www.qiklog.com/embed/v0/qiklog-embed.esm.js';

/**
 * Live log: the site's QikLog link streamed into the page with QikLog's own
 * embed component. Shown only while live logs are on. The embed script is
 * loaded the first time the panel appears.
 */
@Component({
  selector: 'sla-live-log-panel',
  imports: [SkyBoxModule],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (link) {
      <sky-box headingLevel="2" headingText="Live log" class="sla-live-log">
        <sky-box-content>
          <p>
            Every API call this page makes, and what the API logs for it,
            streamed from QikLog as it happens. Lines from one request share a
            correlation ID. Anyone with this link can read these lines, so
            nothing secret is logged.
          </p>
          <qiklog-tail
            [attr.link]="link"
            label="shortlink-agent"
            [attr.theme]="colorMode.mode()"
          ></qiklog-tail>
        </sky-box-content>
      </sky-box>
    }
  `,
  styles: `
    .sla-live-log {
      display: block;
      margin-top: var(--sky-space-gap-section-l, 24px);
    }

    qiklog-tail {
      display: block;
      height: 24rem;
      --qiklog-radius: var(--sky-border-radius-s, 6px);
    }
  `,
})
export class LiveLogPanel {
  protected readonly link = inject(LIVE_LOG_LINK);
  protected readonly colorMode = inject(ColorModeService);

  constructor() {
    if (this.link) {
      loadEmbed(inject(DOCUMENT));
    }
  }
}

function loadEmbed(doc: Document): void {
  if (doc.querySelector(`script[src="${QIKLOG_EMBED_SCRIPT}"]`)) {
    return;
  }
  const script = doc.createElement('script');
  script.type = 'module';
  script.src = QIKLOG_EMBED_SCRIPT;
  doc.head.append(script);
}
