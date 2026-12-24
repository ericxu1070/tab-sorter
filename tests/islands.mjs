import {createServer} from 'node:http'; import {browser,ok,until,sleep} from './lib.mjs';
// Opera's Tab Islands: a group needs two tabs, and a link you open is put in a nameless group with its page. Opera does this by
// itself; in any other browser our popup page plays its part.
const web=createServer((q,r)=>{r.writeHead(200,{'content-type':'text/html'});r.end('<title>Home</title>')});await new Promise(r=>web.listen(0,'127.0.0.1',r));
let b;try{b=await browser(9411,{hosts:`MAP home.example 127.0.0.1:${web.address().port},`});const {ev,mk,is,at,prefs,idle}=b;const o=await b.page('popup.html');
 const lone=await mk('https://lone.example/1');await sleep(600);
 if(await ev(`chrome.tabs.group({tabIds:[${lone}]}).then(id=>chrome.tabGroups.get(id)).then(()=>chrome.tabs.ungroup(${lone})).then(()=>true,()=>false)`)){
  await ev(`(real=>chrome.tabs.group=async o=>{const id=await real.call(chrome.tabs,o),all=await chrome.tabs.query({});for(const t of all)if(t.groupId!==-1&&all.filter(x=>x.groupId===t.groupId).length===1)await chrome.tabs.ungroup(t.id);return id})(chrome.tabs.group)`);
  await o(`(()=>{const thin=async()=>{for(const g of await chrome.tabGroups.query({})){const ts=await chrome.tabs.query({groupId:g.id});if(ts.length===1)await chrome.tabs.ungroup(ts[0].id)}};chrome.tabs.onRemoved.addListener(thin);chrome.tabs.onUpdated.addListener((id,c)=>c.groupId!==undefined&&thin());chrome.tabs.onCreated.addListener(async t=>{const p=t.openerTabId&&await chrome.tabs.get(t.openerTabId);if(/home/.test(p?.url)&&p.groupId===-1&&/^http/.test(t.pendingUrl||t.url))await chrome.tabs.group({tabIds:[p.id,t.id]})})})()`);
 }else console.log('  this browser has islands of its own');
 await sleep(900);await ev(`setLeft({}).then(()=>chrome.storage.local.set({history:[]})).then(()=>1)`);
 const steps=async()=>(await prefs()).history??[], left=async()=>Object.keys((await prefs()).left??{}).length, act=async id=>{await ev(`chrome.tabs.update(${id},{active:true}).then(()=>1)`);await o('render()')}, send=async m=>{await o(`send(${JSON.stringify(m)})`);await idle()}, close=id=>ev(`chrome.tabs.remove(${id}).then(()=>1)`);
 const undo=async()=>{await o('render()');await o(`document.querySelector('#undo button').click()`);const said=await until(()=>o(`$('last').textContent.startsWith('Undone')&&$('last').textContent`));await idle();return said};
 // a real click with Ctrl held, on a link in the page
 const link=async url=>{const page=await b.connect(t=>t.type==='page'&&/home\.example\/1/.test(t.url));await page(`(()=>{const a=Object.assign(document.createElement('a'),{href:'${url}',textContent:'x'});document.body.append(a);a.dispatchEvent(new MouseEvent('click',{ctrlKey:true,bubbles:true,cancelable:true}))})()`);return until(()=>ev(`chrome.tabs.query({}).then(ts=>ts.find(t=>(t.pendingUrl||t.url)==='${url}')?.id)`))};
 // a group of one
 await act(lone);await o(`$('make').click()`);await until(async()=>(await steps()).length);await idle();await o('render()');
 ok('one tab: the site is learned and the popup says why there is no group',(await prefs()).learned['lone.example']?.title==='Lone'&&await at('lone')==='-'&&await o(`$('last').textContent`)==='Made Lone a group. Lone opens once it has two tabs.'&&(await o(`$('hint').textContent`)).endsWith('once it has two tabs.'));
 await act(await ev(`chrome.tabs.query({url:'about:blank'}).then(t=>t[0].id)`));
 const two=await mk('https://lone.example/2');ok('the second tab opens the group',await is('lone','Lone,Lone'));await sleep(1300);
 // the last tab left in a group
 await close(two);await is('lone','-');await sleep(1200);ok('a tab left behind by a closed one was not taken out',!await left()&&(await steps()).length===1);
 const three=await mk('https://lone.example/3');ok('so the next tab opens the group again',await is('lone','Lone,Lone'));await sleep(1300);
 for(const u of ['https://docs.google.com/document/d/a','https://docs.google.com/document/d/b'])await mk(u);await is('docs.google','Docs,Docs');await sleep(1300);
 await send({assign:[three],title:'Docs'});await sleep(1200);ok('nor was one left behind by a move',await at('lone.example/3')==='Docs'&&await at('lone.example/1')==='-'&&!await left()&&(await steps()).length===2);
 ok('one undo brings back both',await undo()==='Undone.'&&await at('lone')==='Lone,Lone');await sleep(1300);
 const docs=await ev(`chrome.tabGroups.query({title:'Docs'}).then(g=>g[0].id)`);await o(`chrome.tabs.group({groupId:${docs},tabIds:[${three}]})`);ok('a drag out of two teaches one site',await until(async()=>(await steps())[0]?.label==='Dragged lone.example to Docs'));await sleep(1200);ok('and leaves the other alone',!await left()&&(await steps()).length===2);ok('and one undo brings back both there too',await undo()==='Undone.'&&await at('lone')==='Lone,Lone');await sleep(1300);
 await o(`chrome.tabs.ungroup(${three})`);ok('taking one out by hand still counts',await until(async()=>(await prefs()).left?.[three]));await sleep(900);await send({sort:true});await sleep(1200);
 // islands the browser makes
 const home=await mk('http://home.example/1');await sleep(1200);await act(home);const n=(await steps()).length;
 const a1=await link('https://arxiv.org/1');await sleep(1200);ok('a link stays with its page while it has no group to go to',await ev(`Promise.all([${home},${a1}].map(i=>chrome.tabs.get(i))).then(([x,y])=>x.groupId!==-1&&x.groupId===y.groupId)`));
 await link('https://arxiv.org/2');ok('links leave the island for their group',await is('arxiv','Reading,Reading'));await sleep(1300);ok('and the page they came from is left alone',await at('home.example')==='-'&&!await left()&&(await steps()).length===n);
 await ev(`chrome.tabs.query({}).then(ts=>chrome.tabs.remove(ts.filter(t=>t.url.includes('arxiv')).map(t=>t.id)))`);await sleep(900);const p1=await link('https://plain.example/1');await sleep(1300);const isle=await ev(`chrome.tabs.get(${p1}).then(t=>t.groupId)`);await o(`chrome.tabGroups.update(${isle},{title:'Trip'})`);await sleep(2300);await act(await ev(`chrome.tabs.query({url:'about:blank'}).then(t=>t[0].id)`));await mk('http://home.example/2');await ev(`chrome.tabs.reload(${p1}).then(()=>1)`);await mk('https://plain.example/2');await sleep(1200);ok('an island you name is yours',await at('plain.example/1')==='Trip'&&await at('home.example/1')==='Trip');
 const h1=await mk('https://hand.example/1'),h2=await mk('https://hand2.example/1');await sleep(1500);const mine=await o(`chrome.tabs.group({tabIds:[${h1},${h2}]})`);await sleep(900);await mk('https://hand.example/2');await sleep(1200);ok('a nameless group made by hand is left alone',await ev(`chrome.tabs.query({groupId:${mine}}).then(t=>t.length)`)===2);
}catch(e){console.log('FAIL',e.stack)}finally{b?.p.kill();web.closeAllConnections();web.close()}
