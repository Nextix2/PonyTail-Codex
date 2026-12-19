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
module.exports={normalize,threads};
