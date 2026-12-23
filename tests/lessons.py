"""Interactive lessons, public routing, source-bearing SVG and Mixer handoff."""
from pathlib import Path
from xml.etree import ElementTree
from playwright.sync_api import sync_playwright
import sys

out = Path('_local/verification')
out.mkdir(parents=True, exist_ok=True)
live = len(sys.argv) > 1
base = sys.argv[1].rstrip('/') + '/' if live else Path.cwd().as_uri() + '/'
errors = []

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    try:
        page = browser.new_page(offline=not live, viewport={'width': 1440, 'height': 1050}, reduced_motion='reduce')
        page.set_default_timeout(15000 if live else 5000)
        page.on('pageerror', lambda err: errors.append(str(err)))
        page.on('response', lambda r: errors.append(r.status) if r.status >= 400 else None)

        def shot(name):
            page.mouse.move(0, 0)
            page.evaluate('document.fonts.ready')
            page.screenshot(path=out / ('lesson-' + name + '.png'), full_page=True)

        def tap(name):
            page.locator('[data-study="' + name + '"]').first.click()

        def plate():
            return page.locator('#plate svg').first.evaluate('s=>s.outerHTML')

        page.goto(base + 'browse.html')
        assert page.locator('a[href*="#lesson/"]').count() >= 3
        for key, role in [('art-deco', 2), ('riso', 1), ('cabinet', 2)]:
            page.goto(base + 'index.html#lesson/' + key)
            page.wait_for_selector('#plate svg')
            assert page.evaluate('page') == 'lesson'
            assert page.locator('.lessonSources a').count() >= 1
            start = plate()
            page.locator('#status').wait_for(state='hidden')
            shot(key)
            page.locator('#adjustStudy').focus()
            page.keyboard.press('Home')
            assert plate() != start
            tap('reset')
            assert plate() == start
            for index in range(3):
                page.locator('[data-study="preset"]').nth(index).click()
                page.locator('[data-study="point"]').nth(index).click()
                assert page.locator('.lessonMark').count() == 1
            tap('fault')
            assert page.locator('[data-study=fault]').get_attribute('aria-pressed') == 'true'
            failed = plate()
            tap('fault')
            assert failed != plate()
            tap('reset')
            if key == 'riso':
                tap('pink')
                assert plate() != start and page.locator('#adjustStudy').is_disabled()
                tap('blue')
                assert 'paper' in page.locator('#plateStatus').inner_text().lower()
                assert page.locator('[data-study=export]').is_disabled()
                tap('pink')
                assert page.locator('#adjustStudy').is_enabled()
                page.locator('#adjustStudy').press('End')
                assert '20 units right' in page.locator('#plateStatus').inner_text()
                tap('blue')
            if key == 'cabinet':
                page.locator('[data-study=cell]').last.click()
                assert 'B3' in page.locator('#plateStatus').inner_text()
            if key == 'art-deco':
                tap('mono')
                assert plate() != start
            page.locator('[data-study=point]').nth(1).click()
            annotation = page.locator('#studyObservation').inner_text()
            with page.expect_download() as grab:
                tap('export')
            svg = grab.value.path().read_text('utf8')
            assert ElementTree.fromstring(svg).tag.endswith('svg')
            assert '<script' not in svg and 'https://' in svg and '<desc>' in svg
            assert annotation in ElementTree.fromstring(svg).find('{*}desc').text
            for width in [320, 390, 768, 960, 1280]:
                page.set_viewport_size({'width': width, 'height': 920})
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), (key, width)
                if width == 390:
                    if key == 'cabinet':
                        assert page.locator('.shortSlip').first.is_visible()
                    shot(key + '-phone')
                    page.locator('[data-study=point]').last.evaluate('b=>b.scrollIntoView({block:"center"})')
                    assert page.locator('#plate').bounding_box()['y'] >= -1
                    tap('reset')
            page.set_viewport_size({'width': 1440, 'height': 1050})
            page.evaluate("S.custom.title='Untouched';S.locks=[true,false,false]")
            old = page.evaluate('S.mix.slice()')
            page.locator('[data-study=apply][data-medium=d]').click()
            tap('ingredient')
            page.wait_for_selector('#working')
            old[role] = {'riso':'riso~lagoon~4','art-deco':'art-deco~gala~4~color','cabinet':'cabinet~velvet~43'}.get(key,key)
            assert page.evaluate('S.mix') == old
            assert page.evaluate('S.medium') == 'd'
            assert page.evaluate('S.locks[0] && S.locks[' + str(role) + '] && S.custom.title==="Untouched"')
            page.go_back()
            page.wait_for_selector('#plate svg')
            assert page.url.endswith('#lesson/' + key)
        page.goto(base + 'directory.html#view?set=guides&q=risograph')
        page.locator('.lOpen[data-id=riso]').click()
        page.locator('dialog [href="#lesson/riso"]').click()
        page.wait_for_selector('#plate svg')
        assert not page.locator('dialog[open]').count()
        page.go_back()
        page.wait_for_selector('#libSearch')
        assert page.locator('#libSearch').input_value() == 'risograph'
        page.goto(base + 'index.html#lesson/unknown')
        page.wait_for_selector('.card')
        assert not errors, errors[:4]
        print('PASS • interactive lessons, slider extremes, corrections, sources, SVG, Mixer, history and phone layouts')
    except Exception:
        page.screenshot(path=out/'lesson-error.png')
        print(errors[:5])
        raise
    finally:
        browser.close()
