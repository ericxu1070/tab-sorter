import {browser,ok,until,sleep} from './lib.mjs';
// Private windows: tabs are sorted by the rules there are, and nothing about them is kept anywhere.
let b;try{b=await browser(9391);const id=await b.ev('chrome.runtime.id'), x=await b.manage(); await x(`chrome.developerPrivate.updateExtensionConfiguration({extensionId:'${id}',incognitoAccess:true}).then(()=>1)`);await sleep(1200);
 const ev=await b.connect(t=>t.url.endsWith('/sort.js')); await ev('loaded.then(()=>1)');
 const w=await ev(`chrome.windows.create({incognito:true,url:'https://secretone.example/a'}).then(w=>w.id)`); ok('the extension runs in a private window',await until(()=>ev(`chrome.tabs.query({windowId:${w}}).then(t=>t[0].incognito&&!!t[0].url)`)));
 const mk=u=>ev(`chrome.tabs.create({windowId:${w},url:'${u}',active:false}).then(t=>t.id)`), of=s=>ev(`(async()=>{const g=await chrome.tabGroups.query({});return (await chrome.tabs.query({windowId:${w}})).filter(t=>t.url.includes('${s}')).map(t=>g.find(x=>x.id===t.groupId)?.title??'-').join()})()`);
 const kept=()=>ev(`Promise.all([chrome.storage.local.get(),chrome.storage.session.get()]).then(s=>JSON.stringify(s))`), idle=()=>ev(`enqueue(undefined,()=>{}).then(()=>1)`);
 await mk('https://arxiv.org/secret1');await mk('https://arxiv.org/secret2');await mk('https://secretone.example/b'); ok('private tabs are sorted',await until(async()=>await of('arxiv')==='Reading,Reading'&&await of('secretone')==='Secretone,Secretone'));
 const lone=await mk('https://secrettwo.example/1');await sleep(1200);const G=await ev(`chrome.tabGroups.query({windowId:${w},title:'Reading'}).then(g=>g[0].id)`);
 await ev(`chrome.tabs.group({groupId:${G},tabIds:[${lone}]})`);await sleep(1300); // a drag
 await ev(`chrome.tabs.ungroup(${lone}).then(()=>1)`);await sleep(700); // pulled out again
 await ev(`chrome.tabGroups.query({windowId:${w},title:'Secretone'}).then(g=>chrome.tabGroups.update(g[0].id,{title:'Secretname'})).then(()=>1)`);await sleep(1900); // renamed in the browser
 const mine=await ev(`chrome.tabs.group({tabIds:[${lone}]})`);await sleep(600);await ev(`chrome.tabGroups.update(${mine},{title:'Secretgroup'}).then(()=>1)`);await sleep(1900);await idle(); // made and named by hand
 ok('dragging, pulling out, renaming and naming keep nothing',!/secret/i.test(await kept())&&!JSON.parse(await kept())[0].history?.length);
 // what the popup sends from a private window
 const send=m=>ev(`(async()=>{const [t]=await chrome.tabs.query({windowId:${w},url:'https://${m.on_}.example/*'});const m=${JSON.stringify(m)};delete m.on_;if('assign' in m)m.assign=t.id;return [t.groupId,m,t.id]})()`).then(async([g,msg])=>{const o=await popup;await o(`chrome.runtime.sendMessage(${JSON.stringify({...msg,private:true,group:g})})`)});
 const popup=(async()=>{await ev(`chrome.tabs.create({windowId:undefined,url:chrome.runtime.getURL('popup.html'),active:false}).then(()=>1)`);const o=await b.connect(t=>t.url.endsWith('/popup.html'));await until(()=>o(`document.readyState==='complete'&&typeof ready==='object'`));return o})();
 await send({on_:'secrettwo',assign:1,title:'Docs'});const moved=await of('secrettwo');await send({on_:'secrettwo',assign:1});const made=await of('secrettwo');await send({on_:'secrettwo',rename:'x',title:'Secretnew'});const named=await of('secrettwo');await send({on_:'secrettwo',remove:'x',forget:true});const gone=await of('secrettwo');
 ok('move, make, rename and delete work there',[moved,made,named,gone].join()==='Docs,Secrettwo,Secretnew,-'); await idle(); ok('and keep nothing either',!/secret/i.test(await kept())&&!JSON.parse(await kept())[0].history?.length);
 const o=await popup; ok('nor does an export',!/secret/i.test(await o('makeBackup()')));
 // the popup drawn over a private tab
 await o(`(async()=>{await chrome.storage.session.set({pairs:true});const real=chrome.tabs.query.bind(chrome.tabs),[t]=await real({windowId:${w},url:'https://secrettwo.example/*'});chrome.tabs.query=q=>q.currentWindow?Promise.resolve([t]):real(q);await render()})()`); ok('the popup says private tabs are not remembered',await o(`$('hint').textContent==="Private tabs aren't remembered."`));
 // changes made elsewhere leave the private window alone
 const p1=await ev(`chrome.windows.getAll().then(ws=>ws.find(w=>!w.incognito).id)`);for(const n of [1,2])await ev(`chrome.tabs.create({windowId:${p1},url:'https://arxiv.org/open${n}',active:false}).then(()=>1)`);await until(()=>ev(`chrome.tabGroups.query({windowId:${p1},title:'Reading'}).then(g=>g.length)`));
 await o(`chrome.runtime.sendMessage({remove:'Reading',forget:true})`); ok('deleting a group outside leaves the private one',await of('arxiv')==='Reading,Reading'&&!/secret/i.test(await kept())&&JSON.parse(await kept())[0].history.length===1);
 // an undo that goes by names, after a restart, stays out of it too
 await ev(`readHistory().then(([s])=>chrome.runtime.id&&enqueue(undefined,()=>undo(s.id))).then(()=>1)`);await o(`chrome.runtime.sendMessage({rename:'Reading',title:'Papers'})`);
 const pg=await ev(`chrome.tabGroups.query({windowId:${w},title:'Reading'}).then(g=>g[0].id)`);await ev(`chrome.tabGroups.update(${pg},{title:'Papers'}).then(()=>1)`);await sleep(1900);
 const words=await ev(`(async()=>{seen.id='gone';let said;const [s]=await readHistory();await enqueue(undefined,async()=>{said=await undo(s.id)});return said})()`);
 ok('undo after a restart leaves the private window alone',words==='Settings are back. Tabs may differ.'&&await of('arxiv')==='Papers,Papers'&&await ev(`chrome.tabGroups.query({windowId:${p1},title:'Reading'}).then(g=>g.length)`)===1&&!/secret/i.test(await kept()));
}catch(e){console.log('FAIL',e.message)}finally{b?.p.kill()}
