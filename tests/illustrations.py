"""Check the drawing studies, their editable layers and offline previews."""
from pathlib import Path
from xml.etree import ElementTree
import json

from playwright.sync_api import sync_playwright

root = Path.cwd()
base = root.as_uri() + '/'
out = Path('_local/verification')
out.mkdir(parents=True, exist_ok=True)
studies = {
    'gothic-chair': ('pierced-back', 'swan'),
    'architectural-cutaway': ('cut-plane', 'iso'),
    'imari-porcelain': ('vermilion', 'coral'),
    'grisaille-gold': ('gold-leaf', 'chalk-profile'),
    'tubular-seating': ('canvas', 'gothic-chair'),
    'exploded-axonometric': ('alignment', 'architectural-cutaway'),
    'wood-type-broadside': ('measure', 'press'),
    'desktop-patterns': ('screen-tone', 'one-bit'),
    'library-checkout': ('study-3', 'apothecary'),
    'victorian-conservatory': ('study-3', 'prairie'),
    'nautical-chart': ('study-1', 'gis-layout'),
    'suprematism': ('study-3', 'sachplakat')
}
guides = {g['key']: g for g in json.loads(Path('catalog/guides.json').read_text('utf8'))}
errors = []


def profile(browser, page, key, width):
    layer, relative = studies[key]
    g = guides[key]
    assert g['turn'] == relative and relative in guides
    svg = Path(g['art']['vector']).read_text('utf8')
    doc = ElementTree.fromstring(svg)
    assert doc.get('viewBox') == '0 0 900 600'
    identifiers = [node.get('id') for node in doc.iter() if node.get('id')]
    assert len(identifiers) == len(set(identifiers)), key
    assert doc.find(f".//{{*}}g[@id='{layer}']") is not None
    page.goto(base + 'index.html#style/' + key)
    page.wait_for_selector('.pfIntro h1')
    assert page.locator('.pfIntro h1').inner_text() == g['name']
    assert page.locator('.pfRefs .sourceLook').first.inner_text() == g['refs'][0]['note']
    assert page.locator('.pfRefs a').first.get_attribute('href') == g['refs'][0]['url']
    assert page.locator('.pfRelated [data-act=pfRelated]').first.get_attribute('data-id') == relative
    page.evaluate("async()=>{await document.fonts.ready;await Promise.all([...document.querySelectorAll('.pfImage img')].map(i=>i.decode()))}")
    assert page.evaluate('modal.scrollWidth <= modal.clientWidth+1')
    page.screenshot(path=out / f'illustration-{key}-{width}.png')
    if width > 900:
        with page.expect_download() as event:
            page.locator(f'.vectorDownload[data-vector="{key}"]').click()
        assert event.value.path().read_text('utf8') == svg
        single = browser.new_page(offline=True)
        try:
            single.goto((root / g['art']['vector']).as_uri())
            assert not single.locator('parsererror').count()
            group = single.locator('#' + layer)
            assert group.is_visible()
            # Hiding a teaching layer should leave the rest of the artwork intact.
            group.evaluate("node=>node.style.display='none'")
            assert not group.is_visible()
            assert single.locator('svg > g:visible').count()
            group.evaluate("node=>node.style.display=''")
            assert group.is_visible()
        finally:
            single.close()
    for medium in 'wmdp':
        page.locator(f'[data-act=pfFormat][data-id="{medium}"]').press('Enter')
        assert page.locator('.pfScreen .m-' + medium).count() == 1
        assert page.evaluate('modal.scrollWidth <= modal.clientWidth+1')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
    page.locator('#modal [data-act=brief]').first.press('Enter')
    assert page.input_value('#briefMedium') == 'p'
    assert g['name'] in page.input_value('#brief')
    if width > 900:
        with page.expect_download() as event:
            page.locator('#modal [data-act=prototype]').press('Enter')
        prototype = browser.new_page(offline=True)
        try:
            copy = out / ('illustration-' + key + '.html')
            event.value.save_as(copy)
            prototype.goto(copy.resolve().as_uri())
            prototype.wait_for_selector('.m-p')
            for medium in 'wmdp':
                prototype.select_option('#edition', medium)
                assert prototype.locator('.m-' + medium).count() == 1
        finally:
            prototype.close()
    page.goto(base + 'directory.html')
    page.fill('#libSearch', g['name'])
    assert page.evaluate('queue[0]?.key') == key
    page.goto(base + 'index.html')
    page.fill('#query', g['name'])
    assert page.evaluate('queue[0]?.key') == key


with sync_playwright() as pw:
    browser = pw.chromium.launch()
    try:
        for width in (1440, 390, 320):
            page = browser.new_page(offline=True, viewport={'width': width, 'height': 900}, reduced_motion='reduce')
            page.set_default_timeout(10000)
            page.on('pageerror', lambda error: errors.append(str(error)))
            try:
                for key in studies:
                    profile(browser, page, key, width)
            finally:
                page.close()
        assert not errors, errors
        print('Illustration references, editable downloads, four formats, narrow views and guide names passed.')
    finally:
        browser.close()
