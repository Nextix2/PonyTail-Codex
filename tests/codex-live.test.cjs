const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {createLiveServer,fingerprint,startAvailable}=require('../scripts/codex-live.cjs');

test('occupied ports fall back to an available loopback port',async()=>{
  const home=fs.mkdtempSync(path.join(os.tmpdir(),'pt-port-'));
  const first=createLiveServer(home), second=createLiveServer(home);
  try {
    const port=await first.start(0);
    const next=await startAvailable(second,port);
    assert.notEqual(next,port);
    assert.equal((await fetch('http://127.0.0.1:'+next+'/')).status,200);
  } finally {
    await Promise.all([first,second].filter(x=>x.server.listening).map(x=>new Promise(r=>x.server.close(r))));
    fs.rmSync(home,{recursive:true,force:true});
  }
});
test('live board detects session updates',async()=>{
  const home=fs.mkdtempSync(path.join(os.tmpdir(),'pt-live-'));
  const live=createLiveServer(home);
  try {
    const port=await live.start(0);
    const url='http://127.0.0.1:'+port;
    const before=await (await fetch(url+'/revision')).text();
    fs.mkdirSync(path.join(home,'sessions'));
    fs.writeFileSync(path.join(home,'sessions','a.jsonl'),JSON.stringify({
      type:'session_meta',payload:{id:'abc',timestamp:'2026-01-01T00:00:00Z',cwd:'project'}
    }));
    assert.notEqual(fingerprint(home),before);
    await live.refresh();
    assert.notEqual(await (await fetch(url+'/revision')).text(),before);
    assert.match(await (await fetch(url)).text(),/Live refresh on/);
  } finally {
    await new Promise(resolve=>live.server.close(resolve));
    fs.rmSync(home,{recursive:true,force:true});
  }
});
