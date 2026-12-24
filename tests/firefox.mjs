import {spawn} from 'node:child_process'; import {mkdtempSync,writeFileSync} from 'node:fs';
const dir=mkdtempSync(process.cwd()+'/prof-ff'), U='11111111-2222-4333-8444-555555555555', X='moz-extension://'+U+'/', sleep=ms=>new Promise(r=>setTimeout(r,ms));
writeFileSync(dir+'/user.js',Object.entries({'extensions.webextensions.uuids':JSON.stringify({'tab-sorter@ericxu1070':U}),'network.proxy.type':1,'network.proxy.http':'127.0.0.1','network.proxy.http_port':9,'network.proxy.ssl':'127.0.0.1','network.proxy.ssl_port':9,'browser.tabs.groups.enabled':true,'datareporting.policy.dataSubmissionEnabled':false,'browser.shell.checkDefaultBrowser':false,'app.update.enabled':false}).map(([k,v])=>`user_pref(${JSON.stringify(k)}, ${JSON.stringify(v)});`).join('\n'));
const p=spawn(process.env.FIREFOX??'/usr/bin/firefox',['--headless','--no-remote','--profile',dir,'--remote-debugging-port','9397','--remote-allow-system-access','about:blank'],{stdio:'ignore',env:{...process.env,MOZ_REMOTE_ALLOW_SYSTEM_ACCESS:'1'}});
const ok=(n,c)=>console.log(c?'PASS':'FAIL',n);
try{let ws;for(let i=0;i<40&&!ws;i++){await sleep(400);ws=await new Promise(r=>{const w=new WebSocket('ws://127.0.0.1:9397/session');w.onopen=()=>r(w);w.onerror=()=>r()})}
 let n=0;const wait={};ws.onmessage=m=>{const d=JSON.parse(m.data);wait[d.id]?.(d)};
 const c=(method,params={})=>new Promise(r=>{const id=++n;wait[id]=r;ws.send(JSON.stringify({id,method,params}))});
 await c('session.new',{capabilities:{}});
 const ins=await c('webExtension.install',{extensionData:{type:'path',path:process.env.EXT??new URL('../extension',import.meta.url).pathname}}); console.log('install',JSON.stringify(ins.result??ins.message)); await sleep(1800);
 const ctx=async()=>(await c('browsingContext.getTree')).result.contexts; let w=(await ctx()).find(x=>x.url.endsWith('/welcome.html')); ok('setup opens on install',!!w);
 if(!w){const t=await c('browsingContext.create',{type:'tab'});await c('browsingContext.navigate',{context:t.result.context,url:X+'welcome.html',wait:'complete'});w={context:t.result.context}}
 const ev=async(e,context=w.context)=>{const r=await c('script.evaluate',{expression:`(async()=>JSON.stringify(await (${e})))()`,target:{context},awaitPromise:true});if(r.error||r.result.type==='exception')console.log('ERR',JSON.stringify(r).slice(0,400));return JSON.parse(r.result?.result?.value??'null')};
 const mk=u=>ev(`chrome.tabs.create({url:'${u}',active:false}).then(t=>t.id)`);
 const gs=()=>ev(`(async()=>{const g=await chrome.tabGroups.query({});return (await chrome.tabs.query({})).map(t=>[t.id,g.find(x=>x.id===t.groupId)?.title??'-',t.url])})()`); const at=(v,s)=>v.filter(t=>t[2].includes(s)).map(t=>t[1]).join();
 for(const u of ['http://school.instructure.com/1','http://classroom.google.com/2','http://finviz.com/1','http://chase.com/2'])await mk(u); await sleep(1500);
 ok('twelve profiles',(await ev(`document.querySelectorAll('.profile').length`))===12); ok('nothing moves before setup',(await gs()).every(t=>t[1]==='-'));
 await ev(`(document.querySelector('.profile').click(),$('go').click(),new Promise(r=>setTimeout(()=>r(1),1800)))`); let v=await gs(); console.log(JSON.stringify(v.map(t=>t.slice(1))));
 ok('setup sorts open tabs',at(v,'school')==='School'&&at(v,'classroom')==='School'&&at(v,'finviz')==='Finance'&&at(v,'chase')==='Finance');
 await mk('http://tradingview.com/x'); await sleep(1300); ok('new tab joins its group',at(await gs(),'tradingview')==='Finance');
 await mk('http://newsite.example/1');await mk('http://newsite.example/2'); await sleep(1500); ok('repeat site gets a group',at(await gs(),'newsite')==='Newsite,Newsite');
 const id=await mk('http://recipes.example/1'); await sleep(3500); await ev(`chrome.tabGroups.query({title:'School'}).then(g=>chrome.tabs.group({groupId:g[0].id,tabIds:[${id}]}))`); await sleep(1300); ok('learns from a drag',(await ev(`chrome.storage.local.get('learned')`)).learned['recipes.example']?.title==='School');
 await ev(`chrome.runtime.sendMessage({rename:'Finance',title:'Money'})`); ok('rename',at(await gs(),'finviz')==='Money');
 const b=(await gs()).length; await ev(`chrome.runtime.sendMessage({remove:'Newsite',forget:true})`); v=await gs(); ok('delete keeps tabs',v.length===b&&at(v,'newsite')==='-,-');
 const undo=()=>ev(`chrome.storage.local.get({history:[]}).then(({history:[s]})=>chrome.runtime.sendMessage({undo:s.id}).then(()=>s.label))`), look=()=>ev(`(async()=>{const g=await chrome.tabGroups.query({});return JSON.stringify((await chrome.tabs.query({})).map(t=>{const x=g.find(x=>x.id===t.groupId);return [t.id,t.index,x?[x.title,x.color,x.collapsed]:0]}))})()`);
 const said=await undo(); ok('undo a delete',said==='Deleted Newsite'&&at(await gs(),'newsite')==='Newsite,Newsite');
 await ev(`chrome.tabGroups.query({title:'School'}).then(g=>chrome.tabGroups.update(g[0].id,{collapsed:true,color:'pink'}))`); await sleep(300);
 let was=await look(); await ev(`chrome.runtime.sendMessage({remove:'School',forget:true})`); const gone=await look(); await undo(); let now=await look(); if(now!==was)console.log(was,'\n',now); ok('undo brings a folded group back exactly',gone!==was&&now===was);
 was=await look(); await ev(`chrome.runtime.sendMessage({setup:['Docs']})`); await undo(); now=await look(); if(now!==was)console.log(was,'\n',now); ok('undo a new setup',now===was);
 await sleep(1200); await ev(`chrome.tabs.query({}).then(ts=>chrome.tabs.ungroup(ts.filter(t=>t.url.includes('newsite')).map(t=>t.id)))`); await sleep(1500); ok('ungrouping by hand is a step',await undo()==='Ungrouped Newsite'&&at(await gs(),'newsite')==='Newsite,Newsite');
 await sleep(1700); await ev(`chrome.tabGroups.query({title:'Newsite'}).then(g=>chrome.tabGroups.update(g[0].id,{title:'Fresh'}))`); await sleep(2300); await mk('http://newsite.example/3'); await sleep(1300); ok('a rename in the browser sticks',at(await gs(),'newsite')==='Fresh,Fresh,Fresh');
 const pt=await c('browsingContext.create',{type:'tab'}); await c('browsingContext.navigate',{context:pt.result.context,url:X+'popup.html',wait:'complete'}); await sleep(500); ok('popup draws',(await ev(`document.querySelectorAll('#groups .chip').length`,pt.result.context))>5);
 await ev(`$('advanced').open=true,$('request').click()`,pt.result.context); await sleep(900); const form=(await ev(`chrome.tabs.query({}).then(t=>t.map(t=>t.url).find(u=>u.includes('/issues/new')))`))??''; ok('support form names Firefox',/browser=Firefox\+\d/.test(form)&&form.includes('os=Linux'));
 // the extension updates: tab numbers stay, so undo still finds everything
 was=await look(); await ev(`chrome.runtime.sendMessage({rename:'Fresh',title:'Newer'})`); await sleep(1300); await c('webExtension.install',{extensionData:{type:'path',path:process.env.EXT??new URL('../extension',import.meta.url).pathname}}); await sleep(1800);
 const ut=(await c('browsingContext.create',{type:'tab'})).result.context; await c('browsingContext.navigate',{context:ut,url:X+'popup.html',wait:'complete'}); await sleep(700);
 const words=await ev(`chrome.storage.local.get('history').then(({history:[s]})=>chrome.runtime.sendMessage({undo:s.id}))`,ut); v=JSON.parse(await ev(`(async()=>{const g=await chrome.tabGroups.query({});return JSON.stringify((await chrome.tabs.query({})).map(t=>[t.id,g.find(x=>x.id===t.groupId)?.title??'-',t.url]))})()`,ut)); if(words!=='Undone.')console.log(words);
 ok('undo after an update',words==='Undone.'&&at(v,'newsite')==='Fresh,Fresh,Fresh');
}catch(e){console.log('FAIL',e.message)}finally{p.kill()}
