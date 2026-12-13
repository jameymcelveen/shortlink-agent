// Checks that the plugin is complete and its guard hook behaves. Node built-ins only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const repo = join(root, '..', '..');
const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));

function files(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}

function frontmatter(path) {
  const match = /^---\n([\s\S]*?)\n---\n/.exec(readFileSync(path, 'utf8'));
  assert.ok(match, `${path} has front matter`);
  return Object.fromEntries(
    match[1].split('\n').map((line) => {
      const at = line.indexOf(':');
      return [line.slice(0, at).trim(), line.slice(at + 1).trim()];
    }),
  );
}

test('the manifest names the plugin after its folder', () => {
  const manifest = readJson(join(root, '.claude-plugin', 'plugin.json'));
  assert.equal(manifest.name, 'brief-to-release');
  assert.match(manifest.version, /^\d+\.\d+\.\d+$/);
  assert.ok(manifest.description);
});

test('the repository marketplace lists the plugin by relative path', () => {
  const market = readJson(join(repo, '.claude-plugin', 'marketplace.json'));
  const entry = market.plugins.find((plugin) => plugin.name === 'brief-to-release');
  assert.ok(entry, 'marketplace has a brief-to-release entry');
  assert.equal(entry.source, './plugins/brief-to-release');
});

test('every skill has a name that matches its folder and a description', () => {
  const skills = readdirSync(join(root, 'skills'));
  for (const expected of ['brief-to-release', 'setup', 'brief', 'slice', 'review', 'save', 'publish']) {
    assert.ok(skills.includes(expected), `skill ${expected} exists`);
  }
  for (const name of skills) {
    const meta = frontmatter(join(root, 'skills', name, 'SKILL.md'));
    assert.equal(meta.name, name);
    assert.ok(meta.description.length > 20, `${name} has a description`);
  }
});

test('only the method skill can start on its own; the gated steps need a person', () => {
  for (const name of ['setup', 'brief', 'slice', 'review', 'save', 'publish']) {
    assert.equal(frontmatter(join(root, 'skills', name, 'SKILL.md'))['disable-model-invocation'], 'true', name);
  }
});

test('every stack adapter has commands, a Gherkin runner and a CI workflow named CI', () => {
  const stacks = readdirSync(join(root, 'templates', 'stacks'));
  assert.ok(stacks.length >= 3);
  for (const name of stacks) {
    const dir = join(root, 'templates', 'stacks', name);
    const stack = readJson(join(dir, 'stack.json'));
    assert.equal(stack.stack, name);
    for (const key of ['build', 'test', 'lint', 'format']) {
      assert.equal(typeof stack.commands[key], 'string', `${name} commands.${key}`);
    }
    assert.ok(stack.commands.test, `${name} has a test command`);
    assert.ok(stack.bdd.runner && stack.bdd.features && stack.bdd.steps, `${name} bdd settings`);
    const ci = readFileSync(join(dir, 'ci.yml'), 'utf8');
    assert.match(ci, /^name: CI$/m, `${name} ci.yml is named CI`);
    for (const [key, command] of Object.entries(stack.commands)) {
      for (const step of command.split('&&').map((part) => part.trim()).filter(Boolean)) {
        assert.ok(ci.includes(step), `${name} ci.yml runs commands.${key}: ${step}`);
      }
    }
    assert.ok(Array.isArray(stack.scaffold) && stack.scaffold.length > 0, `${name} lists scaffold files`);
    assert.ok(existsSync(join(dir, 'NOTES.md')), `${name} NOTES.md`);
  }
});

test('the release template waits for the CI workflow and deploys only when a deploy workflow exists', () => {
  const release = readFileSync(join(root, 'templates', 'core', '.github', 'workflows', 'release.yml'), 'utf8');
  assert.match(release, /workflows: \[CI\]/);
  assert.match(release, /if \[ ! -f \.github\/workflows\/deploy\.yml \]/);
});

test('the core templates are all there', () => {
  const core = join(root, 'templates', 'core');
  for (const path of [
    'CLAUDE.md', 'SPEC.md', 'tasks/BACKLOG.md', 'docs/process/HUMAN-GATES.md', 'docs/process/CODE-PATTERNS.md',
    'features/README.md', 'specs/README.md', '.claude/settings.json', '.github/pull_request_template.md',
    '.github/workflows/release.yml', '.github/workflows/branch-cleanup.yml',
  ]) {
    assert.ok(existsSync(join(core, path)), path);
  }
  const settings = readJson(join(core, '.claude', 'settings.json'));
  assert.ok(settings.permissions.ask.includes('Bash(git push:*)'));
  assert.ok(settings.permissions.ask.includes('Bash(git commit:*)'));
});

test('the plugin wires the guard hook to every edit and shell call', () => {
  const hooks = readJson(join(root, 'hooks', 'hooks.json')).hooks.PreToolUse;
  assert.equal(hooks[0].matcher, 'Edit|Write|NotebookEdit|Bash');
  assert.match(hooks[0].hooks[0].command, /\$\{CLAUDE_PLUGIN_ROOT\}\/scripts\/protect-main\.py/);
  assert.ok(existsSync(join(root, 'scripts', 'protect-main.py')));
});

test('the git hook templates are executable', () => {
  for (const name of ['pre-commit', 'pre-merge-commit', 'pre-push', 'post-checkout']) {
    const mode = statSync(join(root, 'templates', 'core', '.githooks', name)).mode;
    assert.ok(mode & 0o111, `${name} is executable`);
  }
});

test('no file in the plugin uses an em dash', () => {
  for (const path of files(root)) {
    assert.ok(!readFileSync(path, 'utf8').includes(String.fromCodePoint(0x2014)), `${relative(root, path)} has an em dash`);
  }
});

function runHook(project, event) {
  return spawnSync('python3', [join(root, 'scripts', 'protect-main.py')], {
    input: JSON.stringify({ cwd: project, ...event }),
    cwd: project,
    env: { ...process.env, CLAUDE_PROJECT_DIR: project },
    encoding: 'utf8',
  });
}

function repoOnMain(withConfig) {
  const project = mkdtempSync(join(tmpdir(), 'b2r-'));
  execFileSync('git', ['init', '--quiet', '--initial-branch=main', project]);
  if (withConfig) {
    mkdirSync(join(project, '.claude'));
    writeFileSync(join(project, '.claude', 'brief-to-release.json'), '{}');
  }
  return project;
}

test('the guard hook blocks edits and commits on main in a set-up project', () => {
  const project = repoOnMain(true);
  const edit = runHook(project, { tool_name: 'Write', tool_input: { file_path: join(project, 'a.txt') } });
  assert.equal(edit.status, 2);
  assert.match(edit.stderr, /main is protected/);
  const commit = runHook(project, { tool_name: 'Bash', tool_input: { command: 'git commit -m x' } });
  assert.equal(commit.status, 2);
});

test('the guard hook follows cd, quoted -C paths and history-changing verbs', () => {
  const project = repoOnMain(true);
  const spaced = join(project, 'has space');
  mkdirSync(spaced);
  const elsewhere = mkdtempSync(join(tmpdir(), 'b2r-out-'));
  const cases = [
    `cd ${JSON.stringify(project)} && git commit -m x`,
    `git -C ${JSON.stringify(spaced)} commit -m x`,
    'git rebase origin/main',
    'git reset --hard HEAD~1',
    'npm test; git push origin main',
  ];
  for (const command of cases) {
    const result = runHook(project, { cwd: elsewhere, tool_name: 'Bash', tool_input: { command } });
    if (command.startsWith('git rebase') || command.startsWith('git reset') || command.startsWith('npm')) {
      // These run in the event's cwd, which is outside the repo: allowed.
      assert.equal(result.status, 0, command);
      const inRepo = runHook(project, { tool_name: 'Bash', tool_input: { command } });
      assert.equal(inRepo.status, 2, `${command} in the repo`);
    } else {
      assert.equal(result.status, 2, command);
    }
  }
  const read = runHook(project, { tool_name: 'Bash', tool_input: { command: 'git status && git log --oneline' } });
  assert.equal(read.status, 0);
});

test('the guard hook fails closed on a tool call it cannot read', () => {
  const project = repoOnMain(true);
  const result = spawnSync('python3', [join(root, 'scripts', 'protect-main.py')], {
    input: 'not json',
    env: { ...process.env, CLAUDE_PROJECT_DIR: project },
    encoding: 'utf8',
  });
  assert.equal(result.status, 2);
});

test('the guard hook does nothing in a project that has not been set up', () => {
  const project = repoOnMain(false);
  const edit = runHook(project, { tool_name: 'Write', tool_input: { file_path: join(project, 'a.txt') } });
  assert.equal(edit.status, 0);
});
