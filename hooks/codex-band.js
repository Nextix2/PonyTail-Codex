const fs=require('node:fs');
const path=require('node:path');
function flag(dir) { return path.join(dir,'codex-band'); }
function enabled(dir) {
  try { return fs.readFileSync(flag(dir),'utf8').trim()==='on'; } catch { return false; }
}
function setBand(dir,action) {
  if(!['on','off','toggle'].includes(action)) throw new Error('Expected on, off or toggle');
  const show=action==='toggle' ? !enabled(dir) : action==='on';
  fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(flag(dir),show ? 'on' : 'off',{mode:0o600});
  return show;
}
module.exports={enabled,setBand};
