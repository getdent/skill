import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';

const rootDir = resolve(import.meta.dirname, '..');

function run(script, env) {
  return spawnSync(process.execPath, [join(rootDir, 'scripts', script)], {
    cwd: rootDir,
    env: { ...process.env, ...env },
    encoding: 'utf8',
  });
}

async function fixture(t, text) {
  const directory = await mkdtemp(join(tmpdir(), 'dent-catalog-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  await writeFile(join(directory, 'starter.md'), text);
  return directory;
}

test('design guard rejects unknown element keys', async t => {
  const directory = await fixture(t, '```json\n{"version":1,"elements":[{"key":"x","type":"section","classes":[]}]}\n```');
  const result = run('check-design-starters.js', { DENT_DESIGN_SKILL_DIR: directory });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /unknown key "classes"/);
});

test('design guard rejects a form without an id', async t => {
  const directory = await fixture(t, '```json\n{"version":1,"elements":[{"key":"form","type":"form"}]}\n```');
  const result = run('check-design-starters.js', { DENT_DESIGN_SKILL_DIR: directory });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /form has no id/);
});

test('design guard rejects unknown behavior inputs', async t => {
  const directory = await fixture(t, '```json\n{"version":1,"elements":[{"key":"form","type":"form","id":"x","behaviors":[{"behavior":"optin","config":{"firstName":"name"}}]}]}\n```');
  const result = run('check-design-starters.js', { DENT_DESIGN_SKILL_DIR: directory });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /behavior "optin" has no input "firstName"/);
});

test('design guard rejects non-list behaviors', async t => {
  const directory = await fixture(t, '```json\n{"version":1,"elements":[{"key":"form","type":"form","id":"x","behaviors":{}}]}\n```');
  const result = run('check-design-starters.js', { DENT_DESIGN_SKILL_DIR: directory });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /behaviors must be a list/);
});

test('design guard rejects an svg without its SVG tree tag', async t => {
  const directory = await fixture(t, '```json\n{"version":1,"elements":[{"key":"icon","type":"svg"}]}\n```');
  const result = run('check-design-starters.js', { DENT_DESIGN_SKILL_DIR: directory });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /svg needs config.tree.tag "svg"/);
});

test('design guard rejects a checkout without checkout-submit', async t => {
  const design = { version: 1, elements: [{ key: 'checkout', type: 'checkout', behaviors: [{ behavior: 'checkout', config: { gateway: 'x' } }], children: [{ key: 'payment', type: 'checkout-payment' }, { key: 'email', type: 'text-input', config: { kind: 'email', binding: 'billing.email' } }, { key: 'first', type: 'text-input', config: { kind: 'text', binding: 'billing.first_name' } }, { key: 'last', type: 'text-input', config: { kind: 'text', binding: 'billing.last_name' } }] }] };
  const directory = await fixture(t, `\`\`\`json\n${JSON.stringify(design)}\n\`\`\``);
  const result = run('check-design-starters.js', { DENT_DESIGN_SKILL_DIR: directory });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /checkout has no checkout-submit descendant/);
});

test('design guard ignores non-starter JSON blocks', async t => {
  const directory = await fixture(t, '```json\n{"version":2,"elements":[]}\n```\n```json\nnot json\n```');
  const result = run('check-design-starters.js', { DENT_DESIGN_SKILL_DIR: directory });
  assert.equal(result.status, 0, result.stderr);
});

test('plugin version guard passes for the packaged plugin', () => {
  const result = run('check-plugin.js', {});
  assert.equal(result.status, 0, result.stderr);
});

test('plugin version guard fails on a drifted manifest', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'dent-plugin-check-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  await mkdir(join(directory, 'skills', 'dent'), { recursive: true });
  await mkdir(join(directory, '.claude-plugin'), { recursive: true });
  await mkdir(join(directory, '.codex-plugin'), { recursive: true });
  await mkdir(join(directory, '.cursor-plugin'), { recursive: true });
  await mkdir(join(directory, '.agents', 'plugins'), { recursive: true });
  await writeFile(join(directory, 'package.json'), JSON.stringify({ version: '0.2.0' }));
  await writeFile(join(directory, 'skills', 'dent', '.dent-skill.json'), JSON.stringify({ version: '0.2.0' }));
  await writeFile(join(directory, 'plugin.json'), JSON.stringify({ version: '0.2.0' }));
  await writeFile(join(directory, '.claude-plugin', 'plugin.json'), JSON.stringify({ version: '0.2.0' }));
  await writeFile(join(directory, '.claude-plugin', 'marketplace.json'), JSON.stringify({ version: '0.2.0', plugins: [{ name: 'dent', version: '0.2.0' }], metadata: { version: '0.2.0' } }));
  await writeFile(join(directory, '.codex-plugin', 'plugin.json'), JSON.stringify({ version: '0.1.9' }));
  await writeFile(join(directory, '.cursor-plugin', 'plugin.json'), JSON.stringify({ version: '0.2.0' }));
  await writeFile(join(directory, '.agents', 'plugins', 'marketplace.json'), JSON.stringify({ version: '0.2.0', plugins: [{ name: 'dent', version: '0.2.0' }] }));

  const result = run('check-plugin.js', { DENT_CHECK_ROOT: directory });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Plugin version mismatch: \.codex-plugin\/plugin\.json: expected 0\.2\.0, found 0\.1\.9/);
});

test('release archives pass unzip integrity checks', () => {
  for (const archive of ['dist/web/dent.skill', 'dist/openai/dent-plugin.zip']) {
    const result = spawnSync('unzip', ['-t', join(rootDir, archive)], { encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
  }
  const web = spawnSync('unzip', ['-l', join(rootDir, 'dist/web/dent.skill')], { encoding: 'utf8' });
  const plugin = spawnSync('unzip', ['-l', join(rootDir, 'dist/openai/dent-plugin.zip')], { encoding: 'utf8' });
  assert.match(web.stdout, /dent\/SKILL\.md/);
  assert.match(plugin.stdout, /plugin\.json/);
  assert.match(plugin.stdout, /skills\/dent\/SKILL\.md/);
});

test('guards pass against the repository', () => {
  for (const script of ['check-design-starters.js', 'check-plugin.js']) {
    const result = run(script, {});
    assert.equal(result.status, 0, result.stderr);
  }
});
