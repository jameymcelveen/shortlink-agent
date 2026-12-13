import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SkyAlertModule } from '@skyux/indicators';
import { SkyBoxModule } from '@skyux/layout';

/**
 * The full-screen presentation, outside the tab shell. The deck itself is
 * built in a later slice; for now this page says so and offers a way back.
 */
@Component({
  selector: 'sla-slides',
  imports: [RouterLink, SkyAlertModule, SkyBoxModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="sla-slides">
      <h1>Agents for Good presentation</h1>
      <sky-alert alertType="info">
        The slides are coming in a later slice. They will walk through how a
        short link works: create, store, share, click, redirect and count.
      </sky-alert>
      <p>
        <a class="sky-btn sky-btn-default" routerLink="/home"
          >Back to the app</a
        >
      </p>
    </main>
  `,
  styles: `
    .sla-slides {
      box-sizing: border-box;
      min-height: 100vh;
      max-width: 60rem;
      margin: 0 auto;
      padding: var(--sky-space-inset-balanced-xl, 40px);
    }
  `,
})
export class Slides {}
