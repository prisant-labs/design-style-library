"""Open the real standalone examples from the app and from a fresh, disconnected download."""
from pathlib import Path
from tempfile import TemporaryDirectory
import json
import re
import sys
from xml.etree import ElementTree

from playwright.sync_api import sync_playwright


root = Path.cwd()
local = len(sys.argv) == 1
base = root.as_uri() + '/' if local else sys.argv[1].rstrip('/') + '/'
errors = []
examples = {
    'color-field-painting': ('[data-option="2"]', 0, '[data-option="2"][aria-pressed=true]'),
    'futurist-typography': ('[data-option="2"]', 0, '[data-option="2"][aria-pressed=true]'),
    'fauvism': ('[data-option="2"]', 0, '[data-option="2"][aria-pressed=true]'),
    'orphism': ('[data-option="0"]', 0, '[data-option="0"][aria-pressed=true]'),
    'art-deco': ('.shows button', 1, '.shows button:nth-of-type(2)[aria-pressed=true]'),
    'riso': ('[data-row="1"]', 0, '[data-row="1"][aria-checked=true]'),
    'cabinet': ('[data-go="42"]', 0, '[data-slot="42"][aria-pressed=true]'),
    'swiss-style': ('[data-pick="0"]', 0, '[data-pick="0"][aria-checked=true]'),
    'art-nouveau': ('[data-pick="1"]', 0, '[data-pick="1"][aria-checked=true]'),
    'wood': ('[data-pick="1"]', 0, '[data-pick="1"][aria-checked=true]'),
    'map': ('[data-stop="3"]', 0, '#journey .where strong:text("Elm")'),
    'synth': ('[data-key="5"]', 0, '#frameStatus:text("Frame 5 of 6")'),
    'news': ('[data-lead="glasshouse"]', 0, '[data-lead="glasshouse"][aria-pressed=true]'),
    'term': ('[data-command="ZOOM"]', 0, '#moonScale:text("SCALE 2X")'),
    'natural': ('[data-number="02"]', 0, '[data-number="02"][aria-checked=true]'),
    'ikat': ('[data-number="02"]', 0, '[data-number="02"][aria-checked=true]'),
}
assert set(examples) == {p.name for p in (root/'catalog/worked').iterdir() if p.is_dir()}


def open_example(page, key, folder):
    path = 'assets/examples/' + key + '/worked.html'
    url = base + 'index.html#style/' + key + '/example-repair'
    page.goto('about:blank')
    page.goto(url)
    # The empty example image is replaced when the guide notes arrive.
    image = page.locator(f'.pfExamples[data-active=repair] .pfExampleArt[src="assets/examples/{key}/repair.webp"]')
    image.scroll_into_view_if_needed()
    assert image.evaluate("""async img => {
        await img.decode()
        return img.isConnected && img.naturalWidth > 0 && img.naturalHeight > 0
            && img.currentSrc === img.src
    }""")
    page.locator('.pfExamples[data-active=repair][data-picture=ready]').wait_for()
    control = page.locator('[data-act=pfStudy][data-id=worked]')
    control.press('Enter')
    assert control.get_attribute('aria-pressed') == 'true'
    assert page.evaluate("modal.scrollWidth<=modal.clientWidth+1")
    assert not page.evaluate("performance.getEntriesByType('resource').some(r=>r.name.includes('worked.html'))")
    links = page.locator('.pfWorkedLinks a')
    assert links.count() == 2
    target = links.first.get_attribute('href')
    assert target.startswith(path + '?v=') and target == links.last.get_attribute('href')
    with page.expect_popup() as tab:
        links.first.press('Enter')
    popup = tab.value
    popup.wait_for_selector('body[data-mode=w] #stage')
    assert popup.evaluate('window.opener===null')
    assert popup.url == base + target
    popup.close()
    assert page.url == url
    with page.expect_download() as download:
        links.last.press('Enter')
    file = Path(folder, download.value.suggested_filename)
    assert file.name == 'design-style-library-' + key + '.html'
    download.value.save_as(file)
    assert page.url == url and control.get_attribute('aria-pressed') == 'true'
    assert file.read_text('utf8') == (root/path).read_text('utf8')
    return file


def inspect(page, key, file):
    info = json.loads((root/'catalog/worked'/key/'content.json').read_text('utf8'))
    page.goto(file.as_uri())
    assert page.locator('h1').first.text_content() == info['HEAD']
    assert 'Forma contributors' in page.locator('.credit').inner_text()
    action, n, active = examples[key]
    assert page.locator('#cue').text_content() == info['GUIDANCE']['w']
    page.locator(action).nth(n).press('Enter')
    page.locator('#challenge').press('Space')
    for mode in 'wmdp':
        button = page.locator(f'[data-view="{mode}"]')
        if mode != 'w':
            page.keyboard.press('ArrowRight')
        else:
            button.focus()
        assert button.evaluate("b=>document.activeElement===b&&b.getAttribute('aria-pressed')==='true'"), (key, mode)
        assert page.locator(active).count() >= 1, (key, mode, active)
        assert page.locator('#challenge').is_checked()
        cue = page.locator('#cue').text_content()
        if key == 'riso':
            prefix = dict(w='The moon', m='Cover the pictures', d='Compare the proof', p='The pink panel')
            assert cue.startswith(prefix[mode])
        elif key == 'natural':
            assert cue.startswith('Print the silhouette' if mode == 'p' else 'Only the outline')
        else:
            assert cue.endswith(info['GUIDANCE'][mode]), (key, mode, cue)
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'), (key, mode)
        assert page.locator('#stage').bounding_box()['height'] > 80
    page.keyboard.press('Home')
    assert page.locator(active).count() >= 1
    assert page.get_attribute('body', 'data-mode') == 'w'
    if key in ('fauvism', 'orphism', 'color-field-painting', 'futurist-typography'):
        for challenge in (True, False):
            if not challenge:
                page.locator('#challenge').press('Space')
            with page.expect_download() as art:
                page.locator('#save').press('Enter')
            assert art.value.suggested_filename == key + '-edited.svg'
            picture = ElementTree.parse(art.value.path()).getroot()
            assert picture.find('{*}metadata').text.strip() == (root/'LICENSE').read_text('utf8').strip()
            assert picture.find('{*}desc').text == page.locator('#reading').inner_text()
            assert not picture.findall('.//{*}script')
            assert page.locator(active).count() == 1
            if key == 'fauvism':
                assert picture.find(".//{*}path[@id='hull']").get('fill') == ('#858585' if challenge else '#2b2b2b')
            elif key == 'color-field-painting':
                stripe = picture.find(".//{*}rect[@id='band']")
                assert stripe.get('height') == '106' and stripe.get('y') == '326'
                for name in ('hard', 'stop'):
                    assert picture.find(f".//{{*}}rect[@id='{name}']").get('visibility') == ('visible' if challenge else 'hidden')
            elif key == 'futurist-typography':
                assert 'rotate(-24)' in picture.find(".//{*}g[@id='rise']").get('transform')
                assert picture.find(".//{*}g[@id='study-3']").get('visibility') == ('hidden' if challenge else 'visible')
            else:
                wheels = picture.find(".//{*}g[@id='study-3']")
                assert wheels[0].get('transform') == ('translate(237 235) rotate(-45)' if challenge else 'translate(237 59) rotate(-45)')
        page.locator('#challenge').press('Space')
    pdf = page.pdf(format='A4', print_background=True)
    pages = len(re.findall(rb'/Type\s*/Page\b', pdf))
    assert pages == (7 if key == 'cabinet' else 1), (key, pages)
    page.wait_for_selector('body[data-mode=w]')
    assert page.locator(active).count() >= 1 and page.locator('#challenge').is_checked()


def interrupted(context):
    page = context.new_page()
    page.set_default_timeout(6500)
    url = base + 'index.html#style/art-deco/example-miss'
    page.route('**/art-deco/download.js*', lambda route: route.abort(), times=1)
    page.goto(url)
    page.locator('[data-act=pfStudy][data-id=worked]').press('Enter')
    link = page.locator('.pfWorkedLinks [download]')
    link.press('Enter')
    page.get_by_text('File unavailable.', exact=False).wait_for()
    assert page.url == url
    with page.expect_download():
        link.press('Enter')
    assert page.url == url
    # A bad optional descriptor cannot form a new path or disable the gallery.
    script = (root/'assets/examples/art-deco/notes.js').read_text('utf8').strip()
    record = json.loads(script[len('window.FORMA_NOTES?.('):-2])
    record['worked']['version'] = '../other'
    page.goto('about:blank')
    page.route('**/art-deco/notes.js*', lambda route: route.fulfill(
        content_type='text/javascript', body='window.FORMA_NOTES?.('+json.dumps(record)+');'))
    page.goto(url)
    page.locator('.pfExamples[data-active=miss] .pfExampleArt').wait_for()
    assert not page.locator('[data-act=pfStudy][data-id=worked]').count()
    assert page.locator('.pfStudyBar button[data-id=task]').count() == 1
    page.close()


def listen(context):
    context.on('page', lambda tab: tab.on('pageerror', lambda err: errors.append(str(err))))


with sync_playwright() as pw, TemporaryDirectory() as folder:
    browser = pw.chromium.launch()
    try:
        context = browser.new_context(offline=local, reduced_motion='reduce', viewport={'width': 390, 'height': 844})
        listen(context)
        if local:
            interrupted(context)
        disconnected = browser.new_context(offline=True, reduced_motion='reduce')
        listen(disconnected)
        disconnected.on('request', lambda req: errors.append(req.url) if not req.url.startswith('file:') else None)
        app = context.new_page()
        app.set_default_timeout(8000 if local else 30000)
        proof = disconnected.new_page()
        proof.set_default_timeout(5000)
        for key in examples:
            file = open_example(app, key, folder)
            for width in (320, 1440):
                proof.set_viewport_size({'width': width, 'height': 920})
                inspect(proof, key, file)
            assert not errors, errors[:2]
            print(key, 'opened, saved, chosen, switched and printed offline')
    finally:
        browser.close()
