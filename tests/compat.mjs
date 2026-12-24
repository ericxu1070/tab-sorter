import {browser,ok,until,sleep,EXT} from './lib.mjs'; import {cpSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs'; import {join} from 'node:path'; import {createServer} from 'node:http';
// A browser without the feature: the same extension without the permission has no chrome.tabGroups at all.
const bare=join(process.cwd(),'bare');mkdirSync(bare);for(const f of ['icons','_locales','backup.js','i18n.js','import.html','import.js','links.js','popup.css','popup.html','popup.js','profiles.js','rules.js','sites.js','sort.js','theme.css','welcome.css','welcome.html','welcome.js','manifest.json'])cpSync(join(EXT,f),join(bare,f),{recursive:true});
const m=JSON.parse(readFileSync(join(bare,'manifest.json')));m.permissions=m.permissions.filter(p=>p!=='tabGroups');writeFileSync(join(bare,'manifest.json'),JSON.stringify(m));
let b;try{b=await browser(9383,{ext:bare,setup:false});
 const w=await b.connect(t=>t.url.endsWith('/welcome.html')); ok('setup explains when tab groups are missing',await until(()=>w(`typeof explain==='function'&&!$('unsupported').hidden&&$('who').hidden`)));
 let o=await b.page('popup.html'); ok('popup explains too',await o(`!$('unsupported').hidden&&$('app').hidden&&$('retry').hidden`)); ok('messages still get an answer',await o(`chrome.runtime.sendMessage({sort:true})`));
 await o(`$('request').click()`);const url=await until(async()=>(await b.ev(`chrome.tabs.query({}).then(t=>t.map(t=>t.pendingUrl||t.url))`)).find(u=>u.includes('/issues/new')));
 const q=new URL(url).searchParams; ok('support form is filled in',[...q.keys()].join()==='template,browser,version,os'&&q.get('template')==='browser-support.yml'&&/\d/.test(q.get('browser'))&&q.get('version')===m.version&&q.get('os')==='Linux');
}catch(e){console.log('FAIL',e.message)}finally{b?.p.kill()}
const web=createServer((q,r)=>{r.writeHead(200,{'content-type':'text/html'});r.write('<title>Slow</title>')});await new Promise(r=>web.listen(0,'127.0.0.1',r));
try{b=await browser(9385,{hosts:`MAP slow.example 127.0.0.1:${web.address().port},`});const {ev,mk,is,at,prefs,idle}=b;const o=await b.page('popup.html');
 await mk('http://slow.example/1');await mk('http://slow.example/2'); ok('a page that never finishes loading is sorted too',await is('slow.example','Slow,Slow'));
 const flag=()=>ev(`chrome.storage.session.get('noGroups').then(s=>!!s.noGroups)`);
 await ev(`globalThis.real=chrome.tabs.group,chrome.tabs.group=()=>Promise.reject(Error('Grouping is not supported by tabs in this window.')),1`);
 const id=await mk('https://arxiv.org/1');await mk('https://arxiv.org/2');await until(flag); ok('a refusal shows the message',await until(()=>o(`!$('unsupported').hidden&&$('app').hidden`)));
 const before=JSON.stringify(await prefs());await o(`chrome.runtime.sendMessage({assign:${id},title:'Docs'})`); ok('a refused move saves nothing',JSON.stringify(await prefs())===before&&await at('arxiv')==='-,-');
 await ev(`chrome.tabs.group=real,1`);await o(`$('retry').click()`); ok('it clears once grouping works',await is('arxiv','Reading,Reading')&&!(await flag())&&await until(()=>o(`!$('app').hidden`)));
 // a popup window can't group in any browser
 const pw=await ev(`chrome.windows.create({url:'https://pasta.example/1',type:'popup'}).then(w=>w.tabs[0].id)`);await o(`chrome.runtime.sendMessage({assign:${pw}})`); ok('a popup window refusing says nothing about the browser',!(await flag())&&!(await prefs()).learned?.['pasta.example']);
 // never answers, then answers late
 await ev(`patience=400,chrome.tabs.group=o=>new Promise(r=>{globalThis.late=()=>real.call(chrome.tabs,o).then(r)}),1`);const p1=await mk('https://late.example/1');await sleep(300);const t=Date.now();await o(`chrome.runtime.sendMessage({assign:${p1}})`);
 ok('no answer counts as a refusal and the queue moves on',Date.now()-t<6000&&await flag()&&!(await prefs()).learned?.['late.example']);
 await ev(`late().then(()=>1)`);await idle();await sleep(1500); ok('a late answer leaves no nameless group',await at('late.example')==='-'&&!(await flag())&&(await ev(`chrome.tabGroups.query({title:''}).then(g=>g.length)`))===0&&!Object.keys((await prefs()).left??{}).length);
 await ev(`chrome.tabs.group=real,1`);
 ok('a tab without split view info counts as whole',await ev(`isWhole({})&&isWhole({splitViewId:NO_SPLIT})&&!isWhole({splitViewId:7})`)); ok('a tab without an address is left alone',await ev(`placeFor({id:1})===undefined&&placeFor({id:1,url:''})===undefined`));
}catch(e){console.log('FAIL',e.message)}finally{b?.p.kill();web.closeAllConnections();web.close()}
