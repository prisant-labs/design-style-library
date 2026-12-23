"""Two live readings of one drawing, time or profile. Offline unless given a base URL."""
from pathlib import Path
from xml.etree import ElementTree as ET
from playwright.sync_api import sync_playwright
import sys,re

remote=len(sys.argv)>1
base=sys.argv[1].rstrip('/')+'/' if remote else Path.cwd().as_uri()+'/'
out=Path('_local/verification')
out.mkdir(parents=True,exist_ok=True)
keys=['teletext','one-bit','split-flap','seven-segment','punch-card','light-pen']
errors=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    try:
        page=browser.new_page(offline=not remote,viewport={'width':1450,'height':950},reduced_motion='reduce')
        page.set_default_timeout(15000 if remote else 4500)
        page.on('pageerror',lambda error:errors.append(str(error)))
        page.on('response',lambda res:errors.append(res.url) if res.status>=400 else None)
        def visit(s):
            page.goto(base+'index.html#'+s)
        def act(a):
            return page.locator('[data-act="'+a+'"]:visible').first
        def both():
            return page.locator('dialog .signalPicture').evaluate_all(
                "async els=>{await Promise.all(els.map(el=>el.decode()));return els.map(el=>el.src)}")
        def shot(name):
            page.mouse.move(0,0)
            page.evaluate('document.fonts.ready')
            page.screenshot(path=out/('signal-'+name+'.png'))
        def save(button):
            with page.expect_download() as data:
                button.click()
            s=data.value.path().read_text('utf8')
            root=ET.fromstring(s)
            assert 'MIT License' in s and root.find('{*}desc').text
            assert not re.search(r'<(image|script|foreignObject)\b| href=| on[a-z]+=',s)
            return s
        page.goto(base+'directory.html#view?set=guides&Family=Signal+systems')
        page.wait_for_selector('#libSearch')
        assert sorted(page.evaluate('queue.map(g=>g.key)'))==sorted(keys)
        for k in keys:
            page.locator('.lOpen[data-id="'+k+'"]').first.click()
            assert page.locator('dialog .sourceLook').count()>=1
            assert page.locator('dialog h1').inner_text()
            assert '900 600' in save(page.locator('dialog a[download]').first)
            assert page.locator('dialog .pairInvite').count()==1
            assert page.locator('dialog .studyInvite[href$="/edit"]').count()==1
            page.keyboard.press('Escape')
        page.locator('.lOpen[data-id="light-pen"]').first.click()
        page.locator('dialog .studyInvite[href$="/edit"]').click()
        page.wait_for_selector('[data-height]')
        page.keyboard.press('Escape')
        page.go_back()
        page.wait_for_selector('#libSearch')
        assert sorted(page.evaluate('queue.map(g=>g.key)'))==sorted(keys)
        visit('pair/teletext')
        act('openSignal').press('Enter')
        art=both()
        assert len(art)==2
        cell=page.locator('[data-pixel="0"]')
        cell.press('ArrowRight')
        assert page.evaluate('document.activeElement.dataset.pixel')=='1'
        page.keyboard.press('Space')
        assert all(a!=b for a,b in zip(art,both()))
        act('signalUndo').click()
        assert art==both()
        act('signalClear').click()
        assert '0 / 240' in page.locator('#signalCount').inner_text()
        assert len(both())==2
        act('signalReset').click()
        assert art==both()
        page.locator('[data-pixel="0"]').click()
        icon=save(act('signalIcon'))
        assert '0 0 16 15' in icon
        page.keyboard.press('Escape')
        assert act('openSignal').evaluate('el=>el===document.activeElement')
        visit('pair/split-flap/010/edit')
        page.wait_for_selector('#signalHour')
        old=both()
        page.select_option('#signalHour','23')
        page.select_option('#signalMinute','59')
        act('signalTick').click()
        assert page.input_value('#signalHour')=='0' and page.input_value('#signalMinute')=='0'
        page.fill('#signalName','SUN PIER')
        assert all(a!=b for a,b in zip(old,both()))
        assert 'SUN' not in page.url and 'SUN PIER' not in page.evaluate('JSON.stringify(localStorage)')
        assert 'SUN PIER' in save(page.locator('[data-act=signalSave]').first)
        assert '00:00' in save(page.locator('[data-act=signalSave]').last)
        with page.expect_download() as dl:
            act('signalClock').click()
        clock=out/'signal-clock.html'
        dl.value.save_as(clock)
        document=clock.read_text('utf8')
        assert 'SUN PIER' in document and 'Hidden Flora' not in document
        local=browser.new_page(offline=True,timezone_id='UTC',viewport={'width':1360,'height':850})
        local.on('pageerror',lambda error:errors.append(str(error)))
        local.on('request',lambda req:errors.append(req.url) if req.url.startswith('http') else None)
        local.clock.install(time='2026-06-20T23:59:30Z')
        local.goto(clock.resolve().as_uri())
        local.wait_for_selector('img[src]')
        assert local.locator('time').inner_text()=='23:59'
        local.clock.fast_forward(61000)
        assert local.locator('time').inner_text()=='00:00'
        local.evaluate("Promise.all([...document.images].map(i=>i.decode()))")
        assert all('00:00' in a for a in local.locator('img').evaluate_all('imgs=>imgs.map(i=>i.alt)'))
        local.screenshot(path=out/'signal-clock.png')
        local.set_viewport_size({'width':320,'height':720})
        local.get_by_role('button',name='Digits').press('Enter')
        assert local.locator('img:visible').count()==1
        assert local.evaluate('document.documentElement.scrollWidth<=innerWidth')
        local.close()
        page.fill('#signalName','<b>&"')
        assert '00:00' in save(page.locator('[data-act=signalSave]').first)
        page.keyboard.press('Escape')
        visit('pair/punch-card/101/edit')
        page.wait_for_selector('[data-height]')
        old=both()
        assert page.locator('[data-height]').count()==12
        controls=page.locator('[data-height]')
        left=controls.first.bounding_box()
        right=controls.last.bounding_box()
        page.mouse.move(left['x']+left['width']/2,left['y']+left['height']-5)
        page.mouse.down()
        page.mouse.move(right['x']+right['width']/2,right['y']+5,steps=12)
        page.mouse.up()
        with page.expect_download() as dl:
            act('signalCSV').click()
        rows=dl.value.path().read_text('utf8').splitlines()
        assert rows[0]=='point,height' and len(rows)==13
        vals=[int(row.split(',')[1]) for row in rows[1:]]
        assert vals==sorted(vals) and (vals[0],vals[-1])==(0,9),vals
        act('signalUndo').click()
        assert old==both()
        page.locator('[data-height]').nth(2).press('End')
        assert all(a!=b for a,b in zip(old,both()))
        act('signalUndo').click()
        assert old==both()
        act('signalClear').click()
        assert len(both())==2
        page.keyboard.press('Escape')
        for key in keys[::2]:
            visit('pair/'+key+'/010/edit')
            page.wait_for_selector('dialog .signalPicture')
            act('signalReset').click()
            original=both()
            act('signalExample').click()
            assert all(a!=b for a,b in zip(original,both()))
            for w in [1450,320,390,710,800,1024]:
                page.set_viewport_size({'width':w,'height':915})
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth && modal.scrollWidth<=modal.clientWidth+1'),(key,w)
                if w in [390,1450]:shot(key+'-'+str(w))
            for button in page.locator('dialog [data-act=signalSave]').all():
                assert '900 600' in save(button)
            page.keyboard.press('Escape')
            act('traces').click()
            assert page.locator('.pairStage .trace:visible').count()==2
        page.goto(base+'browse.html')
        page.locator('a[href$="#pair/split-flap/010/edit"]').first.click()
        page.wait_for_selector('#signalHour')
        assert page.input_value('#signalName')=='EAST BAY'
        page.keyboard.press('Escape')
        visit('pair/no-signal/000/edit')
        page.wait_for_selector('.card')
        assert not errors,errors[:4]
        print('Six guides, three two-picture editors, keys, layouts, clean SVG and private links passed.')
    finally:
        browser.close()
