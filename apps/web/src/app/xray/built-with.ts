import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
} from '@angular/core';
import { XrayService } from './xray';

/**
 * The Built with panel that opens with the X-ray view. It lists what the
 * current page is made of: each SKY UX component with its package, a link to
 * its docs and how many the page shows, then the custom pieces and why each
 * one is custom, under a bar for how much of the page is SKY UX.
 */
@Component({
  selector: 'sla-built-with',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './built-with.html',
  styleUrl: './built-with.scss',
})
export class BuiltWith {
  protected readonly xray = inject(XrayService);

  protected readonly skyRows = computed(() =>
    this.xray.counts().filter((row) => row.entry.kind === 'sky'),
  );
  protected readonly customRows = computed(() =>
    this.xray.counts().filter((row) => row.entry.kind === 'custom'),
  );
}
