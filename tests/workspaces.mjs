import {browser,ok,until,sleep} from './lib.mjs';
// Opera workspaces: a group in one you aren't in is in no window, refuses tabs, and naming it crashes Opera GX 142. Its part is
// played here, so any Chromium runs this.
let b;try{b=await browser(9409);const {ev,mk,is,at,prefs,idle}=b;const o=await b.page('popup.html');await idle();
 const send=async m=>{await o(`send(${JSON.stringify(m)})`);await idle()}, label=async()=>(await prefs()).history?.[0]?.label;
 const a=await mk('https://arxiv.org/1');await mk('https://arxiv.org/2');await is('arxiv','Reading,Reading');await sleep(1500);
 await ev(`(async()=>{const G=chrome.tabGroups,real={query:G.query.bind(G),get:G.get.bind(G),update:G.update.bind(G)},group=chrome.tabs.group.bind(chrome.tabs),[n]=await real.query({title:'Reading'});globalThis.away=new Set([n.id]);globalThis.crash=0;const hide=g=>away.has(g.id)?{...g,windowId:-1}:g;
  G.query=async q=>(await real.query(q)).map(hide);G.get=async id=>hide(await real.get(id));G.update=async(id,c)=>{if(away.has(id))crash++;return real.update(id,c)};
  chrome.tabs.group=async o=>{if(away.has(o.groupId))throw Error('Group '+o.groupId+' is not in the active workspace.');return group(o)}})()`);
 for(const n of [3,4])await ev(`chrome.tabs.create({url:'https://arxiv.org/${n}',active:false,index:99}).then(()=>1)`); ok('each workspace gets its own group',await is('arxiv','Reading,Reading,Reading,Reading')&&await ev(`chrome.tabGroups.query({title:'Reading'}).then(g=>g.length)`)===2);
 await sleep(1500);await send({rename:'Reading',title:'Papers'}); ok('a rename waits in the other one',!(await ev('crash'))&&await at('arxiv')==='Reading,Reading,Papers,Papers'&&await label()==='Renamed Reading to Papers');
 await ev(`away.clear(),lookSoon(),1`); ok('until you are back',await is('arxiv','Papers,Papers,Papers,Papers'));
 await sleep(2500);await idle(); ok('and it stays',await at('arxiv')==='Papers,Papers,Papers,Papers'&&(await prefs()).names.Reading==='Papers'&&(await prefs()).history.length===1);
 const g=await ev(`chrome.tabs.get(${a}).then(t=>t.groupId)`);await ev(`away.add(${g}),1`);await o('render()');await o(`$('undo').lastElementChild.click()`);await until(()=>o(`$('last').textContent==='Undone.'`));await idle(); ok('so does an undo',!(await ev('crash'))&&await at('arxiv')==='Papers,Papers,Reading,Reading');
 await ev(`away.clear(),lookSoon(),1`); ok('and it comes through too',await is('arxiv','Reading,Reading,Reading,Reading'));await sleep(2500);await idle(); ok('without a new step',!(await prefs()).history.length&&!(await prefs()).names.Reading);
 await ev(`away.add(${g}),1`);await send({remove:'Reading',forget:true}); ok('deleting frees the tabs in both',await is('arxiv','-,-,-,-')&&!(await ev('crash')));
 await sleep(1500);await o('render()');await o(`$('undo').lastElementChild.click()`);await until(()=>o(`$('last').textContent.startsWith('Undone')`));await idle(); ok('undoing that brings back the group you can see',await is('arxiv','-,-,Reading,Reading')&&!(await ev('crash')));
}catch(e){console.log('FAIL',e.stack)}finally{b?.p.kill()}
