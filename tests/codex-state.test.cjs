const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {DatabaseSync}=require('node:sqlite');
const {normalize,threads,matchProject}=require('../scripts/codex-state.cjs');
test('current thread directory overrides an old rollout directory',()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pt-state-'));
  try {
    const db=new DatabaseSync(path.join(dir,'state_5.sqlite'));
    db.exec('CREATE TABLE threads(id TEXT,cwd TEXT,name TEXT,attached_thread_parent_id TEXT,project_id TEXT); CREATE TABLE project_roots(project_id TEXT,path TEXT,position INTEGER);');
    db.prepare('INSERT INTO threads VALUES(?,?,?,?,?)').run('id','C:/Users/test/QQ','Chat',null,null);
    db.close();
    assert.equal(threads(dir).get('id').project,normalize('C:/Users/test/QQ'));
    assert.equal(normalize('/home/test'),'/home/test');
  } finally {fs.rmSync(dir,{recursive:true,force:true});}
});
test('registered projects match moved folders only when the name is unique',async()=>{
  const registered=[{name:'QQ',root:'C:\\CodexProjects\\QQ'},{name:'Others',root:'C:\\CodexProjects\\Others'}];
  assert.equal(matchProject('C:\\OneDrive\\ChatGPT\\QQ',registered).root,registered[0].root);
  assert.equal(matchProject('C:\\OneDrive\\ChatGPT\\QQ',[...registered,{name:'QQ',root:'D:\\QQ'}]),null);
  const {navigation}=await import('../hooks/band/navigation.mjs');
  const tree=navigation([],registered);
  assert.deepEqual(tree.projects.map(p=>p.displayName),['QQ','Others']);
});
