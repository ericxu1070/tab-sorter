import sys,os
from playwright.sync_api import sync_playwright
E=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'; out=E+'design/'; chk='chk-'
import json,time
MOCK='''(()=>{const M='''+json.dumps(json.load(open(E+'_locales/en/messages.json'))).replace('%','%%')+''',st=%s,ls=[],G=%s,T=%s;const f=(o,q)=>Object.entries(q).every(([k,v])=>['currentWindow','windowId','pinned','active'].includes(k)||o[k]===v);
globalThis.chrome={i18n:{getMessage:(k,p=[])=>(M[k]?.message??'').replace(/\\$(\\d)/g,(_,n)=>p[n-1])},storage:{local:{get:async d=>({...d,...st}),set:async o=>{const c={};for(const k in o){st[k]=o[k];c[k]={newValue:o[k]}}ls.forEach(f=>f(c))}},session:{get:async()=>(%s)},onChanged:{addListener:f=>ls.push(f)}},runtime:{sendMessage:async()=>true},windows:{WINDOW_ID_NONE:-1,getCurrent:async()=>({id:1}),getAll:async()=>[{id:1,incognito:false}]},tabGroups:{query:async()=>G},tabs:{group(){},query:async q=>T.filter(t=>f(t,q)),create(){},getCurrent:async()=>T[0],remove(){}}}})()'''
ago=lambda label,minutes:dict(id=label,label=label,at=int(time.time()*1000)-minutes*60000)
def g(*n): return [dict(id=i+1,title=t,color=c,windowId=1) for i,(t,c) in enumerate(n)]
tab=lambda u,t,gid=-1:dict(id=1,url=u,title=t,groupId=gid,active=True,windowId=1)
G=g(('School','yellow'),('Docs','blue'),('Mail & Calendar','red'),('Reading','orange'))
stud=dict(groups=["School","Mail & Calendar","Docs","Reading","AI","Social","Entertainment","Finance"])
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
    def page(html,st,G_,T,w,h=300,scheme='dark',session={}):
        c=b.new_context(viewport=dict(width=w,height=h),device_scale_factor=2,color_scheme=scheme); q=c.new_page(); errs=[]
        q.on('pageerror',lambda e:print('PAGEERROR',html,e)); q.add_init_script(MOCK%(json.dumps(st),json.dumps(G_),json.dumps(T),json.dumps(session))); q.goto('file://'+E+html); q.wait_for_timeout(150); return q
    def over(q,n):
        r=q.evaluate("[document.documentElement.scrollWidth,innerWidth,[...document.querySelectorAll('body *')].filter(e=>e.offsetParent&&e.getBoundingClientRect().right>innerWidth+1).length]")
        if r[0]>r[1] or r[2]: print('OVERFLOW',n,r)
    new=dict(groups=stud['groups'],paused=True)
    many=[dict(id=i,url='https://x.example/',title='x',groupId=1+i%4,active=i==0,windowId=1) for i in range(14)]
    ids=['student','work','everyday','developer','designer','researcher','teacher','investor','creator','business','jobs','gamer']
    food=tab('https://www.seriouseats.com/a','Best weeknight pasta - Serious Eats'); canv=tab('https://school.instructure.com/courses/1','Biology 20A: Modules',1)
    S=sys.argv[1]; d=out+S+'/'
    q=page('welcome.html',new,G,many,880,860,S); q.screenshot(path=d+'who.png',full_page=True); over(q,'who')
    for i,name in enumerate(ids):
        q.evaluate("show('who')"); q.locator('.profile').nth(i).click(); q.mouse.move(0,0); q.wait_for_timeout(60); q.set_viewport_size(dict(width=880,height=1000)); q.screenshot(path=d+name+'.png'); over(q,name)
    q.evaluate("show('who')"); q.locator('.profile').first.click(); q.set_viewport_size(dict(width=880,height=560)); q.locator('#go').click(); q.wait_for_timeout(150); q.screenshot(path=d+'done.png'); over(q,'done')
    q=page('welcome.html',new,G,many,390,800,S); q.screenshot(path=f'chk-{S}-who.png'); over(q,'n-who'); q.locator('.profile').first.click(); q.screenshot(path=f'chk-{S}-st.png'); over(q,'n-st'); q.locator('#go').click(); q.wait_for_timeout(100); q.screenshot(path=f'chk-{S}-done.png')
    def pop(name,st,T,act=None,session={},G=G):
        q=page('popup.html',st,G,[T],340,300,S,session)
        if act: q.locator(act).click(); q.wait_for_timeout(80)
        h=q.evaluate('document.body.offsetHeight'); q.set_viewport_size(dict(width=340,height=h)); q.screenshot(path=d+name+'.png'); over(q,name)
    pop('pop-new',stud,food); pop('pop-in',stud,canv); pop('pop-rename',stud,canv,'#rename')
    pop('pop-advanced',{**stud,'learned':{'seriouseats.com':dict(title='Serious Eats',color='red'),'github.com/ana/thesis':dict(title='School',color='yellow')},'off':['Entertainment']},canv,'summary')
    done=[dict(ago('Deleted Reading',0),note="It stays off."),ago('Moved seriouseats.com to Cooking',6),ago('Renamed Docs to Essays',50),ago('Finished setup',2900)]
    gone=g(('School','yellow'),('Docs','blue'),('Mail & Calendar','red')); later=g(('School','yellow'),('Essays','blue'),('Mail & Calendar','red'),('Cooking','red'))
    pop('pop-undo',{**stud,'off':['Reading'],'history':done[:1]},food,G=gone); pop('pop-recent',{**stud,'off':['Reading'],'names':{'Docs':'Essays'},'learned':{'seriouseats.com':dict(title='Cooking',color='red')},'history':done},{**food,'groupId':4},'summary',G=later); pop('pop-unsupported',stud,food,session=dict(noGroups=True))
    q=page('import.html',stud,G,many,880,420,S); q.screenshot(path=d+'import.png'); over(q,'import')
    pop('pop-paused',new,food); pop('pop-none',stud,tab('chrome://settings/','Settings'))
    b.close()
