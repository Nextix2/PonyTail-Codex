const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

test('Codex skill invocation switches mode through the hook', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pt-mode-'));
  try {
    const result = spawnSync(process.execPath, [path.join(__dirname, '../hooks/ponytail-mode-tracker.js')], {
      input: JSON.stringify({prompt: '$ponytail-codex:ponytail ultra'}),
      encoding: 'utf8',
      env: {...process.env, PLUGIN_DATA: dir, CLAUDE_PROJECT_DIR: ''}
    });
    assert.equal(result.status, 0);
    assert.equal(fs.readFileSync(path.join(dir, '.ponytail-active'), 'utf8'), 'ultra');
    assert.match(JSON.parse(result.stdout).hookSpecificOutput.additionalContext, /PONYTAIL MODE CHANGED/);
  } finally { fs.rmSync(dir, {recursive: true, force: true}); }
});
