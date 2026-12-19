const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const readline=require('node:readline');
const {createHash}=require('node:crypto');
const {list}=require('./codex-board.cjs');
const flag=home=>path.join(home,'ponytail-claude-import');
function enabled(home) {
  try { return fs.readFileSync(flag(home),'utf8').trim()==='on'; } catch { return false; }
}
function setImport(home,on) {
  fs.mkdirSync(home,{recursive:true});
  fs.writeFileSync(flag(home),on?'on':'off',{mode:0o600});
}
function files() {
  const root=process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(),'.claude');
  return list(path.join(root,'projects')).filter(f=>!/[\\/]subagents[\\/]/i.test(f));
}
async function readClaude(file) {
  let id='',project='',started='',name='',model='',tokens=0,turns=0;
  const seen=new Set();
  const lines=readline.createInterface({input:fs.createReadStream(file),crlfDelay:Infinity});
  for await(const line of lines) {
    let e; try { e=JSON.parse(line); } catch { continue; }
    if(e.isSidechain) continue;
    if(!id && e.sessionId) {id=e.sessionId;project=e.cwd || '';started=e.timestamp || '';name=e.slug || '';}
    if(e.type==='user' && !e.message?.content?.some?.(c=>c.type==='tool_result')) turns++;
    const m=e.message, u=m?.usage;
    if(e.type==='assistant' && u && m.id && !seen.has(m.id)) {
      seen.add(m.id); model=m.model || model;
      tokens+=(u.input_tokens || 0)+(u.cache_creation_input_tokens || 0)+(u.cache_read_input_tokens || 0)+(u.output_tokens || 0);
    }
  }
  if(!id || !Number.isFinite(Date.parse(started))) return null;
  return {key:'claude:'+id,started,project:project || 'Unknown',name:'Claude · '+(name || id),model,
    turns,tokens,agentMinutes:0,cost:null,reuse:null,tests:'',level:''};
}
module.exports={enabled,setImport,files,readClaude};
if(require.main===module) {
  const home=process.env.CODEX_HOME || path.join(os.homedir(),'.codex');
  const action=process.argv[2] || 'status';
  if(action==='on' || action==='off') setImport(home,action==='on');
  else if(action!=='status') {console.error('Expected on, off or status');process.exitCode=1;}
  console.log('Claude import: '+(enabled(home)?'on':'off'));
}
