"""Exercise Print Room on local files and optionally on a hosted base."""
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from xml.etree import ElementTree as ET
from playwright.sync_api import sync_playwright

remote = len(sys.argv) > 1
base = sys.argv[1].rstrip('/') + '/' if remote else Path.cwd().as_uri() + '/'
proofs = Path('_local/verification')
proofs.mkdir(parents=True, exist_ok=True)
keys = ['sachplakat','rotulo','prairie','planisphere','apothecary','gis-layout']
errors = []
with sync_playwright() as pw, TemporaryDirectory() as temp:
    browser = pw.chromium.launch()
    try:
        p = browser.new_page(offline=not remote, viewport={'width':1440,'height':1010}, reduced_motion='reduce')
        p.set_default_timeout(18000 if remote else 5000)
        p.on('pageerror',lambda error: errors.append(str(error)))
        p.on('response',lambda r:errors.append(r.url) if r.status >= 400 else None)
        def loaded():
            p.wait_for_selector('.printRoom.ready')
            p.locator('.printCard img').evaluate_all('a=>Promise.all(a.map(i=>i.decode()))')
            p.evaluate('document.fonts.ready')

        def shot(label):
            p.mouse.move(0,0)
            p.screenshot(path=proofs / ('print-'+label+'.png'), full_page=True)

        p.goto(base+'directory.html#view?set=guides&Features=Print+Room')
        p.wait_for_selector('#libList')
        assert set(p.evaluate('queue.map(g=>g.key)')) == set(keys)
        p.fill('#libSearch','rotulismo')
        assert p.evaluate('queue.map(g=>g.key)') == ['rotulo']
        p.locator('.lOpen[data-id=rotulo]').first.click()
        p.locator('dialog a[href="#print-room/rotulo"]').click()
        loaded()
        assert p.locator('.printCard').first.get_attribute('data-key') == 'rotulo'
        p.go_back()
        p.wait_for_selector('#libList')
        assert p.evaluate('queue.map(g=>g.key)') == ['rotulo']
        p.goto(base+'browse.html')
        p.locator('a[href$="#print-room"]').first.click()
        loaded()
        assert p.locator('.printCard').count()==6
        shot('desktop')
        mix = p.evaluate('S.mix.slice()')
        original = p.locator('.printCard img').evaluate_all('imgs=>imgs.map(i=>i.src)')
        p.locator('[data-act=printExample]').click()
        loaded()
        assert p.locator('#printTitle').input_value()
        p.locator('[data-act=printReset]').click()
        loaded()
        assert p.locator('.printCard img').evaluate_all('imgs=>imgs.map(i=>i.src)') == original
        title = 'Oak & <fir> "\' 星'
        sub = 'clé </text> &#96;'
        p.fill('#printTitle',title)
        p.fill('#printCaption',sub)
        p.locator('[data-act=printInk]').nth(2).press('Enter')
        loaded()
        assert 'Oak' not in p.url and 'Oak' not in p.evaluate('JSON.stringify(localStorage)')
        assert p.evaluate('S.mix') == mix
        for key in keys:
            card=p.locator('.printCard[data-key="'+key+'"]')
            with p.expect_download() as grab:
                card.locator('[data-act=printSVG]').click()
            data=grab.value.path().read_text('utf8')
            svg=ET.fromstring(data)
            assert svg.attrib['viewBox']=='0 0 900 600'
            assert 'Forma contributors' in svg.find('{*}metadata').text
            assert not any(node.tag.endswith(('script','fir','foreignObject','image')) for node in svg.iter())
            assert title in [node.text for node in svg.findall('.//{*}text')]
            assert sub in [node.text for node in svg.findall('.//{*}text')]
            assert not any(name.startswith('on') or name.endswith('href') and not value.startswith('#')
                           for node in svg.iter() for name,value in node.attrib.items())
            assert 'Oak' in card.locator('img').get_attribute('alt')
        p.locator('[data-act=printFocus]').first.click()
        p.wait_for_selector('dialog[open] .printLarge')
        p.fill('#proofTitle','Marea')
        p.keyboard.press('ArrowLeft')
        assert p.locator('dialog #dialog-title').inner_text() == 'Sachplakat'
        p.locator('.printLarge img[alt*="Marea"]').wait_for()
        assert p.locator('#printTitle').input_value() == 'Marea'
        p.locator('dialog [data-act=printPrev]').focus()
        p.keyboard.press('ArrowRight')
        assert p.locator('dialog #dialog-title').inner_text() == 'Rótulo mexicano'
        assert p.locator('#proofTitle').input_value() == 'Marea'
        p.fill('#proofTitle',title)
        p.locator('.printLarge img[alt*="Oak"]').wait_for()
        with p.expect_download() as grab:
            p.locator('dialog [data-act=printPNG]').click()
        png=grab.value.path().read_bytes()
        assert png.startswith(b'\x89PNG') and int.from_bytes(png[16:20],'big')==2700
        assert int.from_bytes(png[20:24],'big')==1800
        p.keyboard.press('Escape')
        p.locator('dialog').wait_for(state='hidden')
        with p.expect_download() as grab:
            p.locator('[data-act=printSheet]').click()
        file=Path(temp)/'sheet.html'
        grab.value.save_as(file)
        sheet=browser.new_page(offline=True)
        try:
            sheet.goto(file.as_uri())
            assert sheet.locator('img').count()==6 and sheet.locator('script').count()==0
            assert sheet.locator('img').evaluate_all('a=>a.every(i=>i.naturalWidth===900)')
            assert 'Oak' in sheet.locator('img').first.get_attribute('alt')
        finally:
            sheet.close()
        p.fill('#printTitle','Snow Moon')
        p.fill('#printCaption','Winter edition')
        for width in [320,390,620,820,1024,1280,1520]:
            p.set_viewport_size({'width':width,'height':920})
            loaded()
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
            if width in (390,1520): shot(str(width))
        p.reload()
        loaded()
        assert not p.locator('#printTitle').input_value()
        p.goto(base+'index.html#print-room/missing')
        loaded()
        assert p.locator('.printCard').count()==6
        p.locator('[data-act=printFocus]').first.click()
        p.locator('dialog [data-act=detail]').first.click()
        assert p.locator('dialog .sourceLook').count() >= 1
        assert not errors,errors[:4]
        print('PASS • Print Room, six sources, local custom text, ink sets, SVG, PNG, offline sheet and responsive layout')
    finally:
        browser.close()
