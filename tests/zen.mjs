import {spawn} from 'node:child_process'; import {mkdtempSync,writeFileSync} from 'node:fs'; import {ok,until,sleep,EXT} from './lib.mjs';
// Firefox made to answer extensions the way Zen's source does. This is not Zen: it copies only what the sorter can see.
//  - a tab in another space is left out of every query, but its group is listed and its number still works
//  - a folder is a group whose tabs are pinned
//  - the empty tab is hidden from extensions
// Zen's own settings for tab groups and split view are on too.
const dir=mkdtempSync(process.cwd()+'/prof-zen'), U='11111111-2222-4333-8444-555555555555', X='moz-extension://'+U+'/';
writeFileSync(dir+'/user.js',Object.entries({'extensions.webextensions.uuids':JSON.stringify({'tab-sorter@ericxu1070':U}),'network.proxy.type':1,'network.proxy.http':'127.0.0.1','network.proxy.http_port':9,'network.proxy.ssl':'127.0.0.1','network.proxy.ssl_port':9,'browser.tabs.groups.enabled':false,'browser.tabs.groups.hoverPreview.enabled':false,'browser.tabs.splitView.enabled':false,'browser.tabs.closeWindowWithLastTab':false,'sidebar.verticalTabs':true,'sidebar.revamp':true,'datareporting.policy.dataSubmissionEnabled':false,'browser.shell.checkDefaultBrowser':false,'app.update.enabled':false}).map(([k,v])=>`user_pref(${JSON.stringify(k)}, ${JSON.stringify(v)});`).join('\n'));
const p=spawn(process.env.FIREFOX??'/usr/bin/firefox',['--headless','--no-remote','--profile',dir,'--remote-debugging-port','9407','--remote-allow-system-access','about:blank'],{stdio:'ignore',env:{...process.env,MOZ_REMOTE_ALLOW_SYSTEM_ACCESS:'1'}});
process.on('SIGTERM',()=>{p.kill();process.exit(1)});
try{let ws;for(let i=0;i<40&&!ws;i++){await sleep(400);ws=await new Promise(r=>{const w=new WebSocket('ws://127.0.0.1:9407/session');w.onopen=()=>r(w);w.onerror=()=>r()})}
 let n=0;const wait={};ws.onmessage=m=>{const d=JSON.parse(m.data);wait[d.id]?.(d)};
 const c=(method,params={})=>new Promise(r=>{const id=++n;wait[id]=r;ws.send(JSON.stringify({id,method,params}))});
 await c('session.new',{capabilities:{}});
 const top=(await c('browsingContext.getTree',{'moz:scope':'chrome'})).result.contexts.find(x=>x.url.endsWith('/browser.xhtml')).context;
 const run=async(e,context)=>{const r=await c('script.evaluate',{expression:`(async()=>JSON.stringify(await (${e})))()`,target:{context},awaitPromise:true});if(r.error||r.result.type==='exception')console.log('ERR',e.slice(0,90),JSON.stringify(r).slice(0,400));return JSON.parse(r.result?.result?.value??'null')};
 const zen=e=>run(e,top);
 await zen(`(()=>{const strip=gBrowser.tabContainer;let at=strip;while(!(at=Object.getPrototypeOf(at)).hasOwnProperty('allTabs'));const real=Object.getOwnPropertyDescriptor(at,'allTabs').get;
  globalThis.space='one';globalThis.every=()=>real.call(strip);globalThis.tabAt=u=>every().filter(t=>t.linkedBrowser.currentURI.spec.includes(u)||t.linkedBrowser.lastURI?.spec.includes(u));
  Object.defineProperty(strip,'allTabs',{configurable:true,get:()=>every().filter(t=>['all',space].includes(t.space??=space))});
  globalThis.go=s=>{space=s;gBrowser.tabContainer._invalidateCachedTabs();return 1};return 1})()`);
 const ins=await c('webExtension.install',{extensionData:{type:'path',path:EXT}});if(ins.error)throw Error(ins.message);
 const w=await until(async()=>(await c('browsingContext.getTree')).result.contexts.find(x=>x.url.endsWith('/welcome.html'))?.context); const ev=e=>run(e,w); await sleep(800);
 await zen(`(tabAt('welcome.html')[0].space='all',1)`); // like an essential tab, this page is in every space
 const mk=u=>ev(`chrome.tabs.create({url:'http://${u}',active:false}).then(t=>t.id)`), send=m=>ev(`chrome.runtime.sendMessage(${JSON.stringify(m)})`);
 // what a tab is in, whichever space it is in
 const at=id=>ev(`chrome.tabs.get(${id}).then(async t=>(await chrome.tabGroups.query({})).find(g=>g.id===t.groupId)?.title??'-')`), gid=id=>ev(`chrome.tabs.get(${id}).then(t=>t.groupId)`), is=(id,want)=>until(async()=>await at(id)===want);
 const stored=k=>ev(`chrome.storage.local.get('${k}').then(s=>s.${k})`);
 const a1=await mk('finviz.com/1'),a2=await mk('chase.com/1'),s1=await mk('school.instructure.com/1'),s2=await mk('classroom.google.com/1'); await sleep(1200);
 await send({setup:['School','Finance']}); ok('groups work with the browser\'s own tab groups switched off',await is(a1,'Finance')&&await is(a2,'Finance')&&await is(s1,'School'));
 // another space
 await zen(`go('two')`);const home=await gid(a1);const b1=await mk('finviz.com/2'),b2=await mk('chase.com/2');
 ok('other spaces are left out of queries but their groups are listed',!(await ev(`chrome.tabs.query({}).then(t=>t.map(t=>t.id))`)).includes(a1)&&await ev(`chrome.tabGroups.query({}).then(g=>g.some(g=>g.id===${home}))`));
 ok('a space gets its own group',await is(b1,'Finance')&&await is(b2,'Finance')&&await gid(b1)===await gid(b2)&&await gid(b1)!==home&&await gid(a1)===home);
 const b3=await mk('school.instructure.com/2'); await sleep(1500); ok('one tab isn\'t pulled into another space',await at(b3)==='-');
 await send({assign:b3,title:'School'}); ok('nor by the popup',await at(b3)==='School'&&await gid(b3)!==await gid(s1));
 await send({rename:'Finance',title:'Money'}); ok('a rename reaches every space',await is(b1,'Money')&&await is(a1,'Money'));
 // a tab taken out stays out after a visit to another space
 const loose=()=>stored('left').then(l=>Object.keys(l??{}).map(Number));
 await sleep(1500);await ev(`chrome.tabs.ungroup(${b2})`); ok('a tab taken out is remembered',await until(async()=>(await loose()).includes(b2)));
 await zen(`go('one')`);const c1=await mk('plain.example/1');await sleep(2000); ok('and still is from another space',(await loose()).includes(b2));
 await zen(`go('two')`);await ev(`chrome.tabs.reload(${b2})`);await sleep(1500); ok('so it stays out',await at(b2)==='-');
 // a space not visited since the browser started
 await zen(`(globalThis.far=gBrowser.addTrustedTab('about:robots'),far.space='three',gBrowser.tabContainer._invalidateCachedTabs(),1)`);await sleep(1500);
 const known=()=>ev(`(async()=>{const {seen}=await chrome.storage.session.get('seen');return (await chrome.tabs.query({url:'about:robots'})).some(t=>seen.tabs[t.id])})()`);
 await zen(`(go('three'),1)`);const unseen=!(await known());await zen(`(gBrowser.selectedTab=far,1)`); ok('going to a space takes note of its tabs',unseen&&await until(known));
 await zen(`(gBrowser.selectedTab=tabAt('welcome.html')[0],go('one'))`);
 // a folder with the name of a group
 const f1=await mk('recipes.example/1'),f2=await mk('recipes.example/2');await sleep(1200);const folder=await ev(`chrome.tabs.group({tabIds:[${f1},${f2}]}).then(async id=>(await chrome.tabGroups.update(id,{title:'Reading'}),id))`);
 await zen(`(tabAt('recipes.example').forEach(t=>t.setAttribute('pinned','true')),gBrowser.tabContainer._invalidateCachedTabs(),1)`);await sleep(2500);
 const r=await mk('news.example/1');await sleep(1200);await send({assign:r,title:'Reading'}); ok('a folder is never filled',await at(r)==='Reading'&&await gid(r)!==folder&&await gid(f1)===folder);
 await send({remove:'Reading',forget:true}); ok('or emptied',await at(r)==='-'&&await gid(f1)===folder&&await gid(f2)===folder);
 const before=(await stored('history')).length;await ev(`chrome.tabGroups.update(${folder},{title:'Cooking'})`);await sleep(2300); ok('renaming a folder isn\'t renaming a group',(await stored('history')).length===before);
 // the empty tab
 const e=(await c('browsingContext.create',{type:'tab',background:true})).result.context;await c('browsingContext.navigate',{context:e,url:X+'popup.html',wait:'complete'});
 await zen(`(WebExtensionPolicy.getByID('tab-sorter@ericxu1070').extension.tabManager.canAccessTab=t=>t!==gBrowser.selectedTab,1)`);await run('render()',e);
 ok('the popup works on the empty tab',await run(`!$('nowhere').hidden&&$('here').hidden&&$('groups').children.length>1&&$('page').textContent==='New tab'`,e));
}catch(e){console.log('FAIL',e.message)}finally{p.kill()}
