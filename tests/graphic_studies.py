"""Exercise the editable graphic studies and reopen their exports offline."""
from pathlib import Path
from tempfile import TemporaryDirectory
import sys

from playwright.sync_api import sync_playwright, expect


root = Path(__file__).resolve().parents[1]
base = sys.argv[1].rstrip('/') + '/' if len(sys.argv) > 1 else root.as_uri() + '/'
keys = ('acid-graphics', 'chrome-type', 'variable-type', 'gradient-mesh')
errors = []


def exercise(browser, width):
    page = browser.new_page(viewport=dict(width=width, height=860),
                            offline=base.startswith('file:'), reduced_motion='reduce')
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    page.on('request', lambda req: errors.append(req.url[:140]) if
            req.url.startswith('http') and not req.url.startswith(base) else None)
    page.set_default_timeout(12000)
    for key in keys:
        page.goto('about:blank')
        page.goto(base + 'index.html#style/' + key + '/example-miss')
        page.locator('.pfExamples[data-active=miss] .pfExampleArt').wait_for()
        page.locator('.pfExampleChoices [data-id=miss]').press('ArrowRight')
        page.locator('.pfExamples[data-active=repair] .pfExampleArt').wait_for()
        page.locator('.graphicProof').press('Enter')
        page.wait_for_url(base + 'assets/graphics/' + key + '.html')
        expect(page.locator('#back')).to_have_attribute('href', '../../index.html#style/' + key)
        expect(page.locator('body')).to_have_attribute('data-key', key)
        page.evaluate('document.fonts.ready')
        expect(page.locator('.gallery img')).to_have_count(5)
        page.evaluate('Promise.all([...document.images].map(i=>i.decode()))')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        scale = page.locator('#scale')
        if key == 'variable-type':
            expect(scale).to_be_enabled()
            page.locator('#fixed').check()
            expect(scale).to_be_disabled()
            page.locator('#fixed').uncheck()
        scale.press('End')
        if key == 'variable-type':
            expect(page.locator('#heat')).to_have_text('HEAT 3')
            assert page.locator('#live').bounding_box()['x'] + page.locator('#live').bounding_box()['width'] <= page.locator('#heat').bounding_box()['x'] + 1
        value = scale.input_value()
        assert value == scale.get_attribute('max')
        words = 'Test <b> & "letters" · Å'
        page.locator('#words').fill(words)
        expect(page.locator('#live')).to_have_text(words)
        with TemporaryDirectory() as temp:
            with page.expect_download() as event:
                page.locator('#save').press('Enter')
            saved = Path(temp) / event.value.suggested_filename
            event.value.save_as(saved)
            assert saved.name == 'design-style-library-' + key + '-proof.html'
            assert 'MIT' in saved.read_text('utf8')
            copy = browser.new_page(offline=True, viewport=dict(width=width, height=860))
            copy.on('pageerror', lambda exc: errors.append(str(exc)))
            copy.goto(saved.as_uri())
            copy.evaluate('document.fonts.ready')
            expect(copy.locator('#live')).to_have_text(words)
            expect(copy.locator('#back')).to_have_count(0)
            expect(copy.locator('#live b')).to_have_count(0)
            expect(copy.locator('#scale')).to_have_value(value)
            copy.locator('#reset').click()
            expect(copy.locator('#live')).not_to_have_text(words)
            copy.close()
        page.go_back()
        expect(page.locator('.graphicProof')).to_be_visible()
        print(width, key, 'examples, edit, save, offline reopen, reset and return passed')
    page.close()


with sync_playwright() as pw:
    chromium = pw.chromium.launch()
    try:
        for viewport in (320, 1440):
            exercise(chromium, viewport)
    finally:
        chromium.close()
assert not errors, errors
