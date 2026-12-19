const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {readSession,generate}=require('../scripts/codex-board.cjs');

test('uses the event timestamp and recovers indexed threads without rollouts',async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pt-index-'));
  try {
    fs.mkdirSync(path.join(dir,'sessions'));
    const file=path.join(dir,'sessions','a.jsonl');
    fs.writeFileSync(file,[
      {timestamp:'2026-01-02T00:00:00Z',type:'session_meta',payload:{id:'present'}},
      {timestamp:'2026-01-05T00:00:00Z',type:'event_msg',payload:{type:'task_started'}}
    ].map(JSON.stringify).join('\n'));
    const resumed=await readSession(file);
    assert.equal(resumed.started,'2026-01-02T00:00:00Z');
    assert.equal(resumed.activity,'2026-01-05T00:00:00.000Z');
    const {DatabaseSync}=require('node:sqlite');
    const db=new DatabaseSync(path.join(dir,'state_5.sqlite'));
    db.exec("CREATE TABLE threads (id TEXT, rollout_path TEXT, cwd TEXT, name TEXT, thread_source TEXT, created_at INTEGER)");
    db.prepare("INSERT INTO threads VALUES (?,?,?,?,?,?)").run('missing','missing.jsonl','Example','Recovered','user',1767312000);
    db.close();
    const diagnostics={};
    const html=await require('../scripts/codex-board.cjs').render(dir,new Map(),diagnostics);
    assert.equal(diagnostics.indexedOnly,1);
    assert.equal(diagnostics.accepted,1);
    assert.match(html,/Recovered/);
    assert.match(html,/usageUnavailable/);
  } finally { fs.rmSync(dir,{recursive:true,force:true}); }
});

test('retains priced usage across model changes and groups it by usage day',async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pt-cost-'));
  try {
    const file=path.join(dir,'session.jsonl');
    const usage=(timestamp,input,output)=>({timestamp,type:'event_msg',payload:{type:'token_count',
      info:{total_token_usage:{input_tokens:input,output_tokens:output,total_tokens:input+output}}}});
    fs.writeFileSync(file,[
      {type:'session_meta',payload:{id:'test',timestamp:'2026-01-01T00:00:00Z'}},
      {type:'turn_context',payload:{model:'unknown'}},usage('2026-01-01T01:00:00Z',100,10),
      {type:'turn_context',payload:{model:'gpt-6-sol'}},usage('2026-01-02T01:00:00Z',1100,110)
    ].map(JSON.stringify).join('\n'));
    const row=await readSession(file);
    assert.equal(row.costPartial,true);
    assert.ok(Math.abs(row.cost-0.003)<1e-10);
    assert.deepEqual(row.costDays['2026-01-01'],{cost:null,unpriced:true});
    assert.equal(row.costDays['2026-01-02'].cost,row.cost);
  } finally { fs.rmSync(dir,{recursive:true,force:true}); }
});

test('uses indexed model when a rollout lacks turn context and reports unpriced models',async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pt-model-'));
  try {
    const file=path.join(dir,'session.jsonl');
    fs.writeFileSync(file,[
      {type:'session_meta',payload:{id:'test',timestamp:'2026-01-01T00:00:00Z'}},
      {type:'event_msg',payload:{type:'token_count',info:{total_token_usage:{input_tokens:1000000,output_tokens:0,total_tokens:1000000}}}}
    ].map(JSON.stringify).join('\n'));
    assert.equal((await readSession(file,'gpt-5.3-codex')).cost,1.75);
    const unknown=await readSession(file,'unpriced-model');
    assert.equal(unknown.cost,null);
    assert.deepEqual(unknown.unpricedModels,['unpriced-model']);
  } finally { fs.rmSync(dir,{recursive:true,force:true}); }
});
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
    assert.match(html,/measured in Codex/);
    assert.match(html,/github.com\/Nextix2\/PonyTail-Codex/);
    assert.match(html,/gpt-test/);
    assert.doesNotMatch(html,/<unsafe>/);
    const data=JSON.parse(html.match(/<script type="application\/json" id="board-data">([\s\S]*?)<\/script>/)[1]);
    const {navigation}=await import('../hooks/band/navigation.mjs');
    const tree=navigation(data.tasks);
    assert.equal(tree.home.rows.length,1);
    assert.equal(tree.projects[0].label,'<unsafe>');
  } finally { fs.rmSync(dir,{recursive:true,force:true}); }
});
