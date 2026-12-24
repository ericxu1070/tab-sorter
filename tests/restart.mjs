import {browser,ok,until,sleep} from './lib.mjs';
// The extension reloads or updates (ids stay), is switched off and on, and the browser really restarts (ids are new).
let b;const PORT=9399;try{b=await browser(PORT);
 const kind=()=>b.ev(`(async()=>{const g=await chrome.tabGroups.query({});return JSON.stringify([(await chrome.tabs.query({})).filter(t=>/example|arxiv|instructure|google/.test(t.url)).map(t=>[t.url,g.find(x=>x.id===t.groupId)?.title??'-']).sort(),flat(prefs)])})()`);
 const send=async m=>{await b.ev(`enqueue(undefined,()=>undoable(s=>ACTIONS[${JSON.stringify(Object.keys(m)[0])}](s,${JSON.stringify(Object.values(m)[0])},${JSON.stringify(m)}))).then(()=>1)`);await b.idle()};
 const undo=async()=>{const said=await b.ev(`(async()=>{let said;const [s]=await readHistory();await enqueue(undefined,async()=>{said=await undo(s.id)});return said})()`);await b.idle();return said};
 const id=u=>b.ev(`chrome.tabs.query({}).then(ts=>ts.find(t=>t.url.includes('${u}')).id)`), steps=async()=>((await b.prefs()).history??[]).length;
 for(const u of ['https://arxiv.org/1','https://arxiv.org/2','https://school.instructure.com/1','https://school.instructure.com/2','https://docs.google.com/document/d/a','https://docs.google.com/document/d/b','https://loose.example/1'])await b.mk(u);
 await b.is('arxiv','Reading,Reading');await b.is('instructure','School,School');await b.is('docs.google','Docs,Docs');
 // four changes, with a picture of the browser before each
 const change=async see=>{const was=[];for(const m of [{rename:'Reading',title:'Papers'},{assign:await id('loose.example'),title:'Docs'},{remove:'School',forget:true},{setup:['Docs','AI']}]){was.push(await see());await send(m)}return was};
 const NAMES=['rename','move','delete','second setup'];
 const back=async(see,was,said)=>{const all=[];for(let i=3;i>=0;i--){const words=await undo(),now=await see();all[i]=now===was[i]&&words===said;if(!all[i])console.log(NAMES[i],words,'\nwas',was[i],'\nnow',now)}return all};
 const ext=await b.ev('chrome.runtime.id');let x=await b.manage();await sleep(1300);
 const reload=async()=>{await x(`new Promise(r=>chrome.developerPrivate.reload('${ext}',{failQuietly:true},()=>r(1)))`);await sleep(700);await b.again()};
 let was=await change(b.look);await sleep(1200);const sid=await b.ev('seen.id');await reload();
 ok('a reload is the same session',await b.ev('seen.id')===sid);
 let all=await back(b.look,was,'Undone.');
 ok('reload, undo setup',all[3]);ok('reload, undo delete',all[2]);ok('reload, undo move',all[1]);ok('reload, undo rename',all[0]);
 await b.mk('https://arxiv.org/3');ok('no second group after that',await b.is('arxiv','Reading,Reading,Reading')&&await b.ev(`chrome.tabGroups.query({title:'Reading'}).then(g=>g.length)`)===1);
 // a tab filed elsewhere since stays, and the words say so
 await send({assign:await id('loose.example'),title:'Docs'});await sleep(1200);await reload();await b.ev(`(async()=>{const [g]=await chrome.tabGroups.query({title:'School'});await chrome.tabs.group({groupId:g.id,tabIds:[${await id('loose.example')}]})})().then(()=>1)`);await until(async()=>await steps()===2);
 const last=(await b.prefs()).history[1].id;await b.ev(`chrome.storage.local.get('history').then(({history})=>chrome.storage.local.set({history:history.slice(1)})).then(()=>1)`);
 ok('a tab moved since stays put',await undo()==='Undone, except tabs changed since.'&&await b.at('loose.example')==='School'&&!(await steps())&&!!last);
 await b.ev(`chrome.tabs.ungroup(${await id('loose.example')}).then(()=>1)`);await sleep(900);await b.ev(`chrome.storage.local.set({history:[]}).then(()=>setLeft({})).then(()=>1)`);
 // tabs moved while it was off: the old ids can't be trusted
 const on=v=>x(`chrome.developerPrivate.updateExtensionConfiguration({extensionId:'${ext}'}).catch(()=>{}).then(()=>chrome.management.setEnabled('${ext}',${v})).then(()=>1)`);
 await send({rename:'Docs',title:'Files'});await sleep(1200);await on(false);await sleep(500);await on(true);await sleep(700);await b.again();
 ok('off and on keeps groups, settings and undo',await b.at('docs.google')==='Files,Files'&&(await b.prefs()).names.Docs==='Files'&&await undo()==='Undone.'&&await b.at('docs.google')==='Docs,Docs');
 const s2=await b.ev('seen.id');await on(false);await sleep(300);await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`,{method:'PUT'});await on(true);await sleep(700);await b.again();
 ok('a strip that changed meanwhile is not trusted',await b.ev('seen.id')!==s2);
 // a real restart
 const see=kind;was=await change(see);const s3=await b.ev('seen.id'),told=await b.prefs(),strip=await see();await sleep(2500);
 await b.quit();b=await browser(PORT,{dir:b.dir,setup:false,args:['--restore-last-session']});await b.again();await until(async()=>(await b.tabs()).filter(t=>/example|arxiv|instructure|google/.test(t[1])).length>=8,10000);await sleep(1500);await b.idle();
 const now=await b.prefs();ok('a restart keeps settings, groups and history',JSON.stringify([now.names,now.learned,now.off,now.history.length])===JSON.stringify([told.names,told.learned,told.off,told.history.length])&&await see()===strip);
 ok('a restart is a new session',await b.ev('seen.id')!==s3);
 all=await back(see,was,'Settings are back. Tabs may differ.');
 ok('restart, undo setup',all[3]);ok('restart, undo delete',all[2]);ok('restart, undo move',all[1]);ok('restart, undo rename',all[0]);
 ok('one Reading after a restart',await b.ev(`chrome.tabGroups.query({title:'Reading'}).then(g=>g.length)`)===1);
 // a group with the old name is already open, and one tab was filed elsewhere since: join the first, leave the second
 await send({rename:'Reading',title:'Papers'});const own=await id('loose.example'),far=await id('arxiv.org/2');await b.ev(`(async()=>{seen.id='gone';const g=await chrome.tabs.group({tabIds:[${own}]});await dress(g,{title:'Reading',color:'red'});const [s]=await chrome.tabGroups.query({title:'School'});hush([${far}]);await chrome.tabs.group({groupId:s.id,tabIds:[${far}]})})().then(()=>1)`);await sleep(900);await b.ev(`readHistory().then(h=>chrome.storage.local.set({history:h.filter(s=>s.rename)})).then(()=>1)`);await undo();
 ok('joins the group that has the old name',await b.at('loose.example')==='Reading'&&await b.at('arxiv.org/1')==='Reading'&&await b.ev(`chrome.tabGroups.query({title:'Reading'}).then(g=>g.length)`)===1);ok('and leaves tabs filed elsewhere',await b.at('arxiv.org/2')==='School');
 ok('the kept picture is only numbers',/^[\d\/ -]+$/.test((await b.prefs()).mark.strip));
}catch(e){console.log('FAIL',e.stack)}finally{b?.p.kill()}
