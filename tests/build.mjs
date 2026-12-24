import {browser,ok,until} from './lib.mjs'; import {spawnSync} from 'node:child_process'; import {readFileSync,existsSync} from 'node:fs'; import {createHash} from 'node:crypto';
const root=new URL('..',import.meta.url).pathname, here=process.cwd()+'/build', py=(...a)=>spawnSync('python3',[root+'scripts/build.py',...a],{encoding:'utf8'}), hash=f=>createHash('sha256').update(readFileSync(f)).digest('hex');
const names=['chromium','firefox'], zip=(d,n)=>`${here}/${d}/tab-sorter-${n}.zip`;
let r=py('--out',here+'/a'); if(r.status)console.log(r.stderr); ok('zips build',r.status===0);
r=py('--out',here+'/b'); ok('the same source builds the same zips',r.status===0&&names.every(n=>hash(zip('a',n))===hash(zip('b',n))));
for(const n of names)spawnSync('unzip',['-q',zip('a',n),'-d',`${here}/${n}`]);
const m=Object.fromEntries(names.map(n=>[n,JSON.parse(readFileSync(`${here}/${n}/manifest.json`))]));
ok('Chromium manifest',m.chromium.background.service_worker==='sort.js'&&!m.chromium.background.scripts&&!m.chromium.browser_specific_settings&&m.chromium.minimum_chrome_version==='123');
ok('Firefox manifest',m.firefox.background.scripts.at(-1)==='sort.js'&&!m.firefox.background.service_worker&&m.firefox.browser_specific_settings.gecko.strict_min_version==='139.0'&&!m.firefox.minimum_chrome_version);
ok('no tests, scripts or site in the zips',names.every(n=>['tests','scripts','docs','.git','extension'].every(f=>!existsSync(`${here}/${n}/${f}`))));
let b;try{b=await browser(9389,{ext:here+'/chromium',setup:false}); const o=await b.connect(t=>t.url.endsWith('/welcome.html')); for(const u of ['https://school.instructure.com/1','https://classroom.google.com/1'])await b.mk(u);
 await until(()=>o(`typeof finish==='function'&&document.querySelectorAll('.profile').length===12`)); ok('without a pick it means the everyday groups',await o(`prefs.groups.join()===EVERYDAY.join()&&fallback===EVERYDAY`)); await o(`document.querySelector('.profile').click();$('go').click()`); ok('the unzipped Chromium build sorts',await b.is('instructure','School'));
}catch(e){console.log('FAIL',e.message)}finally{b?.p.kill()}
