const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const readline = require('node:readline');
const { execFile } = require('node:child_process');
const { estimate } = require('./codex-pricing.cjs');

function list(dir) {
  let entries; try { entries = fs.readdirSync(dir, {withFileTypes:true}); } catch { return []; }
  return entries.flatMap(e => e.isDirectory() ? list(path.join(dir,e.name)) : e.name.endsWith('.jsonl') ? [path.join(dir,e.name)] : []);
}
async function readSession(file, fallbackModel = '') {
  let meta, activity, model = fallbackModel, tokens = 0, turns = 0, ms = 0, cost = 0, priced = false, unknown = false, previous = {}, usageEvents = 0;
  const unpricedModels = new Set();
  const costDays = {};
  const lines = readline.createInterface({input:fs.createReadStream(file),crlfDelay:Infinity});
  for await (const line of lines) {
    let e; try { e=JSON.parse(line); } catch { continue; }
    const p=e.payload || {};
    if((e.type==='event_msg' || e.type==='turn_context' || e.type==='response_item') && Number.isFinite(Date.parse(e.timestamp))) {
      const stamp=new Date(e.timestamp).toISOString();
      if(!activity || stamp>activity) activity=stamp;
    }
    if(e.type==='session_meta') meta={...p,timestamp:p.timestamp || e.timestamp};
    if(e.type==='turn_context') model=p.model || model;
    if(e.type==='event_msg' && p.type==='task_started') turns++;
    if(e.type==='event_msg' && p.type==='task_complete') ms+=Number(p.duration_ms)||0;
    if(e.type==='event_msg' && p.type==='token_count' && p.info?.total_token_usage) {
      const total=p.info.total_token_usage;
      const reset=Number(total.total_tokens) < Number(previous.total_tokens);
      const delta={};
      for(const key of ['input_tokens','cached_input_tokens','cache_write_input_tokens','output_tokens']) {
        if(Number.isFinite(total[key])) delta[key]=Math.max(0,total[key]-(reset ? 0 : previous[key] || 0));
      }
      if((delta.input_tokens || 0) + (delta.output_tokens || 0) > 0) {
        usageEvents++;
        const last=p.info.last_token_usage;
        const long=last && last.input_tokens===delta.input_tokens && last.input_tokens>272000;
        const amount=estimate(model,delta,Boolean(long));
        const date=typeof e.timestamp==='string' && /^\d{4}-\d{2}-\d{2}/.test(e.timestamp) ? e.timestamp.slice(0,10) : meta?.timestamp?.slice(0,10);
        const bucket=date ? (costDays[date] ||= {cost:null,unpriced:false}) : null;
        if(amount===null) { unknown=true; unpricedModels.add(model || 'Unknown model'); if(bucket) bucket.unpriced=true; }
        else {
          cost+=amount; priced=true;
          if(bucket) bucket.cost=(bucket.cost || 0)+amount;
        }
      }
      previous=total;
      tokens=Math.max(tokens,Number(total.total_tokens)||0);
    }
  }
  if(!meta?.id || !Number.isFinite(Date.parse(meta.timestamp))) return null;
  return {key:meta.id,parent:meta.parent_thread_id || '',started:meta.timestamp,activity,project:meta.cwd || 'Unknown',name:meta.id,
    model, turns,tokens,agentMinutes:ms/60000,cost:priced ? cost : null,costPartial:unknown && priced,
    unpricedModels:[...unpricedModels],usageEvents,costDays,reuse:null,tests:'',level:''};
}
async function render(home, cache = new Map(), diagnostics) {
  const tasks=[];
  const present=new Set();
  const codexState=require('./codex-state.cjs');
  const indexed=codexState.indexedThreads(home);
  const fileKey=f=>process.platform==='win32' ? path.resolve(f).toLowerCase() : path.resolve(f);
  const modelsByFile=new Map(indexed.filter(t=>t.file && t.model).map(t=>[fileKey(t.file),t.model]));
  const files=new Set([...list(path.join(home,'sessions')), ...list(path.join(home,'archived_sessions'))]);
  for(const t of indexed) if(t.file && fs.existsSync(t.file)) files.add(path.resolve(t.file));
  let rejected=0, unreadable=0;
  for(const file of files) {
    try {
      present.add(file);
      const stat=fs.statSync(file), fallbackModel=modelsByFile.get(fileKey(file)) || '';
      const signature=stat.size+':'+stat.mtimeMs+':'+fallbackModel;
      let entry=cache.get(file);
      if(!entry || entry.signature!==signature) {
        entry={signature,task:await readSession(file,fallbackModel)};
        cache.set(file,entry);
      }
      if(entry.task) tasks.push(entry.task);
      else rejected++;
    } catch(e) { unreadable++; console.error('Skipped unreadable session:',e.message); }
  }
  const found=new Set(tasks.map(t=>t.key));
  let indexedOnly=0;
  for(const t of indexed) {
    if(found.has(t.id) || !t.id || !t.started) continue;
    indexedOnly++; found.add(t.id);
    tasks.push({key:t.id,parent:t.parent || '',started:t.started,activity:t.activity,project:t.project || 'Unknown',name:t.title || t.id,
      threadTitle:t.title,model:t.model || '',turns:0,tokens:0,agentMinutes:0,cost:null,usageUnavailable:true,
      reuse:null,tests:'',level:''});
  }
  if(diagnostics) {
    const unpricedModels=Object.create(null);
    for(const t of tasks) for(const m of t.unpricedModels || []) unpricedModels[m]=(unpricedModels[m] || 0)+1;
    Object.assign(diagnostics,{home,discovered:files.size,accepted:tasks.length-indexedOnly,
      rejected:rejected,unreadable,indexedOnly,unpricedModels,
      sessionsWithoutUsage:tasks.filter(t=>!t.usageEvents).length,
      reason:rejected ? 'Missing session id or valid timestamp' : null});
  }
  const claude=require('./claude-import.cjs');
  const state=codexState.threads(home), projects=codexState.projects(home);
  for(const task of tasks) {
    const current=state.get(task.key);
    if(current) {
      if(current.project) task.project=current.project;
      if(current.parent) task.parent=current.parent;
      if(current.title) task.threadTitle=current.title;
    }
    const project=codexState.matchProject(task.project,projects);
    if(project) task.project=project.root;
  }
  if(claude.enabled(home)) for(const file of claude.files()) {
    try {
      const key='claude:'+file, stat=fs.statSync(file), signature=stat.size+':'+stat.mtimeMs;
      present.add(key);
      let entry=cache.get(key);
      if(!entry || entry.signature!==signature) {
        entry={signature,task:await claude.readClaude(file)};
        cache.set(key,entry);
      }
      if(entry.task) tasks.push(entry.task);
    } catch(e) { console.error('Skipped unreadable Claude session:',e.message); }
  }
  for(const file of cache.keys()) if(!present.has(file)) cache.delete(file);
  const unique=new Map();
  for(const t of tasks) {
    const old=unique.get(t.key);
    if(!old || t.turns>old.turns || t.turns===old.turns && t.tokens>old.tokens) unique.set(t.key,t);
  }
  const {boardHtml}=await import('../hooks/band/board.ts');
  const titles=new Map();
  try {
    const index=await fs.promises.readFile(path.join(home,'session_index.jsonl'),'utf8');
    for(const line of index.split(/\r?\n/)) {
      try { const entry=JSON.parse(line); if(entry.id && entry.thread_name) titles.set(entry.id,entry.thread_name); } catch {}
    }
  } catch {}
  const metadata=Object.fromEntries([...unique.values()].map(t=>[t.key,{
    kind:t.parent ? 'child' : 'chat', parent:t.parent || undefined, title:t.threadTitle || titles.get(t.key) || t.name
  }]));
  let html=boardHtml([...unique.values()],Date.now(),JSON.stringify(metadata),projects)
    .replace('<p id="subtitle"></p>','<p id="subtitle"></p><small>Costs are estimated at standard API rates in USD. Subscription charges may differ. Unpriced models are excluded.</small>');
  if(!unique.size) html=html.replace('<p id="subtitle"></p>',
    '<p id="subtitle"></p><p>No Codex sessions were found. Run <code>node scripts/codex-board.cjs --diagnose</code> from the plugin directory to check the data location.</p>');
  return html;
}
async function generate(home, output) {
  const html=await render(home);
  fs.mkdirSync(path.dirname(output),{recursive:true});
  fs.writeFileSync(output,html,{mode:0o600});
  return output;
}
module.exports={list,readSession,render,generate};
if(require.main===module) (async()=>{
  const home=process.env.CODEX_HOME || path.join(os.homedir(),'.codex');
  if(process.argv[2]==='--diagnose') {
    const diagnostics={}; await render(home,new Map(),diagnostics);
    console.log(JSON.stringify(diagnostics,null,2)); return;
  }
  const output=path.resolve(process.argv[2] || path.join(home,'ponytail-board.html'));
  await generate(home,output);
  console.log(output);
  if(!process.argv[2]) {
    const [cmd,args]=process.platform==='win32' ? ['rundll32.exe',['url.dll,FileProtocolHandler',output]] :
      process.platform==='darwin' ? ['open',[output]] : ['xdg-open',[output]];
    execFile(cmd,args,e=>{if(e){console.error(e.message);process.exitCode=1;}});
  }
})().catch(e=>{console.error(e.message);process.exitCode=1;});
