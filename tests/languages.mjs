// Every language has every message, and setup, sorting and the popup work in one left-to-right and one right-to-left language.
// node tests/languages.mjs de   checks only the text of one language
import {readFileSync,readdirSync} from 'node:fs'; import {browser,ok,until,EXT} from './lib.mjs';
const read=l=>JSON.parse(readFileSync(`${EXT}/_locales/${l}/messages.json`,'utf8')), en=read('en');
const base=k=>k.match(/^(.*)_(zero|one|two|few|many|other)$/)?.[1], plural=new Set(Object.keys(en).map(base).filter(b=>b&&en[b+'_other']));
const marks=s=>[...new Set(s.match(/\$\d/g)??[])].sort().join(), norm=s=>s.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
// What it may not be longer than, so it fits where it is shown.
const LIMIT={ext_description:132,sort_mine:32,undo:14,forget:18,save:16,step_you:16,step_groups:22,step_done:16,now:12,minutes_ago:12,hours_ago:12,days_ago:12};
export function problems(l){const m=read(l), out=[], lang=m.lang?.message; let forms;
 if(!lang||lang.replace('-','_')!==l&&!['en','nb'].includes(l))out.push(`lang is "${lang}", expected "${l.replace('_','-')}"`);
 try{forms=new Intl.PluralRules(lang).resolvedOptions().pluralCategories}catch{return [...out,'lang is not a language code']}
 const want=new Set(Object.keys(en).flatMap(k=>plural.has(base(k))?forms.map(f=>`${base(k)}_${f}`):[k]));
 for(const k of want)if(!m[k]?.message?.trim())out.push('missing '+k);
 for(const k in m){const s=m[k].message??''; if(!want.has(k)){out.push('not needed '+k);continue}
  if(Object.keys(m[k]).some(x=>x!=='message'))out.push(k+': only "message" belongs here');
  const from=(en[k]??en[base(k)+'_other']).message, one=plural.has(base(k))&&/_(zero|one|two)$/.test(k), bare=x=>x.split(',').filter(y=>y!=='$1').join();
  if(one?bare(marks(s))!==bare(marks(from)):marks(s)!==marks(from))out.push(`${k}: has ${marks(s)||'no $'}, English has ${marks(from)||'none'}`);
  if(/\$(?!\d)|[<>\u2013\u2014]|\s$|^\s|  /.test(s))out.push(`${k}: stray $, < >, dash or space`);
  if(from.includes('TabsForTabs')&&!s.includes('TabsForTabs'))out.push(k+': TabsForTabs is missing');
  const most=LIMIT[k]??(k.startsWith('group_')&&k!=='group_name'?24:0); if(most&&s.length>most)out.push(`${k}: ${s.length} characters, at most ${most}`);
  if(s.length>Math.max(60,from.length*2.2))out.push(`${k}: much longer than the English`)}
 const groups=Object.keys(en).filter(k=>/^group_/.test(k)&&k!=='group_name'), names=groups.map(k=>norm(m[k]?.message??k)); names.forEach((n,i)=>names.indexOf(n)!==i&&out.push(`${groups[i]} has the same name as ${groups[names.indexOf(n)]}`));
 // the undo bar tells these apart
 for(const [a,b] of [['deleted','switched_off'],['switched_on','switched_off'],['repeat_on','repeat_off'],['undone','undone_partly']])if(m[a]?.message===m[b]?.message)out.push(`${a} and ${b} read the same`);
 return out}
const only=process.argv[2], all=readdirSync(EXT+'/_locales').sort();
if(only){const p=problems(only);console.log(p.join('\n')||'OK');process.exit(p.length?1:0)}
let bad=0;for(const l of all){const p=problems(l);if(p.length){bad++;console.log(l+':',p.slice(0,8).join('; '))}} ok(`${all.length} languages are complete`,!bad);
const src=['popup','import','welcome','backup','sort','rules','profiles'].map(f=>readFileSync(`${EXT}/${f}.js`,'utf8')+(['popup','import','welcome'].includes(f)?readFileSync(`${EXT}/${f}.html`,'utf8'):'')).join('\n');
const used=new Set([...src.matchAll(/data-t(?:-label)?="(\w+)"/g),...src.matchAll(/\bsayN?\(([^()]*)/g)].flatMap(x=>x[0].startsWith('data')?[x[1]]:[...x[1].matchAll(/["`]([a-z_]+)["`]/g)].map(y=>y[1])));
ok('every message used exists',[...used].every(k=>en[k]||en[k+'_other'])&&used.size>120);
const run=async(l,rtl,port)=>{if(!all.includes(l))return;let b;try{const m=read(l),say=k=>m[k].message; process.env.LANGUAGE=l; b=await browser(port,{setup:false,args:['--lang='+l]});
 for(const u of ['https://school.instructure.com/1','https://classroom.google.com/1'])await b.mk(u);
 const o=await b.connect(t=>t.url.endsWith('/welcome.html')); await until(()=>o(`document.querySelectorAll('.profile').length===12`));
 ok(l+': setup page',await o(`document.querySelector('#who h1').textContent`)===say('setup_question')&&await o(`document.documentElement.dir`)===(rtl?'rtl':'ltr'));
 await o(`document.querySelector('.profile').click();$('go').click()`); ok(l+': the group has its name',await b.is('instructure',say('group_school')));
 const id=await b.mk('https://loose.example/1'); await b.idle(); await b.ev(`chrome.runtime.id`);
 const p=await b.page('popup.html'); await p(`chrome.runtime.sendMessage({assign:${id},title:${JSON.stringify(say('group_school'))}})`); ok(l+': a tab joins it',await b.is('loose',say('group_school')));
 const label=await p(`chrome.storage.local.get('history').then(h=>h.history[0].label.replace(/[\\u2068\\u2069]/g,''))`); ok(l+': the step is in words',label===say('moved').replace('$1','loose.example').replace('$2',say('group_school')));
 ok(l+': undo says so',await p(`chrome.storage.local.get('history').then(h=>chrome.runtime.sendMessage({undo:h.history[0].id}))`)===say('undone')&&await b.is('loose','-'));
 }catch(e){console.log('FAIL',l,e.message)}finally{b?.p.kill()}};
await run('de',false,9461); await run('ar',true,9463);
