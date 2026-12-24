import {browser,ok,until,sleep} from './lib.mjs'; import {mkdirSync,writeFileSync} from 'node:fs';
// One check for each bug found while playing with 1.9.
let b;try{b=await browser(9387);const {ev,mk,is,at,prefs,idle}=b;
 for(const u of ['https://school.instructure.com/1','https://classroom.google.com/1','https://arxiv.org/1','https://arxiv.org/2','https://github.com/a/r1','https://github.com/a/r2'])await mk(u);
 await is('arxiv','Reading,Reading');await is('github','Github,Github');await is('instructure','School');
 const o=await b.page('popup.html');const send=m=>o(`send(${JSON.stringify(m)})`);
 const gid=t=>ev(`chrome.tabGroups.query({title:${JSON.stringify(t)}}).then(g=>g[0]?.id)`), type=(id,t)=>ev(`chrome.tabGroups.update(${id},{title:${JSON.stringify(t)}}).then(()=>1)`), group=ids=>ev(`chrome.tabs.group({tabIds:${JSON.stringify([ids].flat())}})`);
 const act=async id=>{await ev(`chrome.tabs.update(${id},{active:true}).then(()=>1)`);await o('render()')};
 // a pause on a name another group has
 const school=await gid('School');for(const t of ['R','Read','Reading'])await type(school,t);await sleep(1900);await idle();
 ok('pausing on a taken name changes nothing yet',!Object.keys((await prefs()).names??{}).length);
 await act(await ev(`chrome.tabs.query({}).then(ts=>ts.find(t=>t.url.includes('classroom')).id)`)); ok('the popup says which group it still is',(await o(`$('taken').textContent`)).includes('still counts as School'));
 await mk('https://www.gradescope.com/1'); ok('its sites still find it',await is('gradescope','Reading')&&(await ev(`chrome.tabs.query({groupId:${school}}).then(t=>t.length)`))===3);
 await type(school,'Reading list');await until(async()=>(await prefs()).names?.School); ok('the final name is the one kept',JSON.stringify((await prefs()).names)==='{"School":"Reading list"}'&&await at('arxiv')==='Reading,Reading');
 // names made of symbols
 ok('symbols count in names',await ev(`!same('C++','C#')&&!same('🎉','🍕')&&same(' reading  LIST','Reading list')&&same('Ａ','a')&&isAt('Stack Overflow',siteGroup({url:'https://stackoverflow.com/q'}))`));
 // renamed while other tabs load, and after the session store is emptied
 const yt=await gid('Github');await type(yt,'Code');await mk('https://wait.example/1');await mk('https://arxiv.org/3');await until(async()=>(await prefs()).siteNames?.github); ok('a rename survives tabs loading meanwhile',(await prefs()).siteNames?.github==='Code');
 await mk('https://github.com/a/r3'); ok('a renamed site group keeps its site',await is('a/r3','Code'));
 // a bare % in a folder name
 const d=process.cwd()+'/100%';mkdirSync(d);writeFileSync(d+'/a.html','x');ok('a bare % in a path is fine',(await ev(`newGroupFor({url:${JSON.stringify('file://'+d+'/a.html')},title:''}).title`))==='100%');
 // ungrouped by hand
 const ids=await ev(`chrome.tabs.query({}).then(ts=>ts.filter(t=>t.url.includes('arxiv')).map(t=>t.id))`);await ev(`chrome.tabs.ungroup(${JSON.stringify(ids)}).then(()=>1)`);await until(async()=>Object.keys((await prefs()).left??{}).length===3);
 await ev(`chrome.tabs.reload(${ids[0]}).then(()=>1)`);await sleep(900);await mk('https://arxiv.org/4');await mk('https://arxiv.org/5'); ok('new tabs still get their group',await is('arxiv.org/5','Reading')); ok('ungrouped tabs stay out',(await at('arxiv')).split(',').filter(t=>t==='-').length===3);
 await ev(`chrome.tabs.update(${ids[1]},{url:'https://www.jstor.org/1'}).then(()=>1)`); ok('until they go to another site',await is('jstor','Reading'));
 await send({sort:true}); ok('or you sort everything',!(await at('arxiv')).includes('-')); await o(`document.querySelector('#undo button').click()`);await idle(); ok('undoing that leaves them out again',(await at('arxiv')).split(',').filter(t=>t==='-').length===2&&Object.keys((await prefs()).left).length===2);
 // a handmade group with a built-in name
 await send({remove:'Reading',forget:true});await sleep(200);const f=[await mk('https://blog.example/1'),await mk('https://essay.example/1')];await sleep(3300);const h=await group(f);await sleep(500);await type(h,'Reading');await sleep(1900);await ev(`chrome.tabs.reload(${f[0]}).then(()=>1)`);await mk('https://blog.example/2');await sleep(1000);await ev(`chrome.tabs.reload(${f[0]}).then(()=>1)`);await sleep(900);
 ok('a handmade Reading keeps its tabs',await at('blog.example/1')==='Reading'&&await at('essay')==='Reading');
 // pinned
 const pin=await mk('https://pin.example/1');await ev(`chrome.tabs.update(${pin},{pinned:true}).then(()=>1)`);await act(pin); ok('a pinned tab says why',await o(`$('make').disabled&&[...$('chips').children].every(c=>c.disabled)&&$('hint').textContent==='Unpin this tab to group it.'`));
 // a second setup
 await mk('https://docs.google.com/document/d/a');await mk('https://docs.google.com/document/d/b');await is('docs.google','Docs,Docs');await ev(`chrome.storage.local.set({off:['Oldsite']}).then(()=>1)`);
 await send({setup:['Entertainment','AI']}); ok('a new setup breaks up groups no longer chosen',await at('document/d')!=='Docs,Docs'&&!(await b.tabs()).some(t=>t[0]==='Docs'&&!t[1].includes('docs.google'))); ok('but not handmade ones',await at('essay')==='Reading'); ok('and deleted groups stay deleted',(await prefs()).off.join()==='Oldsite');
 // a new group named after the worker slept: only what is stored may be needed
 const nap=await mk('https://nap.example/1');await sleep(3300);const ng=await group(nap);await until(()=>ev(`!!seen.unnamed[${ng}]`));await ev(`chrome.storage.session.get('seen').then(s=>{seen=s.seen})`);await type(ng,'Naps'); ok('naming a new group later still teaches its site',await until(async()=>(await prefs()).learned['nap.example']?.title==='Naps'));
 // smaller ones
 const go=(id,u)=>ev(`chrome.tabs.update(${id},{url:'${u}'}).then(()=>1)`);
 const s1=await mk('https://www.google.com/search?q=1');await sleep(300);await send({setup:['Reading','Docs','AI']});await is('google.com/search','Google')||await mk('https://www.google.com/search?q=2');await until(async()=>(await at('search?q=1'))!=='-');const from=await at('search?q=1');await go(s1,'https://pasta.example/r'); ok('a clicked result leaves the search group',from!=='-'&&await is('pasta.example','-'));
 const q1=await mk('https://soon.example/1');await sleep(1100);const tgt=await gid('Reading')??await group(q1);await ev(`chrome.tabs.group({groupId:${tgt},tabIds:[${q1}]})`); ok('a drag soon after opening is learned',await until(async()=>(await prefs()).learned['soon.example']));
 await ev(`chrome.tabs.query({url:'https://soon.example/*'}).then(t=>chrome.tabs.remove(t[0].id))`);const one=await mk('https://solo.example/1');await sleep(300);await send({assign:one,title:'Solos'});await ev(`chrome.tabs.remove(${one}).then(()=>1)`);await mk('https://solo.example/2'); ok('one tab from a taught site gets its group back',await is('solo.example','Solos'));
 const d1=await mk('https://docs.google.com/document/d/x1');await mk('https://docs.google.com/document/d/x2');await is('d/x','Docs,Docs');const hx=await mk('https://foreign.example/1');await sleep(600);const dg=await gid('Docs');await ev(`chrome.tabs.group({groupId:${dg},tabIds:[${hx},${await mk('https://foreign2.example/1')}]})`);await sleep(800);await send({remove:'Docs'});const none=await at('foreign');await send({on:'Docs'}); ok('off and on again brings back tabs you had put there',none==='-,-'&&await is('foreign','Docs,Docs')&&!(await prefs()).off.some(t=>/foreign/i.test(t)));
 await ev(`chrome.tabGroups.query({title:'Docs'}).then(g=>chrome.tabGroups.update(g[0].id,{title:''})).then(()=>1)`);await sleep(400);await mk('https://docs.google.com/document/d/x3');await sleep(900); ok('a cleared name still counts',await ev(`chrome.tabs.query({groupId:${await ev(`chrome.tabs.get(${d1}).then(t=>t.groupId)`)}}).then(t=>t.some(t=>t.url.endsWith('x3')))`));
 await ev(`chrome.tabs.update(${one===0?0:hx},{pinned:true}).then(()=>1)`);const u1=await mk('https://claude.ai/1');await ev(`chrome.tabs.update(${u1},{pinned:true}).then(()=>1)`);await mk('https://claude.ai/2');await sleep(500);await ev(`chrome.tabs.update(${u1},{pinned:false}).then(()=>1)`); ok('unpinning sorts a tab',await is('claude.ai','AI,AI'));
 // quick clicks
 await o(`$('advanced').open=true;1`);const off=`[...document.querySelectorAll('#groups .chip')].forEach(c=>c.click())`;const n=await o(`$('groups').children.length`);await o(`document.querySelectorAll('#groups [aria-pressed=false]').forEach(c=>c.click())`);await idle();await until(()=>o(`!document.querySelector('#groups [aria-pressed=false]')`));
 await o(off);await until(()=>o(`!document.querySelector('#groups [aria-pressed=true]')`));await o(off); ok('quick clicks all count',await until(async()=>!(await prefs()).off.length));
 // an update (reloading does the same) moves nothing, even with tabs left loose
 await send({perSite:true});await mk('https://rep.example/1');await mk('https://rep.example/2');await is('rep.example','Rep,Rep');await ev(`chrome.tabs.query({}).then(ts=>chrome.tabs.ungroup(ts.filter(t=>t.url.includes('rep.example')).map(t=>t.id))).then(()=>1)`);await until(async()=>Object.keys((await prefs()).left).length>1);
 const web=v=>JSON.stringify(v.filter(t=>/^https/.test(t[1])));const before=web(await b.tabs());const id=await ev('chrome.runtime.id');const x=await b.manage();await x(`new Promise(r=>chrome.developerPrivate.reload('${id}',{failQuietly:true},()=>r(1)))`);await sleep(1000);const ev2=await b.connect(t=>t.url.endsWith('/sort.js'));await sleep(1200);
 ok('an update moves nothing',web(await ev2(`(async()=>{const g=await chrome.tabGroups.query({});return (await chrome.tabs.query({})).map(t=>[g.find(x=>x.id===t.groupId)?.title??'-',t.url])})()`))===before&&before.includes('rep.example'));
}catch(e){console.log('FAIL',e.message)}finally{b?.p.kill()}
