// Shared by the newer sets: a throwaway Chromium with the extension, and waiting for a result instead of a fixed time.
import {spawn} from 'node:child_process'; import {mkdtempSync} from 'node:fs';
export const EXT=process.env.EXT??new URL('../extension',import.meta.url).pathname, sleep=ms=>new Promise(r=>setTimeout(r,ms));
export const ok=(n,c)=>console.log(c?'PASS':'FAIL',n);
export const until=async(f,ms=7000)=>{for(const end=Date.now()+ms;;await sleep(80)){let v;try{v=await f()}catch{}if(v||Date.now()>end)return v}};
export async function browser(port,{ext=EXT,setup=true,hosts='',dir:kept,args=[]}={}){
 const dir=kept??mkdtempSync(process.cwd()+'/prof-'), p=spawn(process.env.CHROMIUM??'/usr/lib/chromium/chromium',['--headless=new','--user-data-dir='+dir,'--remote-debugging-port='+port,'--disable-features=DisableLoadExtensionCommandLineSwitch','--load-extension='+ext,`--host-resolver-rules=${hosts}MAP * 127.0.0.1:9`,'--no-first-run',...args,...(kept?[]:['about:blank'])],{stdio:'ignore'});
 const list=async()=>(await fetch(`http://127.0.0.1:${port}/json`)).json();
 process.on('SIGTERM',()=>{p.kill();process.exit(1)});
 const open=async t=>{const ws=new WebSocket(t.webSocketDebuggerUrl);let n=0;const waits={};ws.onmessage=m=>{const d=JSON.parse(m.data);waits[d.id]?.(d)};
  if(!await Promise.race([new Promise(r=>{ws.onopen=()=>r(1);ws.onerror=()=>r()}),sleep(3000)]))return;
  const run=(e,ms=20000)=>new Promise(r=>{const id=++n;setTimeout(()=>r(),ms).unref();waits[id]=d=>{if(d.error||d.result.exceptionDetails)console.log('CDP',e.slice(0,80),JSON.stringify(d.error??d.result.exceptionDetails.exception?.description).slice(0,300));r(d.result?.result?.value)};ws.send(JSON.stringify({id,method:'Runtime.evaluate',params:{expression:e,awaitPromise:true,returnByValue:true,userGesture:true}}))});
  return await run('1',2000)&&run};
 // a worker that was just restarted may still be listed under its old, dead target: try again until one answers
 const connect=async find=>{const e=await until(async()=>{const t=(await list()).find(find);return t&&await open(t)},20000);if(!e)throw Error('no target '+find);return e};
 const worker=()=>connect(t=>t.url.endsWith('/sort.js')); let run=await worker(); const ev=(...a)=>run(...a); if(!kept)await until(async()=>(await list()).some(t=>t.url.endsWith('/welcome.html')),15000);
 const b={p,dir,list,connect,ev,
  // a new worker after the extension reloaded
  again:async()=>{run=await worker();await until(()=>run(`!!seen`));await b.idle()},
  // quit the way a person does, so the browser keeps the session
  quit:async()=>{const gone=new Promise(r=>p.once('exit',r));const {webSocketDebuggerUrl}=await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();const ws=new WebSocket(webSocketDebuggerUrl);ws.onopen=()=>ws.send(JSON.stringify({id:1,method:'Browser.close'}));await Promise.race([gone,sleep(8000).then(()=>p.kill())]);await gone},
  mk:url=>ev(`chrome.tabs.create({url:'${url}',active:false,index:99}).then(t=>t.id)`),
  // [title, address] of every tab, in strip order; '-' is loose
  tabs:()=>ev(`(async()=>{const g=await chrome.tabGroups.query({});return (await chrome.tabs.query({})).map(t=>[g.find(x=>x.id===t.groupId)?.title??'-',t.url||t.pendingUrl])})()`),
  at:async s=>(await b.tabs()).filter(t=>t[1].includes(s)).map(t=>t[0]).join(),
  is:(s,want)=>until(async()=>(await b.at(s))===want),
  prefs:()=>ev('chrome.storage.local.get()'), idle:async()=>{await ev('enqueue(undefined,()=>{})');await ev('enqueue(undefined,()=>{})')},
  page:async f=>{await ev(`chrome.tabs.create({url:chrome.runtime.getURL('${f}'),active:false}).then(()=>1)`);const o=await connect(t=>t.url.endsWith('/'+f));await until(()=>o(`document.readyState==='complete'&&typeof ready==='object'`));await sleep(150);return o},
  manage:async()=>{await fetch(`http://127.0.0.1:${port}/json/new?chrome://extensions`,{method:'PUT'});const x=await connect(t=>/^\w+:\/\/extensions/.test(t.url));await until(()=>x(`!!globalThis.chrome?.developerPrivate`));await x(`chrome.developerPrivate.updateProfileConfiguration({inDeveloperMode:true}).then(()=>1)`);await sleep(300);return x},
  // everything Undo has to bring back
  look:()=>ev(`(async()=>{const g=await chrome.tabGroups.query({});return JSON.stringify([(await chrome.tabs.query({})).map(t=>{const x=g.find(x=>x.id===t.groupId);return [t.id,t.windowId,t.index,x?[x.title,x.color,x.collapsed]:0]}),flat(prefs)])})()`),
 };
 if(setup)await ev(`(async()=>{for(const t of await chrome.tabs.query({}))if(/welcome/.test(t.url||t.pendingUrl))await chrome.tabs.remove(t.id);await chrome.storage.local.set({paused:false,groups:['School','Mail & Calendar','Docs','Reading','AI','Social','Entertainment','Finance']})})()`);
 return b}
