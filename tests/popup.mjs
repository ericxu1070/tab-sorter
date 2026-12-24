import {spawn} from 'node:child_process'; import {mkdtempSync} from 'node:fs';
const dir=mkdtempSync(process.cwd()+'/prof-'), ext=process.env.EXT??new URL('../extension',import.meta.url).pathname, sleep=ms=>new Promise(r=>setTimeout(r,ms));
const p=spawn(process.env.CHROMIUM??'/usr/lib/chromium/chromium',['--headless=new','--user-data-dir='+dir,'--remote-debugging-port=9393','--disable-features=DisableLoadExtensionCommandLineSwitch','--load-extension='+ext,'--host-resolver-rules=MAP * 127.0.0.1:9','--no-first-run','https://www.nytimes.com/1'],{stdio:'ignore'});
const list=async()=>(await fetch('http://127.0.0.1:9393/json')).json();
const conn=async t=>{const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);return e=>new Promise(r=>{ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id!==1)return;if(d.error||d.result.exceptionDetails)console.log('CDP',e.slice(0,60),JSON.stringify(d.error??d.result.exceptionDetails.exception?.description).slice(0,200));r(d.result?.result?.value)};ws.send(JSON.stringify({id:1,method:'Runtime.evaluate',params:{expression:e,awaitPromise:true,returnByValue:true}}))})};
const ok=(n,c)=>console.log(c?'PASS':'FAIL',n);
try{let sw;for(let i=0;i<30&&!sw;i++){await sleep(400);try{sw=(await list()).find(t=>t.url.endsWith('/sort.js'))}catch{}}
 const ev=await conn(sw); for(let i=0;i<60&&!(await list()).some(t=>t.url.endsWith('/welcome.html'));i++)await sleep(200); await sleep(700); await ev(`chrome.storage.local.set({groups:["Mail & Calendar","Grad apps","School","Jobs","Cloud","GitHub","AI","Docs","Reading","Social","Shopping","Entertainment","Local","Finance"],paused:false}).then(()=>chrome.tabs.query({})).then(ts=>chrome.tabs.remove(ts.filter(t=>/welcome/.test(t.url||t.pendingUrl)).map(t=>t.id))).then(()=>1)`);
 const mk=u=>ev(`chrome.tabs.create({url:'${u}',active:false,index:99}).then(t=>t.id)`); const gs=()=>ev(`(async()=>{const g=await chrome.tabGroups.query({});return (await chrome.tabs.query({})).map(t=>[t.id,g.find(x=>x.id===t.groupId)?.title??'-',t.url])})()`);
 const at=(v,s)=>v.filter(t=>t[2].includes(s)).map(t=>t[1]).join();
 await mk('https://blog.newsite.example/1'); await sleep(1200); ok('one tab alone stays loose',at(await gs(),'newsite')==='-');
 await mk('https://www.newsite.example/2'); await sleep(1500); ok('two tabs of a site get a group with its name',at(await gs(),'newsite')==='Newsite,Newsite');
 await ev(`chrome.tabs.create({url:chrome.runtime.getURL('popup.html'),active:false}).then(()=>1)`); await sleep(1500);
 const o=await conn((await list()).find(t=>t.url.endsWith('/popup.html'))); // The picture is only for a person to look at. A tab in the background sometimes never paints, so don't wait for it.
 const shot=async f=>{const ws=new WebSocket((await list()).find(t=>t.url.endsWith('/popup.html')).webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);const c=(method,params)=>new Promise(r=>{const id=Math.random()*1e6|0;const l=m=>{const d=JSON.parse(m.data);if(d.id===id){ws.removeEventListener('message',l);r(d.result)}};ws.addEventListener('message',l);ws.send(JSON.stringify({id,method,params}))});const h=await o('document.body.scrollHeight');for(const sc of['dark','light']){await c('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:sc}]});await c('Emulation.setDeviceMetricsOverride',{width:340,height:h,deviceScaleFactor:2,mobile:false});const r=await Promise.race([c('Page.captureScreenshot',{}),sleep(1500)]);if(r)(await import('node:fs')).writeFileSync(`${f}-${sc}.png`,Buffer.from(r.data,'base64'))}ws.close()};
 ok('popup names the site',(await o(`$('make').textContent`))==='Make Nytimes a group');
 await shot('pop1');
 await o(`$('make').click();new Promise(r=>setTimeout(r,1200))`); ok('one tap makes the group from one tab',at(await gs(),'nytimes')==='Nytimes'); ok('button then says so',(await o(`$('make').textContent`))==='Already in Nytimes');
 await mk('https://www.nytimes.com/2'); await sleep(1300); ok('later tabs join it',at(await gs(),'nytimes')==='Nytimes,Nytimes');
 await ev(`chrome.tabGroups.query({title:'Nytimes'}).then(g=>chrome.tabGroups.update(g[0].id,{title:'News'})).then(()=>1)`); await sleep(2200); await mk('https://www.nytimes.com/3'); await sleep(1300); ok('a rename sticks',at(await gs(),'nytimes')==='News,News,News');
 await o(`[...document.querySelectorAll('#chips .chip')].find(c=>c.textContent==='Reading').click();new Promise(r=>setTimeout(r,1200))`); ok('a chip moves the site',at(await gs(),'nytimes')==='Reading,Reading,Reading');
 await ev(`chrome.storage.local.set({learned:{...prefs.learned,'docs.google.com/document/d/1aBcDeFgHiJkLmNoPqRsTuVwXyZ':{title:'A very long hand-made group name',color:'red'}},off:['Shopping']}).then(()=>1)`); await o(`$('advanced').open=true;new Promise(r=>setTimeout(r,400))`); await shot('pop2');
 await o(`document.querySelector('#learned button').click();new Promise(r=>setTimeout(r,400))`); ok('Forget works',(await ev(`Object.keys(prefs.learned).length`))===1);
 await o(`$('perSite').click();new Promise(r=>setTimeout(r,400))`); await mk('https://other.example/1'); await mk('https://other.example/2'); await sleep(1500); ok('switch off: repeat sites stay loose',at(await gs(),'other.example')==='-,-');
 await o(`$('perSite').click();new Promise(r=>setTimeout(r,1500))`); ok('switch on: sorts them at once',at(await gs(),'other.example')==='Other,Other');
 const oid=(await gs()).find(t=>t[2].includes('other.example/2'))[0]; await ev(`chrome.tabs.update(${oid},{url:'https://www.newsite.example/9'}).then(()=>1)`); await sleep(1500); ok('tab leaving a site group moves on',at(await gs(),'newsite.example/9')==='Newsite');
 const n0=(await gs()).length; const act=async u=>{const t=(await gs()).find(t=>t[2].includes(u));await ev(`chrome.tabs.update(${t[0]},{active:true}).then(()=>1)`);await o('render()')};
 await act('newsite.example/9'); ok('manage row shows in a group',await o(`!$('manage').hidden`));
 await o(`$('delete').click();new Promise(r=>setTimeout(r,900))`); let v=await gs(); ok('group deleted, every tab still open',v.length===n0&&!v.some(t=>t[1]==='Newsite'));
 await ev(`chrome.tabs.reload(${v.find(t=>t[2].includes('newsite.example/9'))[0]}).then(()=>1)`); await sleep(1300); ok('deleted group stays gone',!(await gs()).some(t=>t[1]==='Newsite'));
 await o(`$('make').click();new Promise(r=>setTimeout(r,900))`); ok('making it again works',(await gs()).filter(t=>t[1]==='Newsite').length>0);
 await mk('https://pasta.example/1'); await sleep(900); await act('pasta.example'); await o(`$('make').click();new Promise(r=>setTimeout(r,900))`);
 await o(`[...document.querySelectorAll('#learned li')].find(l=>l.textContent.includes('pasta.example')).querySelector('button').click();new Promise(r=>setTimeout(r,900))`); v=await gs(); ok('Forget removes its one-site group, keeps the tab',at(v,'pasta.example')==='-');
 const ren=t=>o(`$('rename').click();$('name').value=${JSON.stringify(t)};$('naming').requestSubmit();new Promise(r=>setTimeout(()=>r($('taken').textContent),900))`);
 await act('newsite.example/9'); await ren('Papers'); await mk('https://www.newsite.example/77'); await sleep(1200); ok('renamed site group keeps its site',at(await gs(),'newsite.example/77')==='Papers');
 ok('taken name refused',(await ren('School')).includes('already have')); await o('render()');
 await act('nytimes.com/3'); await ren('Longreads'); await mk('https://arxiv.org/abs/1'); await sleep(1200); ok('renamed built-in group keeps its rules',at(await gs(),'arxiv')==='Longreads');
}catch(e){console.log('FAIL',e.message)}finally{p.kill()}
