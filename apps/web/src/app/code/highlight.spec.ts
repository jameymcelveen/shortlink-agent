import {
  detectLanguage,
  highlight,
  highlightLine,
  languageFor,
} from './highlight';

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
    expect(
      kinds('Use /slice to start, tests in apps/web.', 'markdown'),
    ).toEqual(['attr:/slice']);
  });

  it('guesses the language of a block with no file name', () => {
    expect(detectLanguage('{\n  "code": "abc123"\n}')).toBe('json');
    expect(detectLanguage('fetch_page_summary({"url":"https://a.test"})')).toBe(
      'toolcall',
    );
    expect(detectLanguage("curl -i 'https://lnk.jamey.co/health'")).toBe(
      'shell',
    );
    expect(detectLanguage('{ not json')).toBe('plain');
    expect(detectLanguage('A sign-in page on an unknown domain.')).toBe(
      'plain',
    );
  });

  it('marks a curl command', () => {
    expect(
      kinds("curl -i -X POST -H 'Content-Type: application/json'", 'shell'),
    ).toEqual([
      'keyword:curl',
      'attr:-i',
      'attr:-X',
      'type:POST',
      'attr:-H',
      "string:'Content-Type: application/json'",
    ]);
  });

  it('marks a tool call name and its JSON arguments', () => {
    expect(
      kinds('fetch_page_summary({"url":"https://a.test"})', 'toolcall'),
    ).toEqual([
      'type:fetch_page_summary',
      'punct:(',
      'punct:{',
      'key:"url"',
      'punct::',
      'string:"https://a.test"',
      'punct:}',
      'punct:)',
    ]);
  });

  it('marks fields, operators and the action in an edge rule', () => {
    expect(kinds('(ip.src.country ne "US")', 'edgerule')).toEqual([
      'punct:(',
      'key:ip.src.country',
      'keyword:ne',
      'string:"US"',
      'punct:)',
    ]);
    expect(kinds('Action: Block', 'edgerule')).toEqual([
      'heading:Action:',
      'type:Block',
    ]);
  });

  it('keeps every character of the line', () => {
    const line =
      '    Assert.DoesNotContain(CodeRules.Alphabet, letter => "AEIOUY");';
    expect(
      highlightLine(line, 'csharp')
        .map((t) => t.text)
        .join(''),
    ).toBe(line);
  });
});
