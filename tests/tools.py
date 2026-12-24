"""Find an outcome and get back to the same search. Offline unless given a base URL."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
import json

base=sys.argv[1].rstrip('/')+'/' if len(sys.argv)>1 else Path.cwd().as_uri()+'/'
out=Path('_local/verification')
out.mkdir(parents=True,exist_ok=True)
def records(name):
    return json.loads((Path('catalog')/(name+'.json')).read_text('utf8'))


layers=sum(bool(g.get('layers')) for g in records('vector-studies'))
pairs=records('pairs')
diagrams=sum(bool(pair.get('diagram')) for pair in pairs)
assert layers>=6 and diagrams>=6 and len(pairs)-diagrams>=18
errors=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    try:
        p=browser.new_page(offline=base.startswith('file:'),viewport={'width':1400,'height':882},reduced_motion='reduce')
        p.on('pageerror',lambda err:errors.append(str(err)))
        p.on('response',lambda r:errors.append((r.status,r.url)) if r.status>=400 else None)
        p.set_default_timeout(22000 if base.startswith('https:') else 11000)
        def visit(path):p.goto(base+path)
        def count():return p.locator('.tkGo').count()
        def shot(name):
            p.mouse.move(1,1)
            p.evaluate('document.fonts.ready')
            p.evaluate("Promise.all(Array.from(document.querySelectorAll('.tkArt img')).filter(i=>i.getBoundingClientRect().top<innerHeight).map(i=>i.decode()))")
            p.screenshot(path=out/('tools-'+name+'.png'))
        def search(q):p.fill('#toolSearch',q)
        def clear():p.locator('#toolReset').click()
        def ids():return p.locator('.tkGo').evaluate_all('a=>a.map(el=>el.dataset.tool)')
        def check_width():
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth && [...document.querySelectorAll("#bar a")].every(a=>a.offsetWidth && a.getBoundingClientRect().right<=innerWidth+1)'),p.viewport_size
        visit('index.html#tools')
        p.wait_for_selector('#toolSearch')
        total=count()
        assert total>=18 and len(set(ids()))==total
        assert not p.evaluate('dictionary.length')
        shot('desktop')
        p.keyboard.press('/')
        assert p.evaluate('document.activeElement.id')=='toolSearch'
        for query,tool in [('painting','values'),('pottery','vessel'),('interior design','room'),('book jacket','bindery'),('transparent icon','icon'),('brochure','program'),('ink color','inks'),
                           ('clock','clock'),('csv','ridge'),('diagram','diagrams'),('rótulo','print-room'),
                           ('build a website','mixer'),('photo','picture'),('night palette','night'),
                           ('compare styles','compare'),('mezzotint','diagrams'),('3 clues','clues')]:
            search(query)
            assert tool in ids(),(query,ids())
        search('Bauhaus')
        before_mix=p.evaluate('S.mix.slice()')
        p.locator('.tkPreview').click()
        p.wait_for_selector('.sharedRecipe')
        assert p.evaluate('parts.recipe()')==['bauhaus']*3
        assert p.evaluate('S.mix')==before_mix
        p.go_back()
        p.locator('.tkStyle').click()
        assert p.locator('dialog h1').inner_text()=='Bauhaus'
        p.keyboard.press('Escape')
        search('clock')
        p.keyboard.press('Enter')
        p.wait_for_selector('#signalName')
        p.fill('#signalName','SUN BAY')
        p.keyboard.press('Escape')
        p.go_back()
        assert p.input_value('#toolSearch')=='clock' and p.url.endswith('#tools')
        assert 'SUN BAY' not in p.url
        clear()
        p.select_option('#toolOutput','CSV')
        assert ids()==['ridge']
        p.locator('[data-goal="Discover"]').click()
        assert not count() and p.locator('.tkNone').is_visible()
        clear()
        assert count()==total
        p.locator('[data-goal="Make"]').click()
        p.select_option('#toolOutput','PNG')
        assert sorted(ids())==['compose','print-room','room','values','vessel']
        search('printer <svg onload=bad> Private word')
        assert not count() and p.locator('.tkNone svg[onload]').count()==0
        assert 'Private word' not in p.evaluate("JSON.stringify([location.href,history.state])")
        p.locator('[data-tool-explore]').click()
        assert p.input_value('#query').endswith('Private word') and p.url.endswith('#explore')
        p.go_back()
        assert p.input_value('#toolSearch').endswith('Private word')
        clear()
        for key,n in [('print-room',6),('compose',3),('layers',layers),('diagrams',diagrams),('pairs',len(pairs)-diagrams),('bindery',6),('vessel',6),('values',6),('trails',p.evaluate('editorial.length'))]:
            p.locator('a[href="#tools/'+key+'"]').click()
            p.wait_for_selector('#toolSearch')
            assert count()==n,(key,count())
            assert p.url.endswith('#tools/'+key)
            if key=='layers':
                search('rinpa')
                assert count()==1
                p.locator('.tkGo').click()
                p.wait_for_selector('.partsPage')
                p.go_back()
                assert p.input_value('#toolSearch')=='rinpa'
            p.go_back()
            assert count()==total
            assert p.evaluate('document.activeElement.hash')=='#tools/'+key
        visit('index.html#tools/unknown')
        assert count()==total
        visit('index.html#explore')
        p.fill('#query','gold')
        before=p.locator('#results .cover').count()
        p.keyboard.press('t')
        assert not p.locator('#toolSearch').count()
        p.fill('#query','gold')
        p.keyboard.press('Tab')
        p.keyboard.press('t')
        p.wait_for_selector('#toolSearch')
        search('poster')
        p.locator('[data-tool="compose"]').first.click()
        p.fill('#cpTitle','South Bank')
        p.go_back()
        assert p.input_value('#toolSearch')=='poster'
        p.go_back()
        assert p.input_value('#query')=='gold' and before==p.locator('#results .cover').count()
        p.go_forward()
        p.locator('[data-tool="compose"]').first.click()
        assert p.input_value('#cpTitle')=='South Bank'
        p.set_viewport_size({'width':390,'height':844})
        for name in ['directory','catalog','wall']:
            path=name+'.html#view?set=guides&Family=Signal+systems'
            visit(path)
            p.wait_for_selector('#libSearch')
            before=p.evaluate('queue.map(g=>g.key)')
            assert len(before)==6
            p.locator('#bar a[href="#tools"]').click()
            p.wait_for_selector('#toolSearch')
            p.locator('[data-tool="icon"]').click()
            p.wait_for_selector('.sgGrid')
            p.keyboard.press('Escape')
            p.go_back()
            p.locator('[data-tool-return]').click()
            p.wait_for_selector('#libSearch')
            assert p.evaluate('queue.map(g=>g.key)')==before
            assert p.url.endswith(path)
        visit('directory.html#view?set=guides&Family=Signal+systems')
        p.locator('#bar .tkLaunch').click()
        p.locator('[data-tool="five"]').click()
        p.wait_for_selector('.fiveList')
        assert p.evaluate('queue.length')==5 and 'Family=Signal+systems' in p.url
        p.go_back()
        p.locator('[data-tool="clues"]').click()
        p.locator('[data-clue="pick"]').first.click()
        p.locator('[data-clue="isolate"]').click()
        hands=p.locator('[data-clue="pick"]').evaluate_all('xs=>xs.map(el=>el.dataset.key)')
        assert p.locator('.clueGrid.clue-form.isolating').count()==1
        p.locator('#bar .tkLaunch').click()
        p.locator('[data-tool="clock"]').click()
        p.wait_for_selector('#signalHour')
        p.keyboard.press('Escape')
        p.go_back()
        p.go_back()
        p.wait_for_selector('.clueGrid.clue-form.isolating')
        assert p.locator('[data-clue="pick"]').evaluate_all('xs=>xs.map(el=>el.dataset.key)')==hands
        assert 'Family=Signal+systems' in p.url
        visit('browse.html')
        p.locator('header a[href="index.html#tools"]').click()
        p.wait_for_selector('#toolSearch')
        shot('phone')
        for w in [320,360,390,560,605,780,801,865,940,1005,1110,1240,1560]:
            p.set_viewport_size({'width':w,'height':844})
            check_width()
        p.set_viewport_size({'width':360,'height':760})
        p.locator('[data-tool="picture"]').click()
        p.wait_for_selector('.dropImage')
        p.keyboard.press('Escape')
        assert p.url.endswith('#tools')
        assert not errors,errors[:3]
        print('Visual tools, examples, private searches, output filters, keyboard, history and four app shells passed.')
    finally:
        browser.close()
