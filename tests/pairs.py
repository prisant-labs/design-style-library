"""Exercise the visual comparisons, cross-script search, SVG files and Mixer."""
import json
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from xml.etree import ElementTree
from playwright.sync_api import sync_playwright

remote = len(sys.argv) > 1
base = sys.argv[1].rstrip('/') + '/' if remote else Path.cwd().as_uri() + '/'
proofs = Path('_local/verification')
proofs.mkdir(parents=True, exist_ok=True)
errors = []
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    try:
        page = browser.new_page(offline=not remote, viewport={'width': 1440, 'height': 1020}, reduced_motion='reduce')
        page.set_default_timeout(15000 if remote else 5000)
        page.on('pageerror', lambda err: errors.append(str(err)))
        page.on('response', lambda response: errors.append(response.url) if response.status >= 400 else None)

        def shot(name):
            page.mouse.move(0, 0)
            page.evaluate("document.fonts.ready")
            page.locator('#status').wait_for(state='hidden')
            page.screenshot(full_page=True, path=proofs / ('pair-' + name + '.png'))

        def ready():
            page.wait_for_selector('.pairStage')
            page.locator('.pairStage img').evaluate_all('imgs=>Promise.all(imgs.map(i=>i.decode()))')
            assert page.locator('.pairStage article').count() == 2
            assert page.locator('.pairStage img').count() == 2

        page.goto(base + 'directory.html#view?set=guides&Features=Editable+SVG')
        page.wait_for_selector('#libSearch')
        def vector_keys():
            more = page.locator('[data-lib=more]')
            while more.is_visible():
                previous = page.evaluate('queue.length')
                more.press('Enter')
                page.wait_for_function('n => queue.length > n', arg=previous)
            return page.evaluate('queue.map(g=>g.key)')

        keys = vector_keys()
        vectors = json.loads(Path('catalog/vector-studies.json').read_text('utf8'))
        comparisons = json.loads(Path('catalog/pairs.json').read_text('utf8'))
        assert set(keys) == {g['key'] for g in vectors}, keys
        pair_keys = {p['key'] for p in comparisons if not p.get('diagram')}
        assert pair_keys and pair_keys <= set(keys)
        shot('directory')
        for query, key in [('型紙', 'katagami'), ('琳派', 'rinpa'), ('afiche chicha', 'chicha'), ('filete porteno', 'filete')]:
            page.fill('#libSearch', query)
            assert page.evaluate('queue.map(g=>g.key)') == [key]
        page.fill('#libSearch', '')
        page.locator('.lOpen[data-id=googie]').first.click()
        page.locator('dialog [href="#pair/googie"]').click()
        ready()
        assert not page.locator('dialog[open]').count()
        assert page.locator('.pairNav .pairRail a').count() >= 12
        page.go_back()
        page.wait_for_selector('#libSearch')
        assert vector_keys() == keys
        page.goto(base + 'browse.html')
        page.locator('a[href$="#pair/googie"]').first.click()
        ready()
        page.evaluate("S.custom.title='Preserved';S.saved=['riso'];persist()")
        original = page.evaluate('S.mix.slice()')
        for key in (k for k in keys if k in pair_keys):
            page.locator('.pairNav .pairRail a[href="#pair/' + key + '"]').click()
            ready()
            assert page.url.endswith('#pair/' + key)
            assert key in page.evaluate('queue.map(g=>g.key)')
            assert page.locator('.pairStage .trace').count() == 2
            toggle = page.locator('[data-act=traces]')
            toggle.press('Enter')
            assert toggle.get_attribute('aria-pressed') == 'true'
            assert page.locator('.pairStage .trace').first.is_visible()
            shot(key)
            if key == 'filete':
                page.locator('.pairStage a[download]').first.click(trial=True)
                page.locator('.pairStage .pairName .name').nth(1).click()
                assert 'Art Nouveau' in page.locator('dialog h1').inner_text()
                page.keyboard.press('Escape')
            for width in [320, 390, 768, 900, 1200]:
                page.set_viewport_size({'width': width, 'height': 915})
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), (key, width)
                if width <= 390:
                    current = page.locator('.pairNav .pairRail a[aria-current]').bounding_box()
                    following = page.locator('.pairNav .pairStep').last.bounding_box()
                    assert current['x'] + current['width'] <= following['x'], (key, width, 'next link covered')
                if width == 390 and key in ('googie', 'geological-section', 'rinpa'):
                    shot(key + '-phone')
                if width in (320, 900):
                    for medium in ['p', 'd', 'w', 'm']:
                        page.select_option('#pairMedium', medium)
                        assert page.locator(f'[data-proof="pair"] .m-{medium}').count()
                        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), (key, width, medium)
            page.set_viewport_size({'width': 1440, 'height': 1020})
            page.locator('.pairStage [data-act=detail][data-id="' + key + '"]').first.click()
            dialog = page.locator('dialog[open]')
            assert dialog.locator('.sourceLook').count() >= 1
            assert dialog.locator('img[src$=".svg"]').first.get_attribute('alt')
            with page.expect_download() as grab:
                dialog.locator('a[download]').click()
            svg = grab.value.path().read_text('utf8')
            assert ElementTree.fromstring(svg).find('{*}desc').text
            assert 'Forma contributors' in svg
            dialog.locator('[data-act=inspect]').first.click()
            assert 'AI illustration' not in dialog.inner_text()
            assert 'Forma' in dialog.inner_text()
            page.keyboard.press('Escape')
            assert page.evaluate('S.mix') == original
            assert page.evaluate('typeof measured(item("' + key + '")).texture[0]') == 'number'
            page.locator('.pairProof .entry').nth(1).click()
            assert page.locator('.pairProof .entry.selected').get_attribute('data-id') == '1'
            page.locator('.pairProof .entry').first.click()
        page.goto(base + 'index.html#pair/luggage-label')
        ready()
        page.locator('.pairStage .bookmark').first.click()
        assert page.evaluate("S.saved.includes('riso') && S.saved.length===2")
        page.locator('.pairMix [data-role="0"]').last.click()
        page.locator('.pairMix [data-role="1"]').first.click()
        picked = page.locator('.pairMix [aria-pressed=true]').evaluate_all('bs=>bs.map(b=>b.dataset.id)')
        assert len(picked) == 3 and len(set(picked)) == 2
        shared = page.url
        assert shared.endswith('/100') or shared.endswith('/101')
        page.reload()
        ready()
        assert page.evaluate('pairs.recipe()') == picked
        assert page.evaluate('S.mix') == original
        page.locator('.pairMix [data-act=brief]').click()
        brief = page.locator('#brief').input_value()
        assert all(name in brief for name in page.evaluate('pairs.recipe().map(allName)'))
        with page.expect_download() as save:
            page.locator('dialog [data-act=prototype]').click()
        with TemporaryDirectory() as folder:
            standalone = Path(folder) / 'proof.html'
            save.value.save_as(standalone)
            proof = browser.new_page(offline=True)
            try:
                proof.goto(standalone.as_uri())
                proof.wait_for_selector('.proof.layout-' + picked[2])
                assert 'Hidden Flora' in proof.locator('body').inner_text()
            finally:
                proof.close()
        page.keyboard.press('Escape')
        page.locator('[data-act=blendPair]').click()
        page.wait_for_selector('#working')
        assert page.evaluate('S.mix') == picked
        assert page.evaluate("S.custom.title==='Preserved'")
        page.go_back()
        ready()
        page.goto(base + 'index.html#pair/googie/oops')
        ready()
        assert page.evaluate('pairs.recipe()') == ['googie', 'streamline', 'googie']
        page.goto(base + 'index.html#pair/missing')
        page.wait_for_selector('.card')
        page.goto(base + 'directory.html#view?set=guides&Features=Interactive+study')
        page.wait_for_selector('#libSearch')
        assert {'riso', 'art-deco', 'cabinet'} <= set(page.evaluate('queue.map(g=>g.key)'))
        assert not errors, errors[:5]
        print('PASS • illustrated comparisons, SVG downloads, translated aliases, responsive traces, guide links, Mixer and history')
    except Exception:
        print(errors[:5])
        page.screenshot(path=proofs / 'pair-error.png')
        raise
    finally:
        browser.close()
