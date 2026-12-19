const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const claude=require('../scripts/claude-import.cjs');
const {render}=require('../scripts/codex-board.cjs');
test('band alias toggles the Codex response footer',()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pt-band-'));
  try {
    const r=spawnSync(process.execPath,[path.join(__dirname,'../hooks/ponytail-mode-tracker.js')],{
      input:JSON.stringify({prompt:'$ponytail-codex:ponytail-band on'}),encoding:'utf8',
      env:{...process.env,PLUGIN_DATA:dir,CLAUDE_PROJECT_DIR:''}
    });
    assert.equal(r.status,0);
    assert.match(JSON.parse(r.stdout).hookSpecificOutput.additionalContext,/footer on/);
    assert.match(fs.readFileSync(path.join(dir,'codex-band'),'utf8'),/on/);
  } finally {fs.rmSync(dir,{recursive:true,force:true});}
});
test('Claude import is opt-in and appears in the board',async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pt-import-'));
  const old=process.env.CLAUDE_CONFIG_DIR;
  process.env.CLAUDE_CONFIG_DIR=path.join(dir,'claude');
  try {
    const projects=path.join(process.env.CLAUDE_CONFIG_DIR,'projects','demo');
    fs.mkdirSync(projects,{recursive:true});
    fs.writeFileSync(path.join(projects,'a.jsonl'),JSON.stringify({
      type:'assistant',sessionId:'abc',cwd:'demo',timestamp:'2026-01-01T00:00:00Z',
      message:{id:'m1',model:'claude-test',usage:{input_tokens:10,output_tokens:5}}
    }));
    assert.doesNotMatch(await render(dir),/claude:abc/);
    claude.setImport(dir,true);
    const html=await render(dir);
    assert.match(html,/claude:abc/);
    assert.match(html,/"tokens":15/);
    claude.setImport(dir,false);
    assert.doesNotMatch(await render(dir),/claude:abc/);
  } finally {
    if(old===undefined) delete process.env.CLAUDE_CONFIG_DIR; else process.env.CLAUDE_CONFIG_DIR=old;
    fs.rmSync(dir,{recursive:true,force:true});
  }
});
