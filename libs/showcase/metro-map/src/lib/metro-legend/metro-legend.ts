import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MetroLine } from '../metro-map.model';

/** The key under a metro map: one color swatch and name per line. */
@Component({
  selector: 'sla-metro-legend',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ul>
      @for (line of lines(); track line.id) {
        <li>
          <i [style.background]="line.color"></i>
          @if (line.blocked) {
            <svg class="stop" viewBox="0 0 16 16" aria-hidden="true">
              <circle cx="8" cy="8" r="8" [attr.fill]="line.color" />
              <rect x="6.5" y="3" width="3" height="10" rx="1" fill="#fff" />
            </svg>
          }
          {{ line.name }}
        </li>
      }
    </ul>
  `,
  styles: `
    ul {
      display: flex;
      flex-wrap: wrap;
      gap: 8px 20px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    i {
      display: inline-block;
      width: 28px;
      height: 8px;
      border-radius: 4px;
      margin-right: 8px;
    }
    .stop {
      width: 16px;
      height: 16px;
      margin: 0 8px -3px -6px;
    }
  `,
})
export class MetroLegendComponent {
  public readonly lines = input.required<readonly MetroLine[]>();
}
