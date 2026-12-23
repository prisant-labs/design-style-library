"""The three reference decisions on a shared recipe, with no saved overrides."""
from pathlib import Path
import re
import sys

from playwright.sync_api import sync_playwright

out = Path('_local/verification')
out.mkdir(parents=True, exist_ok=True)
remote = len(sys.argv) > 1
base = sys.argv[1].rstrip('/')+'/' if remote else Path.cwd().as_uri()+'/'
recipe = '#recipe/news,synth,map'
errors = []


def act(page, action, key=None):
    query = f'[data-act="{action}"]'
    if key is not None:
        query += f'[data-id="{key}"]'
    page.locator(query).first.click()


def saved(page):
    return page.evaluate('[S.mix,S.locks,S.mixes,S.compare,S.custom,S.case]')


def fits(page):
    page.evaluate('document.fonts.ready')
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'), page.viewport_size
    assert page.locator('.cutDesk .stage').evaluate('s=>s.scrollWidth<=s.clientWidth+1')


def layers(page, expected):
    switches = page.locator('[data-act=cutToggle]')
    assert switches.count() == 3
    present = {s.get_attribute('data-id') for s in switches.all() if s.get_attribute('aria-pressed') == 'true'}
    assert present == set(expected), present
    stage = page.locator('.cutDesk .stage')
    assert ('Grenze' in stage.locator('.proofTitle').evaluate('e=>getComputedStyle(e).fontFamily')) == ('news' in present)
    assert stage.locator('.analog').first.is_visible() == ('synth' in present)
    assert stage.locator('.routeStrip').first.is_visible() == ('map' in present)
    assert page.locator('.cutPin:visible').count() == len(expected)
    fits(page)


with sync_playwright() as pw:
    browser = pw.chromium.launch()
    try:
        p = browser.new_page(offline=not remote, viewport={'width': 1440, 'height': 960}, reduced_motion='reduce')
        p.set_default_timeout(16000 if remote else 6000)
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.goto(base+'index.html'+recipe)
        p.wait_for_selector('.sharedRecipe')
        keys = ['news', 'synth', 'map']
        assert p.locator('.cutDesk').count() == 1
        p.evaluate("""()=>{
            S.mix=['wood','riso','cabinet']
            S.locks=[true,false,true]
            S.compare=['map','synth']
            persist()
        }""")
        start = saved(p)
        layers(p, keys)
        for key in keys:
            p.locator(f'.cutPin[data-key={key}]').press('Enter')
            act(p, 'cutFocus', key)
            layers(p, [key])
            assert p.locator(f'.cutLayer[data-key={key}] .cutToggle').evaluate('b=>b===document.activeElement')
            act(p, 'cutAll')
        p.locator('.lineStop').nth(1).click()
        assert p.locator('.caption strong').inner_text() == 'Painted fern'
        for key in keys:
            control = p.locator(f'[data-act=cutToggle][data-id={key}]')
            control.press('Space')
            assert control.evaluate('b=>b===document.activeElement')
            layers(p, [k for k in keys if k != key])
            assert p.locator('.cutNote').get_attribute('data-key') == key
            act(p, 'cutOnly', key)
            layers(p, [key])
            act(p, 'cutAll')
            layers(p, keys)
        act(p, 'cutAll')
        layers(p, [])
        p.locator('.entry').nth(2).click()
        for medium in ['w', 'd', 'p', 'm']:
            act(p, 'medium', medium)
            layers(p, [])
            assert 'Sedge meadow' in p.locator('.caption').inner_text()
        assert saved(p) == start
        p.evaluate("window.copy=t=>{window.copied=t}")
        act(p, 'copyRecipe')
        assert p.evaluate('window.copied').endswith('/'+recipe)
        act(p, 'brief', 'recipe')
        brief = p.locator('#brief').input_value()
        for fragment in ['New-York Daily Times', 'Minimoog', 'Design Museum', 'Sedge meadow']:
            assert fragment in brief
        with p.expect_download(timeout=30000) as grab:
            act(p, 'prototype')
        proof = out/'cut-prototype.html'
        grab.value.save_as(proof)
        p.keyboard.press('Escape')
        q = browser.new_page(offline=True)
        q.goto(proof.resolve().as_uri())
        assert q.locator('.lineStop[aria-current=step]').get_attribute('data-id') == '2'
        assert q.locator('.analog').is_visible()
        q.close()
        layers(p, [])
        act(p, 'cutCards')
        assert p.locator('.cutCard').count() == 3
        p.emulate_media(media='print')
        pdf = p.pdf(print_background=True, prefer_css_page_size=True)
        assert len(re.findall(rb'/Type\s*/Page\b', pdf)) == 1
        (out/'cut-cards.pdf').write_bytes(pdf)
        p.emulate_media(media='screen')
        p.keyboard.press('Escape')
        act(p, 'cutAll')
        for w in [1440, 1000, 825, 720, 390, 320]:
            p.set_viewport_size({'width': w, 'height': 930})
            for medium in ['w', 'm', 'd', 'p']:
                act(p, 'medium', medium)
                layers(p, keys)
        p.set_viewport_size({'width': 390, 'height': 844})
        for key in keys:
            p.goto(base+'index.html#style/'+key)
            p.wait_for_selector('.cutInvite')
            act(p, 'cutStart', key)
            p.wait_for_selector('.cutDesk')
            assert p.locator('.cutNote').get_attribute('data-key') == key
            assert p.url.endswith(recipe)
            p.go_back()
            p.wait_for_selector('dialog[open] .cutInvite')
        assert saved(p) == start
        p.goto(base+'index.html'+recipe+',riso')
        p.wait_for_selector('.cutDesk')
        assert 'Risograph' in p.locator('.cutPalette').inner_text()
        act(p, 'cutOnly', 'synth')
        act(p, 'useRecipe')
        assert p.evaluate('S.mix') == keys+['riso']
        act(p, 'undo')
        assert saved(p) == start
        p.goto(base+'index.html#recipe/wood,riso,cabinet')
        p.wait_for_selector('.sharedRecipe')
        assert not p.locator('.cutDesk').count()
        p.goto(base+'index.html'+recipe)
        p.wait_for_selector('.cutDesk')
        for count in [0, 1, 200]:
            p.evaluate("""n=>{
                S.case='Your content'
                S.custom.title='Unshared <b>title</b>'
                S.custom.list=Array.from({length:n},(_,i)=>'Record '+i+' | Label').join('\\n')
                S.selected=Math.max(n-1,0)
                draw()
            }""", count)
            assert not p.locator('.proofTitle b').count()
            assert p.locator('.cutPin:visible').count() == (3 if count else 2)
            act(p, 'cutOnly', 'map')
            assert p.locator('.lineStop:visible').count() == min(count, count % 6 or 6)
            fits(p)
            act(p, 'cutCards')
            assert 'Unshared' not in p.locator('.cutSheet').inner_text()
            p.keyboard.press('Escape')
            act(p, 'cutAll')
        assert not errors, errors
        print('PASS • three sources, reversible studies, privacy, full recipe export, guide links and A4 cards')
    finally:
        browser.close()
