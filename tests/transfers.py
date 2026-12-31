"""Check the three cross-medium examples, addressable views and editable motifs."""
from pathlib import Path
from xml.etree import ElementTree as ET
import sys
from playwright.sync_api import sync_playwright

root = Path.cwd()
base = sys.argv[1].rstrip('/')+'/' if len(sys.argv)>1 else root.as_uri()+'/'
out = root/'_local'/'verification'
out.mkdir(parents=True, exist_ok=True)
cases = [
    ('y2k', 'radio', 'mono', 'dial', 'orbit'),
    ('natural', 'fabric', 'plate', 'fern', 'fern'),
    ('art-deco', 'sconce', 'graphite', 'fan', 'fan')
]
errors = []


def button(action, key):
    return p.locator(f'dialog [data-act="{action}"][data-id="{key}"]')


def check_view(mode):
    p.wait_for_selector(f'.pfImage .pf-{mode}')
    p.evaluate("Promise.all([...modal.querySelectorAll('img.pfRender')].map(i=>i.decode()))")
    assert p.evaluate('modal.scrollWidth<=modal.clientWidth+1 && document.documentElement.scrollWidth<=innerWidth+1')
    assert button('pfTest',mode).get_attribute('aria-pressed')=='true'
    assert p.locator('.pfThumb[aria-pressed=true]').count()==1
    assert not errors,errors[:3]


with sync_playwright() as pw:
    b = pw.chromium.launch()
    try:
        p=b.new_page(offline=base.startswith('file:'), viewport={'width':1420,'height':920},
                     reduced_motion='reduce', has_touch=True)
        p.add_init_script("Object.defineProperty(navigator,'clipboard',{value:{writeText:t=>window.lastCopy=t}})")
        p.on('pageerror', lambda err: errors.append(str(err)))
        p.on('response', lambda r: errors.append((r.status,r.url)) if r.status>=400 else None)
        p.set_default_timeout(24000 if base.startswith('https:') else 9500)
        for key,scene,second,drawing,file in cases:
            prefix = base+'index.html#style/'+key+'/'
            p.goto(prefix+scene)
            check_view(scene)
            assert p.url==prefix+scene
            assert p.locator('.pfImage img').evaluate('i=>i.naturalWidth===1440 && i.naturalHeight===960')
            assert p.locator('.pfThumb').count()==4
            before=p.evaluate('[S.mix,S.medium,S.locks,S.custom]')
            p.locator('.pfTrace').press('Space')
            assert p.locator('.pfLines').is_visible()
            button('pfTest',second).tap()
            check_view(second)
            assert p.url==prefix+second
            p.locator('.pfImage').click()
            p.wait_for_selector('.pfZoomed .pfLines')
            assert p.locator('.pfZoomed .pf-'+second).is_visible()
            p.locator('.pfTrace').click()
            p.locator('.pfReturn').click()
            check_view(second)
            assert not p.locator('.pfLines').is_visible()
            if key=='natural':
                p.locator('.pfCredit summary').tap()
                assert '1993.45' in p.locator('.pfCredit a').get_attribute('href')
                assert 'CC0' in p.locator('.pfCredit').inner_text()
                assert 'Published by Bradbury and Evans' in p.locator('.pfCredit').inner_text()
                assert p.locator('.pfImage img').get_attribute('src').endswith('/157153.webp')
            button('pfTest',drawing).click()
            check_view(drawing)
            assert not p.locator('.pfTrace').count()
            assert p.evaluate('[S.mix,S.medium,S.locks,S.custom]')==before
            p.locator('.pfUtils [data-act=share]').click()
            assert p.evaluate('window.lastCopy')=='https://projects.prisantlabs.com/design-style-library/#style/'+key+'/'+drawing
            with p.expect_download() as download:
                p.locator('.pfSwitch a').click()
            d=download.value
            assert d.suggested_filename=='design-style-library-'+file+'.svg'
            data=d.path().read_bytes().replace(b'\r\n',b'\n')
            assert data==(root/'assets'/'transfers'/(file+'.svg')).read_bytes().replace(b'\r\n',b'\n')
            tree=ET.fromstring(data)
            assert tree.get('viewBox')=='0 0 640 640'
            assert not any(el.tag.endswith(('image','script','foreignObject')) for el in tree.iter())
            if key=='natural':
                assert b'CC0' in data and b'1993.45' in data and b'Published by Bradbury and Evans' in data
            p.reload()
            check_view(drawing)
            p.set_viewport_size({'width':320,'height':790})
            button('pfTest',second).tap()
            check_view(second)
            assert p.locator('.pfStart').bounding_box()['y']<698
            p.set_viewport_size({'width':1420,'height':920})
            button('pfView','book').click()
            assert p.url==prefix[:-1] and p.locator('.pfCover').first.is_visible()
            p.keyboard.press('Escape')
            p.wait_for_selector('#modal[open]',state='hidden')
        p.goto(base+'index.html#style/y2k/graphite')
        p.wait_for_selector('.pfPage')
        assert not p.locator('.pfTests').count() and p.url.endswith('#style/y2k')
        p.goto(base+'directory.html')
        p.locator('.lOpen[data-id="natural"]').first.click()
        p.wait_for_selector('.pfDock')
        button('pfView','fabric').click()
        button('pfTest','fern').click()
        check_view('fern')
        assert '#style/' not in p.url
        p.locator('.pfLaunch [data-act=remix]').click()
        p.wait_for_selector('#working')
        p.go_back()
        check_view('fern')
        assert p.locator('.pfDock').is_visible()
        for library in ['directory','wall','catalog']:
            p.goto(base+library+'.html#view?set=guides&Features=3D+examples')
            p.wait_for_selector('main .lOpen')
            assert set(p.evaluate('queue.map(g=>g.key)'))=={c[0] for c in cases}
            card=p.locator('main .lOpen').first
            subject=card.locator('img').get_attribute('src')
            assert subject.startswith('assets/transfers/')
            card.click()
            check_view(Path(subject).stem)
        assert not errors,errors[:3]
        print('Three scenes, nine views, return, traces, attribution, links and SVG downloads passed.')
    finally:
        b.close()
