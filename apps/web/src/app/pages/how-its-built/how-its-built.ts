import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from '@angular/core';
import { Router } from '@angular/router';
import { SkyVerticalTabsetModule } from '@skyux/tabs';
import { ShowcasePage } from '../showcase-page';
import { ClaudeCode } from './claude-code/claude-code';
import { DevWorkflow } from './dev-workflow/dev-workflow';
import { Inception } from './inception/inception';
import { Practices } from './practices/practices';
import { HOW_ITS_BUILT_PATH, HOW_ITS_BUILT_SECTIONS } from '../showcase-pages';

/**
 * How it's built: SKY UX vertical tabs for the process pages. Like the top
 * tabs, the URL owns the active tab, so each section can be shared.
 */
@Component({
  selector: 'sla-how-its-built',
  imports: [
    ClaudeCode,
    DevWorkflow,
    Inception,
    Practices,
    ShowcasePage,
    SkyVerticalTabsetModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <sky-vertical-tabset
      ariaLabel="How it's built"
      (activeChange)="onActiveChange($event)"
    >
      @for (section of sections; track section.path; let i = $index) {
        <sky-vertical-tab
          [active]="i === activeIndex()"
          [tabHeading]="section.title"
          [tabId]="'built-' + section.path"
        >
          @if (i === activeIndex()) {
            @switch (section.path) {
              @case ('inception') {
                <sla-inception />
              }
              @case ('workflow') {
                <sla-dev-workflow />
              }
              @case ('claude-code') {
                <sla-claude-code />
              }
              @case ('practices') {
                <sla-practices />
              }
              @default {
                <sla-showcase-page
                  [title]="section.title"
                  [summary]="section.summary"
                  [built]="section.built"
                />
              }
            }
          }
        </sky-vertical-tab>
      }
    </sky-vertical-tabset>
  `,
})
export class HowItsBuilt {
  readonly #router = inject(Router);

  /** The section path, bound from the route. */
  public readonly section = input<string>('');

  protected readonly sections = HOW_ITS_BUILT_SECTIONS;

  protected readonly activeIndex = computed(() =>
    Math.max(
      0,
      this.sections.findIndex((s) => s.path === this.section()),
    ),
  );

  protected onActiveChange(index: number): void {
    const section = this.sections[index];
    if (section && index !== this.activeIndex()) {
      void this.#router.navigate(['/', HOW_ITS_BUILT_PATH, section.path]);
    }
  }
}
