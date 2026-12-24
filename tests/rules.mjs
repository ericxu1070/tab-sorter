import {readFileSync} from 'node:fs';
const EXT=process.env.EXT??new URL('../extension',import.meta.url).pathname;
const chromeStub={storage:{local:{get:async d=>d},onChanged:{addListener(){}}}};
const sites=readFileSync(EXT+'/sites.js','utf8');
const src=readFileSync(EXT+'/rules.js','utf8')+';prefs.groups=["Mail & Calendar","Grad apps","School","Jobs","Cloud","GitHub","AI","Docs","Reading","Social","Shopping","Entertainment","Local","Finance"];';
const off=';prefs.perSite=false;';
const f=new Function('chrome',sites+src+';prefs.perSite=false;return ruleFor')(chromeStub);const groups=new Function('chrome',sites+src+';return [RULES.map(r=>r[0]),Object.keys(SITES),CLUES.map(c=>c[0])]')(chromeStub); let bad=0,n=0;
for(const [url,title,want] of [
 
 
 ['https://github.com/ana/thesis','x','GitHub'],['https://gist.github.com/a','x','GitHub'],
 ['https://accounts.google.com/v3/signin?continue=https://mail.google.com/mail','Sign in',undefined],
 ['https://mail.google.com/mail/u/0/','Inbox','Mail & Calendar'],['https://calendar.notion.so/','x','Mail & Calendar'],
 ['https://www.google.com/search?q=github+skills','x','Reading'],['https://www.google.com/maps','x',undefined],
 ['https://papers.ssrn.com/sol3/papers.cfm','x','Reading'],['https://arxiv.org/pdf/2312.09926','x','Reading'],
 ['https://onlinelibrary.wiley.com/doi/1','x','Reading'],
 
 ['https://www.gradescope.com/courses/1','x','School'],['https://applygrad.state.edu/apply/','x','Grad apps'],['https://apply-psd.uchicago.edu/','x','Grad apps'],['https://gradapp.berkeley.edu/apply','x','Grad apps'],
 ['https://www.linkedin.com/jobs/view/1','x','Jobs'],['https://www.linkedin.com/feed/','x','Social'],['https://careers-sig.icims.com/','x','Jobs'],
['https://x.com/a','x','Social'],
 ['https://claude.ai/new','x','AI'],['https://docs.google.com/document/d/1','x','Docs'],['http://localhost:3000/','x','Local'],
 ['https://connect.secure.wellsfargo.com/','x','Finance'],['https://finviz.com/screener.ashx','x','Finance'],['https://www.google.com/finance/quote/A','x','Finance'],['https://www.tradingview.com/chart/','x','Finance'],['https://www.researchgate.net/publication/1_X','(PDF) X','Reading'],['https://www.mdpi.com/1','x','Reading'],['https://huggingface.co/a','x','AI'],
 ['https://unknown-press.example/doi/full/10.1234/abc','x','Reading'],['https://www.nvidia.com/en-us/careers/','x','Jobs'],
 ['https://accounts.youtube.com/x','x',undefined],['https://login.state.edu/','x',undefined],['https://www.netflix.com/browse','x','Entertainment'],['https://newblog.example/p','Bread',undefined],['','x',undefined],['about:blank','',undefined]]){n++;const g=f({url,title});if(g!==want){bad++;console.log('FAIL',url,g,'want',want)}}
console.log(bad?'FAIL':'PASS',`rules ${n-bad}/${n}`);
console.log([...groups[1],...groups[2]].every(g=>groups[0].includes(g))?'PASS':'FAIL','every list maps to a real group');

const L=new Function('chrome',sites+src+';return {prefs,learnKey,ruleFor}')(chromeStub); const eq=(n,a,b)=>console.log(a===b?'PASS':'FAIL',n,a===b?'':`${a} want ${b}`);
eq('key: site',L.learnKey('https://www.nytimes.com/2026/a.html'),'nytimes.com');
eq('key: one repo only',L.learnKey('https://github.com/a/b/issues/3'),'github.com/a/b');
eq('key: github profile not learned',L.learnKey('https://github.com/a'),undefined);
eq('key: google search not learned',L.learnKey('https://www.google.com/search?q=x'),undefined);
eq('key: one doc',L.learnKey('https://docs.google.com/document/u/0/d/ID/edit'),'docs.google.com/document/d/ID'.split('/').slice(0,4).join('/'));
eq('key: file folder',L.learnKey('file:///home/a/b/c.html'),'file:/home/a/b');
eq('key: port kept',L.learnKey('http://devbox:4777/#/'),'devbox:4777');
eq('key: chrome pages not learned',L.learnKey('chrome://extensions/'),undefined);
L.prefs.perSite=false;
L.prefs.learned={'github.com/a/b':{title:'Thesis'},'nytimes.com':{title:'News'},'foo.com/x':{title:'Jobs'}};
const T=(u)=>L.ruleFor({url:u,title:''});
eq('learned repo',T('https://github.com/a/b/pull/1'),'Thesis'); eq('sibling repo unaffected',T('https://github.com/a/bc'),'GitHub');
eq('learned subdomain',T('https://cooking.nytimes.com/1'),'News'); eq('path only',T('https://foo.com/y'),undefined);
L.prefs.off=['News']; eq('group off',T('https://nytimes.com/'),undefined);
const N=new Function('chrome',sites+src+';return {siteLabel,siteTitle,newGroupFor,ruleFor,learnKey}')(chromeStub);
for(const [h,w] of [['cooking.nytimes.com','nytimes'],['bbc.co.uk','bbc'],['ana.github.io','ana'],['devbox:4777','devbox:4777'],['127.0.0.1:80','127.0.0.1:80'],['t.co','t'],['x.ai','x']]) eq('label '+h,N.siteLabel(h),w);
eq('title spelled like the page',N.siteTitle({url:'https://stackoverflow.com/q/1',title:'How to x - Stack Overflow'}),'Stack Overflow');
eq('title fallback',N.siteTitle({url:'https://www.nytimes.com/',title:'News'}),'Nytimes');
eq('repo group',N.newGroupFor({url:'https://github.com/a/b/pull/1',title:''}).title,'b');
eq('google keeps mail safe',N.newGroupFor({url:'https://www.google.com/search?q=1',title:''}).key,'google.com/search');
eq('chrome page has none',N.newGroupFor({url:'chrome://settings',title:''}),undefined);
eq('unknown site falls to its name',N.ruleFor({url:'https://a.newblog.example/',title:''}),'Newblog'); eq('sign-in left alone',N.ruleFor({url:'https://login.newblog.example/',title:''}),undefined);
eq('nobody picked: everyday groups',new Function('chrome',readFileSync(EXT+'/sites.js','utf8')+readFileSync(EXT+'/rules.js','utf8')+';return fallback===EVERYDAY&&prefs.groups===null&&!inUse("School")&&inUse("Travel")')(chromeStub),true);
const en=JSON.parse(readFileSync(EXT+'/_locales/en/messages.json','utf8')), say=(k,...p)=>en[k].message.replace(/\$(\d)/g,(_,i)=>p[i-1]);
const B=new Function('chrome','say',sites+src+readFileSync(EXT+'/backup.js','utf8')+';return {readBackup,makeBackup,prefs}')({...chromeStub,runtime:{getManifest:()=>({version:'2.0'})}},say);
Object.assign(B.prefs,{learned:{'github.com/a/b':{title:'Thesis',color:'red'},'file:/home/a/b%20c':{title:'X',color:'grey'},'devbox:4777':{title:'X',color:'blue'}},off:['News'],names:{Reading:'Papers'}});
const file=B.makeBackup(), good=JSON.parse(file); eq('backup comes back the same',JSON.stringify(B.readBackup(file)),JSON.stringify(good.settings));
const S=(o)=>JSON.stringify({...good,settings:{...good.settings,...o}});
const refuse={'not json':'{','wrong app':JSON.stringify({...good,app:'x'}),'newer format':JSON.stringify({...good,format:2}),'array':'[]','null':'null','extra setting':S({paused:true}),'missing setting':JSON.stringify({...good,settings:{off:[]}}),
 'bad color':S({learned:{'a.com':{title:'A',color:'url(x)'}}}),'extra field':S({learned:{'a.com':{title:'A',color:'red',x:1}}}),'bad key':S({learned:{'https://a.com/?q':{title:'A',color:'red'}}}),'proto key':file.replace('"devbox:4777"','"__proto__"'),
 'empty title':S({off:[' ']}),'unknown group':S({groups:['Nope']}),'no groups':S({groups:[]}),'group twice':S({groups:['AI','AI']}),'unknown rename':S({names:{Nope:'x'}}),'number for a switch':S({perSite:1})};
const got=Object.entries(refuse).filter(([,t])=>{try{B.readBackup(t);return true}catch(e){return e.constructor!==Error}}).map(([n])=>n); eq('damaged backups refused',got.join(),'');
const U=new Function('chrome',sites+src+';return {unicode,keyName,siteLabel,newGroupFor,SIGN_IN,prefs}')(chromeStub), {domainToASCII}=await import('node:url');
eq('international names',['bücher','münchen','はじめよう','भारत','a-b-ü','中文网'].filter(d=>U.unicode(domainToASCII(d))!==d).join(),''); eq('site label in its own script',U.siteLabel('www.xn--bcher-kva.de'),'bücher'); eq('damaged international names',['xn--99999999','xn--','xn---','xn--a-','xn--!!','xn--'+'z'.repeat(59),'xn--'+'9'.repeat(58)+'a'].every(d=>typeof U.unicode(d)==='string'),true); let calls=0;for(let i=0;i<20000;i++){U.unicode('xn--'+Array.from({length:1+i%50},()=>'abcdefghijklmnopqrstuvwxyz0123456789-'[Math.random()*37|0]).join(''));calls++} eq('random ones never hang',calls,20000);
eq('taught folder reads well',U.keyName('file:/home/My%20Notes/100%'),'/home/My Notes/100%'); eq('gouv.fr sites stay apart',U.siteLabel('impots.gouv.fr'),'impots'); eq('X home is X',U.newGroupFor({url:'https://x.com/home',title:'Home / X'}).title,'X');
U.prefs.groups=['Docs'];eq('a repo called docs is not Docs',U.newGroupFor({url:'https://github.com/facebook/docs',title:''}).title,'facebook/docs'); eq('authorsguild is no sign-in page',U.SIGN_IN.test('authorsguild.org')||!U.SIGN_IN.test('auth0.a.com')||!U.SIGN_IN.test('accounts.google.com'),false);
eq('odd host names',U.newGroupFor({url:'http://constructor/1',title:''}).title,'Constructor');
