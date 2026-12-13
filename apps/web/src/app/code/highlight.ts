// A small syntax highlighter for every code block on the site: file
// excerpts, curl commands, API replies, agent tool calls and the edge
// rule. It knows only the languages those blocks use, and it
// returns tokens rather than HTML, so the template renders plain text in
// spans and nothing from a file is ever parsed as markup.

export type CodeLanguage =
  | 'csharp'
  | 'gherkin'
  | 'yaml'
  | 'json'
  | 'markdown'
  | 'shell'
  | 'toolcall'
  | 'edgerule'
  | 'plain';

export type TokenKind =
  | 'plain'
  | 'keyword'
  | 'type'
  | 'string'
  | 'number'
  | 'comment'
  | 'key'
  | 'heading'
  | 'punct'
  | 'attr'
  | 'code';

export interface CodeToken {
  readonly text: string;
  readonly kind: TokenKind;
}

interface Rule {
  readonly pattern: RegExp;
  readonly kind: TokenKind;
  /** Only tries where nothing but spaces comes before it on the line. */
  readonly atLineStart?: boolean;
}

const CS_KEYWORDS =
  'abstract|as|async|await|base|bool|break|case|catch|class|const|continue|decimal|default|do|double|else|enum|false|finally|for|foreach|if|in|init|int|interface|internal|is|long|namespace|new|not|null|object|out|override|private|protected|public|readonly|record|return|sealed|static|string|struct|switch|this|throw|true|try|using|var|virtual|void|when|while|with|yield';

const STRING = /"(?:[^"\\]|\\.)*"?/y;
const SINGLE = /'(?:[^'\\]|\\.)*'?/y;

const JSON_RULES: readonly Rule[] = [
  { pattern: /"(?:[^"\\]|\\.)*"(?=\s*:)/y, kind: 'key' },
  { pattern: STRING, kind: 'string' },
  { pattern: /\b(?:true|false|null)\b/y, kind: 'keyword' },
  { pattern: /-?\b\d[\d.eE+-]*\b/y, kind: 'number' },
  { pattern: /[{}[\]:,]/y, kind: 'punct' },
];

const RULES: Record<CodeLanguage, readonly Rule[]> = {
  csharp: [
    { pattern: /\/\/.*/y, kind: 'comment' },
    { pattern: /[$@]*"(?:[^"\\]|\\.)*"?/y, kind: 'string' },
    { pattern: /\[[A-Z]\w*(?=[\](])/y, kind: 'attr' },
    { pattern: new RegExp(`\\b(?:${CS_KEYWORDS})\\b`, 'y'), kind: 'keyword' },
    { pattern: /\b[A-Z]\w*\b/y, kind: 'type' },
    { pattern: /\b\d[\d_.]*\b/y, kind: 'number' },
    { pattern: /=>|[{}()[\];,.]/y, kind: 'punct' },
  ],
  gherkin: [
    { pattern: /#.*/y, kind: 'comment', atLineStart: true },
    {
      pattern:
        /(?:Feature|Rule|Background|Scenario Outline|Scenario|Examples):/y,
      kind: 'heading',
      atLineStart: true,
    },
    {
      pattern: /(?:Given|When|Then|And|But)\b/y,
      kind: 'keyword',
      atLineStart: true,
    },
    { pattern: /@[\w-]+/y, kind: 'attr' },
    { pattern: STRING, kind: 'string' },
    { pattern: /<[^>\s]+>/y, kind: 'type' },
    { pattern: /\b\d+\b/y, kind: 'number' },
    { pattern: /\|/y, kind: 'punct' },
  ],
  yaml: [
    { pattern: /#.*/y, kind: 'comment' },
    { pattern: /-(?=\s)/y, kind: 'punct', atLineStart: true },
    { pattern: /[\w.$-]+(?=:(?:\s|$))/y, kind: 'key', atLineStart: true },
    { pattern: STRING, kind: 'string' },
    { pattern: SINGLE, kind: 'string' },
    { pattern: /\b(?:true|false|null)\b/y, kind: 'keyword' },
    { pattern: /\b\d[\d.]*\b/y, kind: 'number' },
  ],
  json: JSON_RULES,
  markdown: [
    { pattern: /#{1,6} .*/y, kind: 'heading', atLineStart: true },
    {
      pattern: /(?:[-*]|\d+\.)(?= )(?: \[[ x]\])?/y,
      kind: 'punct',
      atLineStart: true,
    },
    { pattern: /`[^`]*`/y, kind: 'code' },
    { pattern: /\*\*[^*]+\*\*/y, kind: 'keyword' },
    { pattern: /(?<=^|\s)\/[a-z][\w-]*/y, kind: 'attr' },
  ],
  shell: [
    { pattern: /#.*/y, kind: 'comment' },
    { pattern: STRING, kind: 'string' },
    { pattern: SINGLE, kind: 'string' },
    { pattern: /\$\(?[\w]+\)?/y, kind: 'type' },
    { pattern: /(?<=^|\s)--?[\w-]+/y, kind: 'attr' },
    {
      pattern: /\b(?:make|git|npx|npm|dotnet|docker|curl)\b/y,
      kind: 'keyword',
    },
    { pattern: /\b(?:GET|POST|PUT|PATCH|DELETE)\b/y, kind: 'type' },
  ],
  // An agent's tool call, such as fetch_page_summary({"url": "..."}).
  toolcall: [
    { pattern: /[A-Za-z_]\w*(?=\()/y, kind: 'type' },
    { pattern: /[()]/y, kind: 'punct' },
    ...JSON_RULES,
  ],
  // A Cloudflare rule expression, with its action on the next line.
  edgerule: [
    { pattern: /Action:/y, kind: 'heading', atLineStart: true },
    { pattern: STRING, kind: 'string' },
    {
      pattern: /\b(?:in|and|or|not|eq|ne|lt|le|gt|ge|contains|matches)\b/y,
      kind: 'keyword',
    },
    { pattern: /\b[a-z]+(?:\.[a-z_]+)+\b/y, kind: 'key' },
    { pattern: /\b(?:Block|Allow|Skip|Challenge)\b/y, kind: 'type' },
    { pattern: /[{}()]/y, kind: 'punct' },
  ],
  plain: [],
};

/** Picks the language from a file name, such as features/links.feature. */
export function languageFor(file: string): CodeLanguage {
  const name = file.split('/').pop()?.toLowerCase() ?? '';
  if (name === 'makefile' || name.endsWith('.sh')) {
    return 'shell';
  }
  const ext = name.includes('.') ? name.slice(name.lastIndexOf('.') + 1) : '';
  switch (ext) {
    case 'cs':
      return 'csharp';
    case 'feature':
      return 'gherkin';
    case 'yml':
    case 'yaml':
      return 'yaml';
    case 'json':
      return 'json';
    case 'md':
      return 'markdown';
    default:
      return 'plain';
  }
}

/**
 * Guesses the language of a block that has no file name, such as an API
 * reply or an agent step: JSON, a tool call, a shell command or plain text.
 */
export function detectLanguage(text: string): CodeLanguage {
  const trimmed = text.trim();
  if (/^[[{]/.test(trimmed)) {
    try {
      JSON.parse(trimmed);
      return 'json';
    } catch {
      // Not JSON after all; fall through.
    }
  }
  if (/^[A-Za-z_]\w*\([\s\S]*\)$/.test(trimmed)) {
    return 'toolcall';
  }
  if (/^(?:curl|make|git|npx|npm|dotnet|docker) /.test(trimmed)) {
    return 'shell';
  }
  return 'plain';
}

/** Splits one line into tokens. Text no rule matches stays plain. */
export function highlightLine(
  line: string,
  language: CodeLanguage,
): CodeToken[] {
  const rules = RULES[language];
  const tokens: CodeToken[] = [];
  let plain = '';
  let pos = 0;
  const flush = (): void => {
    if (plain) {
      tokens.push({ text: plain, kind: 'plain' });
      plain = '';
    }
  };
  while (pos < line.length) {
    const atStart = line.slice(0, pos).trim() === '';
    let matched = false;
    for (const rule of rules) {
      if (rule.atLineStart && !atStart) {
        continue;
      }
      rule.pattern.lastIndex = pos;
      const match = rule.pattern.exec(line);
      if (match && match[0].length > 0) {
        flush();
        tokens.push({ text: match[0], kind: rule.kind });
        pos += match[0].length;
        matched = true;
        break;
      }
    }
    if (!matched) {
      plain += line[pos];
      pos++;
    }
  }
  flush();
  return tokens;
}

/**
 * Highlights a whole excerpt, line by line. A Markdown file that opens with
 * YAML front matter (between two --- lines) gets YAML rules for that part.
 */
export function highlight(
  lines: readonly string[],
  language: CodeLanguage,
): CodeToken[][] {
  let frontMatter = language === 'markdown' && lines[0]?.trim() === '---';
  return lines.map((line, i) => {
    if (frontMatter) {
      if (line.trim() === '---') {
        if (i > 0) {
          frontMatter = false;
        }
        return [{ text: line, kind: 'punct' }];
      }
      return highlightLine(line, 'yaml');
    }
    return highlightLine(line, language);
  });
}
