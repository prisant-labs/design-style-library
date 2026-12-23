"""Layer-by-layer reading, selection links and editable downloads on disk and Pages."""
from pathlib import Path
import json
import sys
from xml.etree import ElementTree
from playwright.sync_api import sync_playwright

remote = len(sys.argv) > 1
base = sys.argv[1].rstrip('/') + '/' if remote else Path.cwd().as_uri() + '/'
out = Path('_local/verification')
out.mkdir(parents=True, exist_ok=True)
keys = [g['key'] for g in json.loads(Path('catalog/vector-studies.json').read_text('utf8')) if g.get('layers')]
assert len(keys) >= 6
errors = []

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    try:
        p = browser.new_page(offline=not remote, viewport={'width': 1440, 'height': 970}, reduced_motion='reduce')
        p.set_default_timeout(18000 if remote else 6000)
        p.on('pageerror', lambda err: errors.append(str(err)))
        p.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
        p.goto(base+'directory.html#view?set=guides&Features=Open+layers')
        p.wait_for_selector('#libSearch')
        assert set(p.evaluate('queue.map(i=>i.key)')) == set(keys)
        p.locator('.lOpen[data-id=rinpa]').first.click()
        p.locator('dialog a[href="#layers/rinpa"]').click()
        p.wait_for_selector('.partsReady')
        p.go_back()
        p.wait_for_selector('#libSearch')
        assert set(p.evaluate('queue.map(i=>i.key)')) == set(keys)
        p.goto(base+'index.html#layers/rinpa/invalid')
        p.wait_for_selector('.partsReady')
        assert p.locator('.partsToggle[aria-pressed=true]').count() == 3
        original = p.evaluate('S.mix.slice()')
        p.evaluate("S.custom.title='Fictional private brief';persist()")
        for key in keys:
            p.locator(f'.partsRail [href="#layers/{key}"]').click()
            p.wait_for_selector('.partsReady')
            assert p.locator('.partsToggle').count() == 3
            p.locator('.partsToggle').first.press('Space')
            assert p.url.endswith('/011')
            p.locator('.partsSolo').nth(1).click()
            assert p.url.endswith('/010')
            p.locator('[data-act=compareLayers]').click()
            slider = p.locator('#partsSlider')
            assert slider.evaluate('el=>el===document.activeElement')
            slider.press('Home')
            assert slider.input_value() == '0'
            slider.press('End')
            assert slider.input_value() == '100'
            p.locator('[data-act=compareLayers]').click()
            p.reload()
            p.wait_for_selector('.partsReady')
            assert p.locator('.partsToggle[aria-pressed=true]').count() == 1
            p.locator('.partsImage').evaluate('img=>img.decode()')
            with p.expect_download() as save:
                p.locator('[data-act=saveLayers]').click()
            svg = save.value.path().read_text('utf8')
            root = ElementTree.fromstring(svg)
            ids = [g.get('id') for g in root.findall('.//{*}g') if g.get('id','').startswith('study-')]
            assert ids == ['study-2'], (key, ids)
            assert root.find('.//{*}g[@id="study-2"]').get('aria-label')
            assert root.find('{*}metadata').text.strip() == Path('LICENSE').read_text('utf8').strip()
            assert 'Fictional private brief' not in svg and 'Fictional' not in p.url
            p.locator('.partsToggle').nth(1).click()
            assert p.url.endswith('/000')
            p.locator('[data-act=resetLayers]').click()
            assert p.locator('.partsToggle[aria-pressed=true]').count() == 3
            p.locator('.partsImage').evaluate('img=>img.decode()')
            for width in (320,390,768,1024,1440):
                p.set_viewport_size({'width':width,'height':920})
                assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(key,width)
                if key == 'rinpa' and width in (390,1440):
                    p.screenshot(path=out/f'layers-{width}.png',full_page=True)
            assert p.evaluate('S.mix') == original
            p.locator('.partsPage a[href="#pair/'+key+'"]').click()
            p.wait_for_selector('.pairStage')
            p.locator('.pairStage a[href="#layers/'+key+'"]').click()
            p.wait_for_selector('.partsReady')
        p.locator('.partsToggle').nth(1).click()
        p.locator('[data-act=compareLayers]').click()
        p.screenshot(path=out/'layers-compare.png')
        p.locator('.partsPage [data-act=detail]').first.click()
        assert p.locator('dialog .sourceLook').count() >= 1
        p.keyboard.press('Escape')
        p.goto(base+'index.html#layers/missing/011')
        p.wait_for_selector('.card')
        assert not errors, errors[:5]
        print('PASS •',len(keys),'layer studies, filters, keyboard, reveal, export, replays, privacy and pair links')
    except Exception:
        p.screenshot(path=out/'layers-error.png')
        raise
    finally:
        browser.close()
