const fs=require('node:fs');
const path=require('node:path');
function normalize(dir) {
  if(!dir) return '';
  const clean=dir.replace(/^\\\\\?\\/, '');
  return /^[a-z]:[\\/]/i.test(clean) || clean.startsWith('\\\\')
    ? clean.replace(/\//g,'\\').replace(/\\+$/,'') : clean.replace(/\/+$/,'') || '/';
}
function threads(home) {
  const file=path.join(home,'state_5.sqlite');
  if(!fs.existsSync(file)) return new Map();
  let db;
  try {
    const {DatabaseSync}=require('node:sqlite');
    db=new DatabaseSync(file,{readOnly:true});
    const rows=db.prepare('SELECT t.id,t.cwd,t.name,t.attached_thread_parent_id, ' +
      '(SELECT r.path FROM project_roots r WHERE r.project_id=t.project_id ORDER BY r.position LIMIT 1) AS root FROM threads t').all();
    return new Map(rows.map(t=>[t.id,{project:normalize(t.root || t.cwd),title:t.name,parent:t.attached_thread_parent_id}]));
  } catch { return new Map(); }
  finally { if(db) db.close(); }
}
function projects(home) {
  const file=path.join(home,'state_5.sqlite');
  if(!fs.existsSync(file)) return [];
  let db;
  try {
    const {DatabaseSync}=require('node:sqlite');
    db=new DatabaseSync(file,{readOnly:true});
    return db.prepare('SELECT p.name,r.path FROM projects p JOIN project_roots r ON r.project_id=p.id ORDER BY p.position,r.position')
      .all().filter(p=>p.path).map(p=>({name:p.name,root:normalize(p.path)}));
  } catch { return []; }
  finally { if(db) db.close(); }
}
// The state database can retain user threads whose rollouts were moved or removed.
function indexedThreads(home) {
  const file=path.join(home,'state_5.sqlite');
  if(!fs.existsSync(file)) return [];
  let db;
  try {
    const {DatabaseSync}=require('node:sqlite');
    db=new DatabaseSync(file,{readOnly:true});
    return db.prepare('SELECT * FROM threads').all().filter(t=>t.thread_source==='user' || (!t.thread_source && t.has_user_event))
      .map(t=>({id:t.id, file:t.rollout_path, project:normalize(t.cwd), title:t.name || t.title,
        parent:t.attached_thread_parent_id, model:t.model,
        activity:Number(t.updated_at_ms) > 0 && Number(t.updated_at_ms) < 8640000000000000
          ? new Date(Number(t.updated_at_ms)).toISOString() : null,
        started:Number(t.created_at_ms) > 0 ? new Date(Number(t.created_at_ms)).toISOString()
          : Number(t.created_at) > 0 ? new Date(Number(t.created_at)*1000).toISOString() : null}));
  } catch { return []; }
  finally { if(db) db.close(); }
}
function matchProject(dir, registered) {
  const current=normalize(dir).toLowerCase();
  if(!current) return null;
  const exact=registered.filter(p=>current===p.root.toLowerCase() ||
    current.startsWith(p.root.toLowerCase()+(p.root.includes('\\') ? '\\' : '/')))
    .sort((a,b)=>b.root.length-a.root.length)[0];
  if(exact) return exact;
  const base=current.split(/[\\/]/).pop();
  const matches=registered.filter(p=>p.name.toLowerCase()===base);
  return matches.length===1 ? matches[0] : null;
}
module.exports={normalize,threads,projects,matchProject,indexedThreads};
