import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';
import {
  CodeLanguage,
  detectLanguage,
  highlight,
  languageFor,
} from './highlight';

/**
 * Renders a code block as highlighted lines. Put it inside a <pre><code>.
 * Give it lines or one text. It picks the language from the language input,
 * else the file name, else guesses from the text, and themes itself for
 * light and dark mode. With fadeIn, each new line fades in, for text that
 * types out.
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
  public readonly lines = input<readonly string[]>([]);
  /** The excerpt as one string; used instead of lines when set. */
  public readonly text = input<string | null>(null);
  /** The file the excerpt comes from; its name picks the language. */
  public readonly file = input('');
  /** Overrides the language the file name suggests. */
  public readonly language = input<CodeLanguage | null>(null);
  public readonly fadeIn = input(false);

  protected readonly newline = '\n';
  protected readonly tokens = computed(() => {
    const text = this.text();
    const lines = text === null ? this.lines() : text.split('\n');
    const fromFile = languageFor(this.file());
    const language =
      this.language() ??
      (fromFile === 'plain' ? detectLanguage(lines.join('\n')) : fromFile);
    return highlight(lines, language);
  });
}
