"""Compare Mixer with reopened working HTML, then print the real A5 editions offline."""
from pathlib import Path
from tempfile import TemporaryDirectory
import json
import re
import sys

from playwright.sync_api import sync_playwright

errors = []
hosted = len(sys.argv) > 1
url = sys.argv[1] if hosted else (Path.cwd() / 'index.html').as_uri()
mix = ['news', 'riso~dune~-19', 'art-deco~seaside~4~mono', 'cma-138008']
title = 'Rialto & Co <draft>'
secret = 'Development notes for this brief alone'


def save(page, folder, action):
    with page.expect_download() as result:
        page.locator('#briefPanel [data-act='+action+']').press('Enter')
    file = Path(folder, result.value.suggested_filename)
    result.value.save_as(file)
    return file


def exercise(page, proof, keys, count, expected, invalid=False):
    rows = [[f'Show {n+1}', 'Room <b>two</b>', f'Take seat {n+1}.'] for n in range(count)]
    fields = dict(title=title, subtitle='Tuesday & Friday', brief=secret,
                  list='\n'.join(' | '.join(r) for r in rows))
    page.evaluate("""([keys,custom])=>{
        Object.assign(S,{case:'Your content',mix:keys,medium:'m',selected:2,custom,locks:keys.map(()=>false)})
        draw()
    }""", [keys, fields])
    page.locator('[data-act=brief][data-id=mix]:visible').first.press('Enter')
    page.wait_for_selector('#briefPanel')
    if invalid:
        page.evaluate("document.querySelector('#briefPanel').draft.selected=-3")
    with TemporaryDirectory() as folder:
        data = json.loads(save(page, folder, 'json').read_text(encoding='utf-8'))
        html = save(page, folder, 'prototype')
        assert data['content'] == dict(title=title, subtitle=fields['subtitle'], records=rows)
        assert secret in data['brief'] and secret not in html.read_text(encoding='utf-8')
        assert [r['key'] for r in data['ingredients']] == keys
        page.keyboard.press('Escape')
        proof.goto(html.as_uri())
        proof.wait_for_selector('#view .proof')
        proof.evaluate('document.fonts.ready')
        assert proof.input_value('#edition') == 'm'
        assert proof.locator('.proofTitle').text_content() == title
        assert proof.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert not proof.locator('.printDirection:visible').count()
        for row, ref in zip(proof.locator('.projectCredits>div').all(), data['ingredients'], strict=True):
            assert row.locator('b').text_content() == ref['label']
            assert ref['credit'] in row.text_content() and ref['name'] in row.text_content()
            assert row.locator('a').get_attribute('href') == ref['url']
        if not count:
            assert proof.locator('.caption strong').text_content() == 'No entries'
        elif invalid:
            assert proof.locator('.caption strong').text_content() == 'Show 1'
        else:
            compare = """el=>[el.className,el.getAttribute('style'),el.querySelector('.lead').textContent,
                el.querySelector('.inkImprint')?.dataset.offset,el.querySelector('[data-disc]')?.getAttribute('cx'),
                el.querySelector('[data-flight]')?.getAttribute('transform')]"""
            assert proof.locator('.proof').evaluate(compare) == page.locator('#working .proof').evaluate(compare)
            assert proof.locator('.caption strong').text_content() == 'Show 3'
            proof.locator('.entry').first.press('Enter')
            proof.select_option('#edition', 'w')
            assert proof.locator('.caption strong').text_content() == 'Show 1'
        # Browser print on a screen view and the supplied print button must both include credit.
        proof.emulate_media(media='print')
        assert proof.locator('.printDirection:visible').count() == 1
        proof.emulate_media(media='screen')
        proof.evaluate('window.print=()=>{window.printCalled=true}')
        proof.locator('#print').press('Enter')
        assert proof.input_value('#edition') == 'p' and proof.evaluate('window.printCalled')
        proof.emulate_media(media='print')
        proof.evaluate('document.fonts.ready')
        credit = proof.locator('.printDirection:visible')
        assert credit.count() == 1 and not proof.locator('.controls:visible').count()
        assert all(text in credit.text_content() for text in expected)
        assert not any(text in credit.text_content() for text in [secret, title, '://', 'file:'])
        assert not credit.locator('a').count()
        assert credit.evaluate("n=>parseFloat(getComputedStyle(n).fontSize)>=11 && n.scrollWidth<=n.clientWidth+1")
        pdf = proof.pdf(prefer_css_page_size=True, print_background=True)
        pages = len(re.findall(rb'/Type\s*/Page\b', pdf))
        if count > 12:
            assert pages >= 2 and proof.locator('.printRegister tbody tr').count() == count
        else:
            assert pages == count+1, (keys, count, pages)
        proof.emulate_media(media='screen')
        proof.goto('about:blank')


with sync_playwright() as pw:
    browser = pw.chromium.launch()
    try:
        context = browser.new_context(offline=True, reduced_motion='reduce')
        context.on('page', lambda tab: tab.on('pageerror', lambda error: errors.append(str(error))))
        context.on('request', lambda request: errors.append(request.url)
                   if request.url.startswith(('http:', 'https:')) else None)
        app = browser.new_page(reduced_motion='reduce') if hosted else context.new_page()
        if hosted:
            app.on('pageerror', lambda error: errors.append(str(error)))
        proof = context.new_page()
        proof.set_viewport_size({'width': 320, 'height': 840})
        app.goto(url+'#mixer')
        app.wait_for_selector('#working')
        mixed = ['Typography from Newspaper', 'Material from Risograph · Dune -19',
                 'Structure from Art Deco · Seaside · 4 steps · one ink',
                 'Palette from Cleveland Museum of Art 1962.279.97.a · CC0']
        exercise(app, proof, mix, 4, mixed)
        exercise(app, proof, mix, 18, mixed)
        exercise(app, proof, ['ikat']*3, 3, ['Design Style Library · Warp Ikat', '2006.153 · CC0'], invalid=True)
        exercise(app, proof, ['art-deco']*3, 0, ['Design Style Library · Art Deco'])
        assert not errors, errors[:3]
        print('PASS • Portable selection, role credits, short and long A5 editions, empty and invalid selection')
    finally:
        browser.close()
