const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
test('portable manifest and command skills are packaged together',()=>{
  const root=path.join(__dirname,'..');
  const manifest=JSON.parse(fs.readFileSync(path.join(root,'plugin.json'),'utf8'));
  assert.equal(manifest.name,'ponytail-codex');
  assert.ok(fs.existsSync(path.join(root,manifest.extensions['com.openai'].hooks)));
  const router=fs.readFileSync(path.join(root,'skills/ponytail-command/SKILL.md'),'utf8');
  for(const name of ['ponytail','ponytail-review','ponytail-audit','ponytail-debt','ponytail-gain','ponytail-help','ponytail-task-to-pr','ponytail-board']) {
    assert.ok(fs.existsSync(path.join(root,'skills',name,'SKILL.md')));
    assert.ok(router.includes(name) || name==='ponytail-board');
  }
});
