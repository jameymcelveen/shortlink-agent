import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { CodeLanguage, highlight, languageFor } from './highlight';

/**
 * Renders an excerpt as highlighted lines. Put it inside a <pre><code>; it
 * picks the language from the file name and themes itself for light and
 * dark mode. With fadeIn, each new line fades in, for text that types out.
 */
@Component({
  selector: 'sla-code-lines',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `@for (line of tokens(); track $index; let last = $last) {<span
      class="hl-line"
      [class.hl-fade]="fadeIn()"
      >@for (token of line; track $index) {<span [class]="'hl-' + token.kind">{{
          token.text
        }}</span>}</span
    >{{ last ? '' : newline }}}`,
  styleUrl: './code-lines.scss',
})
export class CodeLines {
  /** The excerpt, one entry per line. */
  public readonly lines = input.required<readonly string[]>();
  /** The file the excerpt comes from; its name picks the language. */
  public readonly file = input('');
  /** Overrides the language the file name suggests. */
  public readonly language = input<CodeLanguage | null>(null);
  public readonly fadeIn = input(false);

  protected readonly newline = '\n';
  protected readonly tokens = computed(() =>
    highlight(this.lines(), this.language() ?? languageFor(this.file())),
  );
}
