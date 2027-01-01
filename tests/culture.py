"""Check the shared waiting room and reopen each edited card with no connection."""
from pathlib import Path
from tempfile import TemporaryDirectory
import sys

from playwright.sync_api import expect, sync_playwright


root = Path(__file__).resolve().parents[1]
base = sys.argv[1].rstrip('/') + '/' if len(sys.argv) > 1 else root.as_uri() + '/'
errors = []


def check(browser, width):
    page = browser.new_page(offline=base.startswith('file:'), reduced_motion='reduce',
                            viewport=dict(width=width, height=860))
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.goto(base + 'index.html#pair/dreamcore')
    expect(page.locator('.pairStage article')).to_have_count(2)
    page.locator('[data-act=traces]').press('Enter')
    expect(page.locator('.pairStage .trace').first).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
    for key in ('dreamcore', 'weirdcore', 'frutiger-metro'):
        page.goto('about:blank')
        page.goto(base + 'index.html#style/' + key + '/example-transfer')
        expect(page.locator('.pfExamples[data-active=transfer]')).to_be_visible()
        page.locator('.cultureProof').press('Enter')
        expect(page.locator('body')).to_have_attribute('data-key', key)
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
        for state in ('detail', 'cover', 'miss', 'repair', 'transfer'):
            page.select_option('#illustration', state)
            page.locator('#picture').evaluate('i=>i.decode()')
            assert page.evaluate("picture.src===document.getElementById(illustration.value).href")
        if key == 'weirdcore':
            svg = page.locator('#transfer').evaluate("a=>atob(a.href.split(',')[1])")
            assert svg.count('>3 seats taken</text>') == 2 and 'One person left' not in svg
        page.fill('#in-heading', '')
        expect(page.locator('#heading')).to_have_text('To be announced')
        words = 'Night <b> & Day'
        page.fill('#in-heading', words)
        page.select_option('#size', 'pass')
        with TemporaryDirectory() as temp:
            with page.expect_download() as event:
                page.locator('#save').press('Enter')
            path = Path(temp) / event.value.suggested_filename
            event.value.save_as(path)
            assert 'MIT License' in path.read_text('utf8')
            saved = browser.new_page(offline=True, viewport=dict(width=width, height=860))
            saved.on('pageerror', lambda e: errors.append(str(e)))
            saved.on('request', lambda r: errors.append(r.url) if r.url.startswith('http') else None)
            try:
                saved.goto(path.as_uri())
                expect(saved.locator('#heading')).to_have_text(words)
                expect(saved.locator('#board')).to_have_attribute('data-size', 'pass')
                expect(saved.locator('#illustration')).to_have_value('transfer')
                assert saved.locator('#picture').get_attribute('src') == page.locator('#picture').get_attribute('src')
                saved.fill('#in-heading', 'Change')
                saved.locator('#undo').click()
                expect(saved.locator('#heading')).to_have_text(words)
                assert saved.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
            finally:
                saved.close()
        page.go_back()
        expect(page.locator('.pfExamples[data-active=transfer]')).to_be_visible()
        print(width, key, 'edited card and offline return passed')
    page.close()
    assert not errors, errors


with sync_playwright() as pw:
    browser = pw.chromium.launch()
    try:
        for width in (320, 1440):
            check(browser, width)
    finally:
        browser.close()
