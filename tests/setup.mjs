import {spawn} from 'node:child_process'; import {mkdtempSync} from 'node:fs';
const dir=mkdtempSync(process.cwd()+'/prof-'), ext=process.env.EXT??new URL('../extension',import.meta.url).pathname, sleep=ms=>new Promise(r=>setTimeout(r,ms));
const p=spawn(process.env.CHROMIUM??'/usr/lib/chromium/chromium',['--headless=new','--user-data-dir='+dir,'--remote-debugging-port=9395','--disable-features=DisableLoadExtensionCommandLineSwitch','--load-extension='+ext,'--host-resolver-rules=MAP * 127.0.0.1:9','--no-first-run','https://www.nytimes.com/1'],{stdio:'ignore'});
const list=async()=>(await fetch('http://127.0.0.1:9395/json')).json();
const conn=async t=>{const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);return e=>new Promise(r=>{ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id!==1)return;if(d.error||d.result.exceptionDetails)console.log('CDP',e.slice(0,60),JSON.stringify(d.error??d.result.exceptionDetails.exception?.description).slice(0,200));r(d.result?.result?.value)};ws.send(JSON.stringify({id:1,method:'Runtime.evaluate',params:{expression:e,awaitPromise:true,returnByValue:true}}))})};
const ok=(n,c)=>console.log(c?'PASS':'FAIL',n);
try{let sw;for(let i=0;i<30&&!sw;i++){await sleep(400);try{sw=(await list()).find(t=>t.url.endsWith('/sort.js'))}catch{}}
 const ev=await conn(sw); for(let i=0;i<60&&!(await list()).some(t=>t.url.endsWith('/welcome.html'));i++)await sleep(200); await sleep(700); 
 const cs=()=>ev('chrome.storage.local.get()');
 ok('new install opens setup',(await list()).some(t=>t.url.endsWith('/welcome.html'))); ok('paused until setup',(await cs()).paused===true);
 const mk=u=>ev(`chrome.tabs.create({url:'${u}',active:false}).then(t=>t.id)`);
 for(const u of ['https://school.instructure.com/courses/1','https://classroom.google.com/c/1','https://docs.google.com/document/d/a','https://docs.google.com/document/d/b','https://console.acme.example/a','https://console.acme.example/b'])await mk(u); await sleep(1500);
 ok('nothing moves before setup',(await ev('chrome.tabGroups.query({}).then(g=>g.length)'))===0);
 const o=await conn((await list()).find(t=>t.url.endsWith('/welcome.html')));
 ok('twelve profiles',(await o(`document.querySelectorAll('.profile').length`))===12);
 await o(`document.querySelector('.profile').click()`); ok('student gets School first',(await o(`$('picked').firstElementChild.textContent`)).startsWith('School'));
 ok('only described groups offered',await o(`[...document.querySelectorAll('#picked .chip, #more .chip')].every(c=>c.textContent in ABOUT)`));
 await o(`[...$('more').children].find(c=>c.textContent==='Jobs').click();$('picked').children[5].querySelector('input').click()`);
 await o(`$('go').click();new Promise(r=>setTimeout(r,1800))`); const c=await cs(); ok('choices saved',c.groups.join()==='School,Mail & Calendar,Docs,Reading,AI,Entertainment,Finance,Jobs'&&!c.paused);
 const g=(await ev('chrome.tabGroups.query({}).then(g=>g.map(x=>x.title))')).sort().join(); ok('sorted: '+g,g==='Acme,Docs,School'); console.log('  title:',await o(`$('done-title').textContent`));
 ok('investor charts go to Markets, others to Finance',await ev(`(()=>{const k=prefs.groups;prefs.groups=PROFILES.find(p=>p.id==='investor').groups;const t={url:'https://finviz.com/',title:''};const a=builtInGroup(t);prefs.groups=k;return a==='Markets'&&builtInGroup(t)==='Finance'})()`));
 ok('cloud not used for a student',(await ev(`String(builtInGroup({url:'https://vercel.com/',title:''}))`))==='undefined');
 ok('every profile group exists',await ev(`PROFILES.every(p=>p.groups.every(t=>RULES.some(r=>r[0]===t)&&t in ABOUT))&&Object.keys(ABOUT).every(t=>RULES.some(r=>r[0]===t))&&fallback.every(t=>RULES.some(r=>r[0]===t))`));
}catch(e){console.log('FAIL',e.message)}finally{p.kill()}
