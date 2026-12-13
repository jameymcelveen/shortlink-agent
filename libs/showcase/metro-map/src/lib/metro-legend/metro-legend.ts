import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MetroLine } from '../metro-map.model';

/** The key under a metro map: one color swatch and name per line. */
@Component({
  selector: 'sla-metro-legend',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ul>
      @for (line of lines(); track line.id) {
        <li><i [style.background]="line.color"></i>{{ line.name }}</li>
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
  `,
})
export class MetroLegendComponent {
  public readonly lines = input.required<readonly MetroLine[]>();
}
