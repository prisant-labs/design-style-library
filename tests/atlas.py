"""The Atlas must be a fast way to find a guide, plot a path and try it offline."""
import re
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

remote = len(sys.argv)>1
base = sys.argv[1].rstrip('/')+'/' if remote else Path.cwd().as_uri()+'/'
proofs = Path('_local/verification')
proofs.mkdir(parents=True, exist_ok=True)
errors=[]
requests=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    try:
        page=browser.new_page(offline=not remote, viewport={'width':1440,'height':928}, reduced_motion='reduce')
        page.set_default_timeout(18000 if remote else 5000)
        page.on('pageerror',lambda error:errors.append(str(error)))
        page.on('console',lambda m:errors.append(m.text[:200]) if m.type=='error' else None)
        page.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
        page.on('request',lambda r: requests.append(r.url))
        def loc(sel):
            return page.locator(sel)
        def button(action):
            return loc('[data-act="'+action+'"]:visible').first
        def tile(key):
            return loc('.atTile[data-key="'+key+'"]')
        def keys():
            return loc('.atTile').evaluate_all('nodes=>nodes.map(n=>n.dataset.key)')
        def choice():
            return loc('.atTile[aria-pressed=true]').get_attribute('data-key')
        def steps():
            return loc('.atStops button').evaluate_all('nodes=>nodes.map(n=>n.dataset.id)')
        def shot(label):
            page.mouse.move(0,0)
            page.evaluate('document.fonts.ready')
            loc('.atArt img').evaluate('i=>i.decode()')
            page.screenshot(path=proofs/('atlas-'+label+'.png'))

        page.goto(base+'index.html#atlas')
        loc('.atTile').first.wait_for()
        gids=page.evaluate('guides.map(g=>g.key)')
        assert sorted(keys())==sorted(gids) and len(gids)>=168
        assert len([r for r in requests if '/assets/covers/' in r])<=2
        assert len([r for r in requests if '/assets/atlas.webp' in r])==1
        shot('desktop')
        order=keys()
        assert loc('.atTile[tabindex="0"]').count()==1
        tile(order[0]).focus()
        page.keyboard.press('ArrowRight')
        assert choice()==order[1]
        page.keyboard.press('Enter')
        loc('dialog[open] .guide').wait_for()
        page.keyboard.press('Escape')
        loc('dialog').wait_for(state='hidden')
        assert page.evaluate('document.activeElement.dataset.key')==order[1]
        page.keyboard.press('/')
        assert page.evaluate('document.activeElement.id')=='atlasFind'
        page.fill('#atlasFind','rotulismo')
        assert keys()==order and choice()=='rotulo'
        assert loc('.atTile:not(:disabled)').count()==1
        assert 'rotulismo' not in page.url
        page.fill('#atlasFind','no-match-xxzz123')
        assert loc('.atTile:not(:disabled)').count()==0
        assert loc('.atEmpty').is_visible()
        button('atlasClear').click()
        assert keys()==order
        page.select_option('#atFacet',label='Print Room')
        assert loc('.atTile:not(:disabled)').count()==6
        page.fill('#atlasFind','paper')
        assert 0<loc('.atTile:not(:disabled)').count()<6
        assert keys()==order and 'paper' not in page.url
        button('atlasClear').click()
        assert loc('.atTile:not(:disabled)').count()==len(gids)
        tile('rotulo').click()
        button('atlasSoft').click()
        assert button('atlasSoft').get_attribute('aria-pressed')=='true'
        shot('squint')
        button('atlasSoft').click()
        loc('[data-act=atlasMode][data-id=detail]').click()
        assert sorted(keys())==sorted(order) and order!=keys() and choice()=='rotulo'
        shot('detail')
        loc('[data-act=atlasMode][data-id=color]').click()
        assert keys()==order
        mix=page.evaluate('S.mix.slice()')
        button('atlasStart').click()
        tile('planisphere').click()
        path=steps()
        assert len(set(path))==len(path)==5 and path[0]=='rotulo' and path[-1]=='planisphere'
        assert page.evaluate('S.mix')==mix
        link=page.url
        shot('path')
        button('atlasSheet').click()
        loc('.atPaper img').evaluate_all('imgs=>Promise.all(imgs.map(i=>i.decode()))')
        loc('dialog [data-act=print]:enabled').wait_for()
        assert loc('.atPaper article').count()==5 and loc('.atPaper code').count()==20
        assert loc('.atPaper .atResume').get_attribute('href').endswith('#'+link.split('#')[-1])
        pdf=page.pdf(prefer_css_page_size=True)
        assert len(re.findall(rb'/Type\s*/Page\b',pdf))==1
        (proofs/'atlas-field-sheet.pdf').write_bytes(pdf)
        page.keyboard.press('Escape')
        loc('dialog').wait_for(state='hidden')
        button('atlasSave').click()
        assert set(path)<=set(page.evaluate('S.saved'))
        loc('.atStops button').nth(2).click()
        assert choice()==path[2] and steps()==path
        for width in [320,360,390,535,640,768,820,900,1024,1280,1536,1920]:
            page.set_viewport_size({'width':width,'height':876})
            page.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
            assert sorted(keys())==sorted(gids) and steps()==path and choice()==path[2]
            if width in [320,390,820,1280]:shot(str(width))
        page.goto(link)
        page.reload()
        loc('.atStops button').first.wait_for()
        assert steps()==path
        button('atlasMix').click()
        loc('#working').wait_for()
        assert page.evaluate('S.mix.slice(0,3)')==path[::2]
        page.go_back()
        loc('.atTile').first.wait_for()
        assert steps()==path
        button('atlasEnd').click()
        assert not steps()
        # The plot moves as the collection grows. Bring both drag targets on screen.
        tile('synth').evaluate("el=>el.scrollIntoView({block:'center'})")
        tile('sachplakat').scroll_into_view_if_needed()
        a=tile('sachplakat').bounding_box()
        b=tile('synth').bounding_box()
        assert all(0 < box['y']+10 < page.viewport_size['height'] for box in (a, b))
        page.mouse.move(a['x']+10,a['y']+10)
        page.mouse.down()
        page.mouse.move(b['x']+10,b['y']+10,steps=9)
        page.mouse.up()
        assert len(steps())==5 and steps()[0]=='sachplakat' and steps()[-1]=='synth'
        page.goto(base+'index.html#atlas/wrong/rotulo,rotulo,swan/bad-key')
        page.reload()
        loc('.atTile').first.wait_for()
        assert sorted(keys())==sorted(gids) and not steps()
        page.goto(base+'directory.html#view?set=guides&Features=Print+Room')
        loc('#libSearch').wait_for()
        loc('#bar [data-act=discover]').click()
        loc('.discoverPaths [href="#atlas"]').click()
        loc('.atTile').first.wait_for()
        page.go_back()
        loc('#libSearch').wait_for()
        assert page.evaluate('queue.length')==6
        loc('[data-lib="five"]').click()
        five=page.evaluate('queue.map(g=>g.key)')
        loc('.fiveButtons a[href^="#atlas/"]').click()
        assert steps()==five
        page.go_back()
        loc('#libSearch').wait_for()
        assert page.evaluate('queue.map(g=>g.key)')==five
        assert not errors,errors[:5]
        print('PASS • Atlas coverage, search, keyboard, paths, replay, saves, Mixer and responsive layouts')
    finally:
        browser.close()
