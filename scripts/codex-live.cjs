const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const {createHash,randomBytes}=require('node:crypto');
const {list,render}=require('./codex-board.cjs');

function fingerprint(home) {
  const claude=require('./claude-import.cjs');
  const {indexedThreads}=require('./codex-state.cjs');
  const files=[...list(path.join(home,'sessions')),...list(path.join(home,'archived_sessions')),
    ...indexedThreads(home).map(t=>t.file).filter(Boolean),
    path.join(home,'session_index.jsonl'),path.join(home,'ponytail-claude-import'),
    path.join(home,'state_5.sqlite'),path.join(home,'state_5.sqlite-wal'),
    ...(claude.enabled(home) ? claude.files() : [])].sort();
  const hash=createHash('sha256');
  for(const file of files) {
    try { const s=fs.statSync(file); hash.update(file+':'+s.size+':'+s.mtimeMs+'\n'); } catch {}
  }
  return hash.digest('hex');
}
function livePage(html, revision) {
  const script=`<script>
  (function(){
    var revision=${JSON.stringify(revision)}, busy=false;
    var status=document.createElement('small');
    status.style.cssText='position:fixed;bottom:8px;right:12px;z-index:100;background:#222;color:#fff;padding:5px 9px;border-radius:6px';
    status.textContent='Live refresh on'; document.body.appendChild(status);
    async function check(){
      if(busy) return; busy=true;
      try {
        var r=await fetch('/revision',{cache:'no-store'});
        if(!r.ok) throw new Error('offline');
        var next=await r.text();
        if(next!==revision){ if(window.ponytailSaveView) window.ponytailSaveView(); location.reload(); return; }
        status.textContent='Live refresh on';
      } catch(e){ status.textContent='Live refresh disconnected · retrying'; }
      finally { busy=false; }
    }
    setInterval(check,10000);
    document.addEventListener('visibilitychange',function(){if(!document.hidden) check()});
  })();
  </script>`;
  return html.replace('</body>',script+'</body>');
}
function createLiveServer(home, shutdownToken) {
  const cache=new Map();
  let revision='', page='', pending;
  async function refresh() {
    if(pending) return pending;
    pending=(async()=>{
      const next=fingerprint(home);
      if(next===revision) return;
      const html=await render(home,cache);
      page=livePage(html,next);
      revision=next;
    })();
    try { await pending; } finally { pending=null; }
  }
  const server=http.createServer((req,res)=>{
    if(!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(req.headers.host || '')) {res.writeHead(403).end();return;}
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    if(req.url==='/shutdown' && req.method==='POST') {
      if(!shutdownToken || req.headers.origin || req.headers.authorization!=='Bearer '+shutdownToken) {
        res.writeHead(403).end();return;
      }
      res.setHeader('Connection','close');
      res.once('finish',()=>{ server.close(); server.closeIdleConnections?.(); });
      res.writeHead(200).end('Stopping');
      return;
    }
    if(req.method!=='GET') {res.writeHead(405).end();return;}
    if(!page) {res.writeHead(503).end('Loading');return;}
    if(req.url==='/revision') {res.writeHead(200,{'Content-Type':'text/plain'}).end(revision);return;}
    if(req.url==='/') {res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(page);return;}
    res.writeHead(404).end();
  });
  let timer;
  server.on('close',()=>clearInterval(timer));
  async function start(port=4173) {
    await refresh();
    await new Promise((resolve,reject)=>{
      const onError=e=>reject(e);
      server.once('error',onError);
      server.listen(port,'127.0.0.1',()=>{server.removeListener('error',onError);resolve();});
    });
    timer=setInterval(()=>refresh().catch(e=>console.error('Refresh failed:',e.message)),15000);
    timer.unref();
    return server.address().port;
  }
  return {server,start,refresh};
}
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function readInstance(file) {
  try { return JSON.parse(fs.readFileSync(file,'utf8')); } catch { return null; }
}
function releaseInstance(file, token) {
  if(readInstance(file)?.token===token) {
    try { fs.unlinkSync(file); } catch {}
  }
}
// Only stop a server that proves possession of this Codex home's private token.
async function claimInstance(home) {
  fs.mkdirSync(home,{recursive:true});
  const file=path.join(home,'ponytail-board-server.json');
  const token=randomBytes(32).toString('hex');
  for(let attempt=0;attempt<120;attempt++) {
    try {
      const fd=fs.openSync(file,'wx',0o600);
      try { fs.writeFileSync(fd,JSON.stringify({pid:process.pid,token,port:0})); }
      finally { fs.closeSync(fd); }
      return {file,token};
    } catch(e) { if(e.code!=='EEXIST') throw e; }
    const old=readInstance(file);
    if(old?.token && Number.isInteger(old.pid) && old.pid>0) {
      let alive=true;
      try { process.kill(old.pid,0); } catch(e) { if(e.code==='ESRCH') alive=false; }
      if(!alive) { releaseInstance(file,old.token); continue; }
      if(Number.isInteger(old.port) && old.port>0 && old.port<=65535) {
        try {
          await fetch('http://127.0.0.1:'+old.port+'/shutdown',{
            method:'POST',headers:{Authorization:'Bearer '+old.token},signal:AbortSignal.timeout(2000)
          });
        } catch {}
      }
    }
    await sleep(100);
  }
  throw new Error('The previous Ponytail board did not stop. Close it with Ctrl+C and try again.');
}
async function startAvailable(live, port) {
  for(let offset=0;offset<10 && port+offset<=65535;offset++) {
    try { return await live.start(port+offset); }
    catch(e) { if(e.code!=='EADDRINUSE') throw e; }
  }
  throw new Error('No available port near '+port+'. Try a different port, e.g. node scripts/codex-live.cjs 4300.');
}
module.exports={fingerprint,livePage,createLiveServer,startAvailable,claimInstance};
if(require.main===module) {
  const home=process.env.CODEX_HOME || path.join(os.homedir(),'.codex');
  const port=Number(process.argv[2] || 4173);
  if(!Number.isInteger(port) || port<0 || port>65535) {console.error('Invalid port');process.exitCode=1;}
  else (async()=>{
    const instance=await claimInstance(home);
    const cleanup=()=>releaseInstance(instance.file,instance.token);
    process.once('exit',cleanup);
    const live=createLiveServer(home,instance.token);
    for(const signal of ['SIGINT','SIGTERM']) process.once(signal,()=>{
      live.server.close(()=>process.exit(0));
      live.server.closeIdleConnections?.();
      setTimeout(()=>process.exit(0),2000).unref();
    });
    const p=await startAvailable(live,port);
    fs.writeFileSync(instance.file,JSON.stringify({pid:process.pid,token:instance.token,port:p}),{mode:0o600});
    return p;
  })().then(p=>{
    if(p!==port) console.log('Port '+port+' is occupied; using '+p+' instead.');
    console.log('Ponytail live board: http://127.0.0.1:'+p+'/');
  })
    .catch(e=>{console.error(e.message);process.exitCode=1;});
}
