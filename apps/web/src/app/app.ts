import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

/**
 * The root only hosts the router. The tab shell is one route and the
 * full-screen slides are another, so the slides never sit inside the tabs.
 */
@Component({
  selector: 'sla-root',
  imports: [RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<router-outlet />',
})
export class App {}
