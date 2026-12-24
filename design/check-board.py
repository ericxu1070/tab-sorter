import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
    for w,h in((1440,900),(390,800)):
        q=b.new_page(viewport=dict(width=w,height=h)); q.on('pageerror',lambda e:print('ERR',e)); q.goto('file://'+os.path.join(os.path.dirname(os.path.abspath(__file__)),'index.html')); q.wait_for_timeout(500)
        q.screenshot(path=f'b{w}.png')
        print(w,q.evaluate("[document.documentElement.scrollWidth,board.offsetWidth,board.offsetHeight,pct.textContent,[...document.images].every(i=>!i.src||i.naturalWidth)]"))
        if w>1000:
            q.locator('#jump button').nth(1).click(); q.wait_for_timeout(200); q.screenshot(path='b-prof.png')
            q.locator('#jump button').nth(3).click(); q.wait_for_timeout(200); q.screenshot(path='b-pop.png')
            q.locator('#theme').click(); q.wait_for_timeout(500); q.screenshot(path='b-pop2.png'); q.locator('#theme').click()
            q.locator('#loose .shot').click(); print('dialog',q.evaluate('big.open')); q.keyboard.press('Escape')
            q.locator('#fit').click(); q.set_viewport_size(dict(width=3000,height=2600)); q.wait_for_timeout(100); q.locator('#fit').click(); q.wait_for_timeout(200); q.screenshot(path='b-all.png')
    b.close()
