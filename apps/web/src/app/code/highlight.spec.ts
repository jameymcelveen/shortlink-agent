import { highlight, highlightLine, languageFor } from './highlight';

const kinds = (line: string, lang: Parameters<typeof highlightLine>[1]) =>
  highlightLine(line, lang)
    .filter((t) => t.kind !== 'plain')
    .map((t) => `${t.kind}:${t.text}`);

describe('highlight', () => {
  it('picks the language from the file name', () => {
    expect(languageFor('features/links.feature')).toBe('gherkin');
    expect(languageFor('src/Links/CodeGenerator.cs')).toBe('csharp');
    expect(languageFor('.github/workflows/ci.yml')).toBe('yaml');
    expect(languageFor('.claude/settings.json')).toBe('json');
    expect(languageFor('CLAUDE.md')).toBe('markdown');
    expect(languageFor('Makefile')).toBe('shell');
    expect(languageFor('LICENSE')).toBe('plain');
  });

  it('marks Gherkin steps, strings and placeholders', () => {
    expect(kinds('  When I create a link for "<url>"', 'gherkin')).toEqual([
      'keyword:When',
      'string:"<url>"',
    ]);
    expect(kinds('Scenario: Create a short link', 'gherkin')).toEqual([
      'heading:Scenario:',
    ]);
  });

  it('marks C# keywords, types, attributes and strings', () => {
    expect(kinds('[Fact]', 'csharp')).toEqual(['attr:[Fact', 'punct:]']);
    expect(kinds('public string Generate() => "AEIOUY";', 'csharp')).toEqual([
      'keyword:public',
      'keyword:string',
      'type:Generate',
      'punct:(',
      'punct:)',
      'punct:=>',
      'string:"AEIOUY"',
      'punct:;',
    ]);
  });

  it('marks YAML keys and comments', () => {
    expect(kinds('  run: npx nx affected # changed only', 'yaml')).toEqual([
      'key:run',
      'comment:# changed only',
    ]);
  });

  it('uses YAML rules inside Markdown front matter only', () => {
    const lines = highlight(['---', 'name: "x"', '---', '# Title'], 'markdown');
    expect(lines[1][0]).toEqual({ text: 'name', kind: 'key' });
    expect(lines[3]).toEqual([{ text: '# Title', kind: 'heading' }]);
  });

  it('marks slash commands but not paths in Markdown', () => {
    expect(kinds('Use /slice to start, tests in apps/web.', 'markdown')).toEqual([
      'attr:/slice',
    ]);
  });

  it('keeps every character of the line', () => {
    const line = '    Assert.DoesNotContain(CodeRules.Alphabet, letter => "AEIOUY");';
    expect(
      highlightLine(line, 'csharp')
        .map((t) => t.text)
        .join(''),
    ).toBe(line);
  });
});
