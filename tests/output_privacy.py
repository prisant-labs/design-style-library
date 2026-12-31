"""Check disclosure and actual fields in offline brief downloads and library links."""
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import parse_qs, urlsplit
import json

from playwright.sync_api import sync_playwright

base = Path.cwd().as_uri() + '/'
project = dict(title='Fir ridge', subtitle='Creek bend', list='Lodge | Evening | Follow the old path',
               brief='Keep the letter private')
edited = 'For the noticeboard'
errors = []


def save(page, root, action):
    with page.expect_download() as pending:
        page.locator('#briefPanel [data-act=' + action + ']').press('Enter')
    path = Path(root) / pending.value.suggested_filename
    pending.value.save_as(path)
    return path.read_text('utf8')


def brief(page):
    page.goto(base + 'index.html#mixer')
    page.evaluate("""custom => {
        Object.assign(S, {custom, case:'Your content', medium:'m', selected:0})
        draw()
    }""", project)
    export = page.locator('[data-act=export][data-id=mix]:visible').first
    export.press('Enter')
    page.locator('#brief').fill(edited)
    scope = page.locator('#briefScope')
    assert scope.is_visible() and 'all records' in scope.text_content()
    assert not page.locator('#briefCarry').is_visible()
    assert page.locator('dialog[open]').evaluate('el=>el.scrollWidth<=el.clientWidth+1')
    for action in ('prototype', 'json'):
        button = page.locator('#briefPanel [data-act=' + action + ']')
        assert button.get_attribute('aria-describedby') == 'briefScope'
        assert button.evaluate("b=>!!(document.querySelector('#briefScope').compareDocumentPosition(b)&4)")
    with TemporaryDirectory() as root:
        assert save(page, root, 'md') == edited
        record = json.loads(save(page, root, 'json'))
        assert record['brief'] == edited and record['content']['title'] == project['title']
        assert record['content']['records'][0][-1] == 'Follow the old path'
        page.locator('#editBrief').press('Enter')
        for key, text in dict(title='Public walk', subtitle='', list='', brief='').items():
            page.locator('#edit [name=' + key + ']').fill(text)
        page.locator('#edit input[type=checkbox]').press('Space')
        page.locator('#edit button[type=submit]').press('Enter')
        for action in ('md', 'json', 'prototype'):
            text = save(page, root, action)
            assert 'Public walk' in text and edited not in text
            for token in [project['title'], project['subtitle'], project['brief'], 'Follow the old path']:
                assert token not in text
    page.keyboard.press('Escape')
    assert page.evaluate('S.custom') == project
    page.select_option('#scenario', label='Field guide')
    export.press('Enter')
    assert page.locator('#briefCarry').is_visible()
    assert project['brief'] in page.locator('#brief').input_value()
    assert project['title'] not in page.locator('#brief').input_value()
    page.keyboard.press('Escape')
    page.evaluate('delete S.custom.brief')
    export.press('Enter')
    assert not page.locator('#briefCarry').is_visible()
    page.keyboard.press('Escape')


def links(page):
    for view in ('directory', 'catalog', 'wall'):
        address = base + view + '.html#view?set=guides&q=wood&omit=lime'
        page.goto(address)
        page.wait_for_selector('#viewScope')
        button = page.locator('[data-lib=copy]')
        if not button.is_visible():
            page.locator('[data-lib=options]').press('Enter')
        note = page.locator('#viewScope')
        assert 'search words and exclusions' in note.inner_text()
        assert button.get_attribute('aria-describedby') == 'viewScope'
        if view == 'wall':
            assert note.evaluate('n=>getComputedStyle(n).color===getComputedStyle(n.parentElement).color')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        button.press('Enter')
        link = page.evaluate('window.copied')
        assert all(value not in link for value in project.values())
        url = urlsplit(link)
        assert not url.query and parse_qs(url.fragment.split('?')[1]) == dict(set=['guides'], q=['wood'], omit=['lime'])
        page.locator('#libTags [data-lib=reset]').press('Enter')
        assert page.locator('#viewScope').count() == 0, (view, page.url)
    page.goto(base + 'directory.html#view?set=guides&omit=lime&clues=wood,_,_')
    share = page.locator('[data-clue=share]')
    assert share.get_attribute('aria-describedby') == 'viewScope' and page.locator('#viewScope').is_visible()
    share.press('Enter')
    assert 'omit=lime' in page.evaluate('window.copied')
    page.goto(base + 'directory.html#view?set=guides&saved=1&omit=lime&clues=wood,_,_')
    page.wait_for_selector('#clues')
    assert page.locator('[data-clue=share]').count() == 0


with sync_playwright() as pw:
    browser = pw.chromium.launch()
    try:
        for width in (1440, 320):
            page = browser.new_page(offline=True, viewport=dict(width=width, height=830))
            page.set_default_timeout(6500)
            page.on('pageerror', lambda err: errors.append(str(err)))
            page.on('request', lambda req: errors.append(req.url) if req.url.startswith('http') else None)
            page.add_init_script("""Object.defineProperty(navigator,'clipboard',
                {value:{writeText:async text=>{window.copied=text}}})""")
            brief(page)
            links(page)
            page.close()
        assert not errors, errors
    finally:
        browser.close()
print('Brief downloads and copied library links passed on desktop and phone.')
