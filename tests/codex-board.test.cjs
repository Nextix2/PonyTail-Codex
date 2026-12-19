const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {readSession,generate}=require('../scripts/codex-board.cjs');
test('Codex session metrics render in the upstream board',async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pt-codex-'));
  try {
    fs.mkdirSync(path.join(dir,'sessions'));
    const f=path.join(dir,'sessions','one.jsonl');
    fs.writeFileSync(f,[
      {type:'session_meta',payload:{id:'test-id',timestamp:'2026-01-01T00:00:00Z',cwd:'<unsafe>'}},
      {type:'turn_context',payload:{model:'gpt-test'}},
      {type:'event_msg',payload:{type:'task_started'}},
      {type:'event_msg',payload:{type:'token_count',info:{total_token_usage:{total_tokens:42}}}}
    ].map(JSON.stringify).join('\n'));
    const row=await readSession(f);
    assert.equal(row.tokens,42);
    assert.equal(row.turns,1);
    assert.equal(row.cost,null);
    const out=path.join(dir,'board.html');
    await generate(dir,out);
    const html=fs.readFileSync(out,'utf8');
    assert.match(html,/board-data/);
    assert.match(html,/gpt-test/);
    assert.doesNotMatch(html,/<unsafe>/);
    const data=JSON.parse(html.match(/<script type="application\/json" id="board-data">([\s\S]*?)<\/script>/)[1]);
    const {navigation}=await import('../hooks/band/navigation.mjs');
    const tree=navigation(data.tasks);
    assert.equal(tree.home.rows.length,1);
    assert.equal(tree.projects[0].label,'<unsafe>');
  } finally { fs.rmSync(dir,{recursive:true,force:true}); }
});
