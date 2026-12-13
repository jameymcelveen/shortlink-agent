import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SkyToggleSwitchModule } from '@skyux/forms';
import { ColorModeService } from './color-mode';

/** A SKY UX toggle switch that flips the app between light and dark. */
@Component({
  selector: 'sla-color-mode-toggle',
  imports: [FormsModule, SkyToggleSwitchModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <sky-toggle-switch
      labelText="Dark mode"
      [ngModel]="colorMode.mode() === 'dark'"
      (ngModelChange)="colorMode.set($event ? 'dark' : 'light')"
    />
  `,
})
export class ColorModeToggle {
  protected readonly colorMode = inject(ColorModeService);
}
