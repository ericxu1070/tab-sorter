import {browser,ok,until,sleep} from './lib.mjs';
let b;try{b=await browser(9381);const {ev,mk,is,at,look,prefs,idle}=b;
 const steps=async()=>(await prefs()).history??[], label=async()=>(await steps())[0]?.label;
 for(const u of ['https://arxiv.org/1','https://school.instructure.com/1','https://loose.example/1','https://arxiv.org/2','https://school.instructure.com/2','https://docs.google.com/document/d/a','https://docs.google.com/document/d/b'])await mk(u);
 await is('arxiv','Reading,Reading');await is('instructure','School,School');await is('docs.google','Docs,Docs');
 ok('sorting by itself leaves no step',(await steps()).length===0);
 await ev(`chrome.tabGroups.query({title:'Reading'}).then(g=>chrome.tabGroups.update(g[0].id,{color:'cyan',collapsed:true})).then(()=>1)`);await sleep(300);
 const o=await b.page('popup.html');await idle();
 const act=async u=>{await ev(`chrome.tabs.query({}).then(ts=>chrome.tabs.update(ts.find(t=>t.url.includes('${u}')).id,{active:true})).then(()=>1)`);await o('render()')};
 const send=m=>o(`send(${JSON.stringify(m)})`), undo=async(said='Undone.')=>{await o(`document.querySelector('#undo button').click()`);await until(()=>o(`$('last').textContent==='${said}'`));await idle()};
 // one change, one undo, everything as it was
 const trip=async(m,words)=>{const was=await look();await send(m);const did=await look(),said=await o(`$('last').textContent`);await undo();const back=await look();if(back!==was)console.log('was ',was,'\nback',back);return did!==was&&said===words&&back===was};
 ok('delete a folded, recolored group and undo',await trip({remove:'Reading',forget:true},"Deleted Reading. It stays off."));
 ok('switch off',await trip({remove:'School'},'Switched off School'));
 ok('rename',await trip({rename:'School',title:'Uni'},'Renamed School to Uni'));
 const loose=await ev(`chrome.tabs.query({}).then(ts=>ts.find(t=>t.url.includes('loose.example')).id)`);
 ok('move a tab',await trip({assign:loose,title:'Docs'},'Moved loose.example to Docs'));
 ok('make a group',await trip({assign:loose},'Made Loose a group'));
 ok('new setup',await trip({setup:['Docs','AI']},'Finished setup'));
 ok('import',await trip({restore:{learned:{'loose.example':{title:'AI',color:'red'}},off:['School'],names:{Docs:'Papers'},siteNames:{},groups:['Docs','AI'],perSite:false}},'Imported settings'));
 ok('history is empty again',(await steps()).length===0&&await o(`$('recent').hidden`));
 const n0=(await b.tabs()).length; const was=await look(); await o(`$('reset').click()`);await until(async()=>(await b.list()).some(t=>t.url.endsWith('/welcome.html')));await idle();
 ok('start over clears and pauses',(await prefs()).paused&&(await label())==='Started over'); await ev(`chrome.tabs.query({}).then(ts=>chrome.tabs.remove(ts.find(t=>t.url.endsWith('/welcome.html')).id))`);await o('render()');await undo(); const back=await look();if(back!==was)console.log('was ',was,'\nback',back);ok('and comes back',back===was);
 // the import page, with a real file
 const i=await b.page('import.html'), choose=text=>i(`(async()=>{const d=new DataTransfer();d.items.add(new File([${JSON.stringify(text)}],'x.json'));$('said').textContent='';$('file').files=d.files;$('file').dispatchEvent(new Event('change'))})()`).then(()=>until(()=>i(`$('said').textContent`)));
 const saved=await o('makeBackup()'); ok('a bad file changes nothing',(await choose('{"app":"tab-sorter"}')).includes('Nothing changed')&&(await steps()).length===0);
 const file=JSON.parse(saved);file.settings.learned={'loose.example':{title:'AI',color:'red'}}; ok('a good one is imported',(await choose(JSON.stringify(file))).startsWith('Done. 1 taught site')&&(await prefs()).learned['loose.example'].title==='AI');
 await i(`$('undo').click()`);await until(async()=>!(await prefs()).learned['loose.example']); ok('and can be undone right there',!(await prefs()).learned['loose.example']&&!(await steps()).length);await idle();await ev(`chrome.tabs.query({}).then(ts=>chrome.tabs.remove(ts.find(t=>t.url.endsWith('/import.html')).id))`);
 // forget
 await send({assign:loose,title:'AI'});await is('loose.example','AI'); ok('forget a site',await trip({forget:'loose.example'},'Forgot loose.example'));
 // a drag that teaches, and Undo isn't taken for another drag
 await sleep(2500);const docs=await ev(`chrome.tabGroups.query({title:'Docs'}).then(g=>g[0].id)`);await ev(`chrome.tabs.group({groupId:${docs},tabIds:[${loose}]})`);await until(async()=>(await label())==='Dragged loose.example to Docs');
 ok('drag is a step',(await prefs()).learned['loose.example'].title==='Docs');await o('render()');await undo();await sleep(700);
 ok('undoing the drag',await at('loose.example')==='AI'&&(await prefs()).learned['loose.example'].title==='AI'&&(await label())==='Moved loose.example to AI');
 // renamed in the browser
 await ev(`chrome.tabGroups.query({title:'School'}).then(g=>chrome.tabGroups.update(g[0].id,{title:'Classes'})).then(()=>1)`);await until(async()=>(await label())==='Renamed School to Classes');await o('render()');await undo();await sleep(1900);
 ok('undoing a browser rename',await at('instructure')==='School,School'&&!(await prefs()).names.School&&(await label())!=='Renamed School to Classes');
 // ungrouped in the browser
 await ev(`chrome.tabs.query({}).then(ts=>chrome.tabs.ungroup(ts.filter(t=>t.url.includes('instructure')).map(t=>t.id))).then(()=>1)`);await until(async()=>(await label())==='Ungrouped School');await o('render()');await undo();
 ok('undoing a browser ungroup',await at('instructure')==='School,School'&&!Object.keys((await prefs()).left).length);
 // an older step takes the newer ones with it, and closed or moved tabs are left alone
 await send({remove:'Reading',forget:true});await send({rename:'School',title:'Uni'});await send({remove:'Docs'});const a=await ev(`chrome.tabs.query({}).then(async ts=>{const [x,y]=ts.filter(t=>t.url.includes('arxiv'));await chrome.tabs.remove(x.id);return y.id})`);
 const d=await ev(`chrome.tabs.query({}).then(ts=>ts.find(t=>t.url.includes('document/d/a')).id)`),uni=await ev(`chrome.tabGroups.query({title:'Uni'}).then(g=>g[0].id)`);await ev(`chrome.tabs.group({groupId:${uni},tabIds:[${d}]})`);await sleep(700);
 await o(`$('advanced').open=true;render()`);const at0=(await steps()).findIndex(s=>s.label==='Deleted Reading');await o(`document.querySelectorAll('#steps button')[${at0}].click()`);await is('arxiv','Reading');await idle();
 ok('older undo rewinds the newer ones',await at('arxiv')==='Reading'&&await at('instructure')==='School,School'&&(await label())==='Moved loose.example to AI'&&!(await prefs()).off.length);
 // next browser session: ids are gone, settings still come back and the rules refill the group
 await mk('https://arxiv.org/3');await is('arxiv','Reading,Reading');await send({remove:'Reading',forget:true});await ev(`(seen=undefined,chrome.storage.session.clear()).then(()=>enqueue(undefined,remember))`);await o('render()');await undo('Settings are back. Tabs may differ.');
 ok('undo after a restart',await o(`$('last').textContent`)==='Settings are back. Tabs may differ.'&&!(await prefs()).off.length&&await at('arxiv')==='Reading,Reading');
 // two windows
 await ev(`chrome.windows.create({url:['https://arxiv.org/w1','https://arxiv.org/w2']}).then(()=>1)`);await is('arxiv.org/w','Reading,Reading');await act('arxiv.org/3');
 ok('says how many windows',(await o(`$('reach').textContent`)).includes('2 windows')); ok('undo puts back both windows',await trip({remove:'Reading',forget:true},"Deleted Reading. It stays off."));
 for(let i=0;i<12;i++)await send({perSite:!!(i%2)}); ok('keeps ten steps',(await steps()).length===10);
 ok('no address or title in the history',!/https?:|arxiv/.test(JSON.stringify(await steps())));
}catch(e){console.log('FAIL',e.message)}finally{b?.p.kill()}
