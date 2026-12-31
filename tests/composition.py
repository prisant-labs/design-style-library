"""Three adjustable poster studies. Work in a fresh, offline browser by default."""
from pathlib import Path
from xml.etree import ElementTree as ET
import sys,re
from playwright.sync_api import sync_playwright

remote=len(sys.argv)>1
base=sys.argv[1].rstrip('/')+'/' if remote else Path.cwd().as_uri()+'/'
out=Path('_local/verification')
out.mkdir(parents=True,exist_ok=True)
errors=[]
keys=['swiss-style','art-nouveau','wood']
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    try:
        def tab():
            p=browser.new_page(offline=not remote,viewport={'width':1440,'height':1050},reduced_motion='reduce')
            p.set_default_timeout(16000 if remote else 4500)
            p.on('pageerror',lambda err:errors.append(str(err)))
            p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
            return p
        p=tab()
        def act(name):
            return p.locator('[data-act="'+name+'"]:visible').last
        def getfile(name):
            with p.expect_download() as d:
                act(name).click()
            return d.value.path().read_text('utf8')
        def shot(name,scope='body'):
            p.mouse.move(0,0)
            p.evaluate('document.fonts.ready')
            p.locator(scope).screenshot(path=out/('compose-'+name+'.png'))
        def fits():
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth && (!modal.open||modal.scrollWidth<=modal.clientWidth+1)')
        p.goto(base+'index.html#style/wood')
        p.locator('dialog a[href="#compose/wood"]').click()
        assert p.locator('.cpCard').first.get_attribute('data-key')=='wood'
        p.go_back()
        # A shared style link now returns to the full profile before Explore.
        p.wait_for_selector('dialog[open] .pfIntro')
        assert p.url.endswith('#style/wood') and p.evaluate('current')=='wood'
        p.keyboard.press('Escape')
        p.wait_for_url('**#explore')
        p.wait_for_selector('#query')
        assert p.url.endswith('#explore')
        p.goto(base+'index.html#compose')
        p.wait_for_selector('.cpCard')
        assert p.locator('.cpCard').count()==3
        assert p.locator('#cpTitle').input_value()=='Hidden Flora'
        shot('desk','.cpBench')
        shot('posters','.cpGrid')
        act('cpWall').click()
        p.locator('#cpPlatform').evaluate("e=>e.decode()")
        shot('platform','#cpPlatform')
        act('cpDim').click()
        assert act('cpDim').get_attribute('aria-pressed')=='true'
        with p.expect_download(timeout=25000) as dl:
            act('cpScene').click()
        scene=dl.value.path().read_bytes()
        assert [int.from_bytes(scene[i:i+4],'big') for i in (16,20)]==[3000,1640]
        (out/'compose-night.png').write_bytes(scene)
        p.set_viewport_size({'width':360,'height':820})
        act('cpPlace').click()
        assert 'Ukiyo-e' in p.locator('#cpPlatform').get_attribute('alt')
        p.locator('#cpPlatform').evaluate("e=>e.decode()")
        fits()
        shot('near','dialog')
        p.keyboard.press('Escape')
        p.set_viewport_size({'width':1440,'height':1050})
        for key in keys:
            card=p.locator('.cpCard[data-key="'+key+'"]')
            img=card.locator('img')
            original=img.get_attribute('src')
            control=card.locator('input')
            control.press('Home')
            first=img.get_attribute('src')
            control.press('End')
            last=img.get_attribute('src')
            assert len({first,last,original})==3
            control.press('ArrowLeft')
            opener=card.locator('.cpArt')
            opener.press('Enter')
            assert p.locator('dialog .cpLarge img').get_attribute('src')==img.get_attribute('src')
            act('cpError').click()
            assert p.locator('dialog .cpLarge img').get_attribute('src')!=img.get_attribute('src')
            assert act('cpSVG').is_disabled()
            act('cpError').click()
            p.locator('dialog input[type=range]').press('Home')
            assert img.get_attribute('src')==first
            assert not act('cpSVG').is_disabled()
            act('cpTrace').click()
            assert img.get_attribute('src')!=first
            shot(key,'dialog')
            file=getfile('cpSVG')
            doc=ET.fromstring(file)
            assert doc.attrib['viewBox']=='0 0 600 780'
            assert 'MIT License' in file and 'https://' in file
            assert 'data-trace' not in file and 'Hidden Flora' in file
            assert not re.search(r'<(script|image|foreignObject)\b|\shref=',file)
            if key=='wood':
                with p.expect_download(timeout=25000) as dl:
                    act('cpPNG').click()
                png=dl.value.path().read_bytes()
                assert [int.from_bytes(png[i:i+4],'big') for i in (16,20)]==[2400,3120]
            act('cpTrace').click()
            p.keyboard.press('Escape')
            assert opener.evaluate('el=>el===document.activeElement')
        act('cpMono').click()
        assert p.url.endswith('/0-0-0/mono')
        canary='Été & <Tide> · 春'
        p.fill('#cpTitle',canary)
        p.fill('#cpLine','"><script>throw 9</script>')
        assert all(canary in a for a in p.locator('.cpCard img').evaluate_all('els=>els.map(e=>e.alt)'))
        assert 'Tide' not in p.url and 'Tide' not in p.evaluate("JSON.stringify(localStorage)")
        assert not p.locator('.cpBench script').count()
        shared=tab()
        shared.goto(p.url)
        assert shared.locator('#cpTitle').input_value()=='Hidden Flora'
        assert shared.locator('[data-act=cpMono]').get_attribute('aria-pressed')=='true'
        assert shared.locator('.cpCard input').evaluate_all('els=>els.map(e=>e.value)')==['0']*3
        shared.close()
        p.locator('.cpCard').last.locator('.cpArt').click()
        doc=ET.fromstring(getfile('cpSVG'))
        assert canary in ''.join(doc.itertext())
        assert not any(el.tag.endswith('script') for el in doc.iter())
        p.keyboard.press('Escape')
        act('cpReset').click()
        act('cpProject').click()
        assert p.locator('#cpTitle').input_value()=='Hidden Flora'
        p.fill('#cpTitle','')
        assert 'Hidden Flora' in p.locator('.cpCard img').first.get_attribute('alt')
        p.fill('#cpTitle','W'*36)
        assert p.locator('#cpAdvice').is_visible()
        p.fill('#cpTitle','River Light')
        p.fill('#cpLine','East bank · 21 June')
        folio=getfile('cpBook')
        assert '<script' not in folio and 'River Light' in folio and 'Hidden Flora' not in folio
        path=out/'composition.html'
        path.write_text(folio,'utf8')
        paper=tab()
        paper.goto(path.resolve().as_uri())
        paper.evaluate('Promise.all([...document.images].map(im=>im.decode()))')
        assert paper.locator('img').count()==12
        pdf=paper.pdf(prefer_css_page_size=True,print_background=True,path=out/'composition.pdf')
        assert len(re.findall(rb'/Type\s*/Page\b',pdf))==4
        paper.set_viewport_size({'width':320,'height':800})
        assert paper.evaluate('document.documentElement.scrollWidth<=innerWidth')
        paper.close()
        for w in [320,390,720,820,1080,1560]:
            p.set_viewport_size({'width':w,'height':884})
            fits()
            if w==390:
                p.evaluate('scrollTo(0,0)')
                p.screenshot(path=out/'compose-phone.png')
            for key in keys:
                p.locator('.cpCard[data-key="'+key+'"] .cpArt').click()
                fits()
                if w==390 and key=='art-nouveau':
                    p.screenshot(path=out/'compose-detail.png')
                p.keyboard.press('Escape')
        p.goto(base+'index.html#compose/__proto__/2-800-10/other')
        p.wait_for_selector('.cpCard')
        assert p.locator('.cpCard').first.get_attribute('data-key')=='swiss-style'
        assert p.locator('.cpCard input').evaluate_all('els=>els.every(e=>+e.value>0&&+e.value<+e.max)')
        p.goto(base+'index.html#compose/wood/1-30-61/mono/night/art-nouveau')
        p.wait_for_selector('#cpPlatform')
        assert act('cpDim').get_attribute('aria-pressed')=='true'
        assert 'Art Nouveau' in p.locator('#cpPlatform').get_attribute('alt')
        p.evaluate("Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>{window.copied=s}}})")
        act('cpStationLink').click()
        assert p.evaluate('window.copied').endswith('#compose/wood/1-30-61/mono/night/art-nouveau')
        act('close').click()
        act('cpShare').click()
        assert p.evaluate('window.copied').endswith('#compose/wood/1-30-61/mono')
        for view in ['directory','catalog','wall']:
            p.goto(base+view+'.html#view?set=guides&Features=Poster+Bench')
            p.wait_for_selector('#libList img')
            assert sorted(p.evaluate("queue.map(g=>g.key)"))==sorted(keys)
            p.goto(base+view+'.html#compose/art-nouveau')
            assert p.locator('.cpCard').first.get_attribute('data-key')=='art-nouveau'
            fits()
        p.goto(base+'browse.html')
        p.locator('a[href="index.html#compose/platform"]').first.click()
        p.wait_for_selector('#cpPlatform')
        assert not errors,errors
        print('Poster studies passed. Three controls, repairs, trace, settings links, private copy, SVG, PNG and four print pages.')
    finally:
        browser.close()
