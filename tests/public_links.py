"""A public link uses one history entry and restores its record offline."""
import json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

base = Path(__file__).resolve().parents[1].as_uri() + '/'
work = 'cma-313396'
term = 'aat-300053242'


def fresh(browser, width, route, errors):
    p = browser.new_page(offline=True, reduced_motion='reduce', viewport={'width': width, 'height': 850})
    p.set_default_timeout(6000)
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('request', lambda r: errors.append(r.url) if r.url.startswith(('http:', 'https:')) else None)
    p.add_init_script("""Object.defineProperty(navigator,'clipboard',{value:{
        writeText:async value=>{window.copied=value}}})""")
    p.goto(base + 'index.html' + route)
    return p


def check_record(p, key):
    p.locator('dialog[open] [data-act="share"][data-id="' + key + '"]').first.wait_for()
    assert p.url.endswith('#style/' + key), p.url
    assert p.evaluate('current') == key
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')


def qualified_credit(browser, errors, key, accession, credit):
    p = fresh(browser, 320, '#style/' + key, errors)
    try:
        check_record(p, key)
        label = p.locator('dialog[open] .detail h1 + p')
        assert label.is_visible() and label.inner_text() == credit
        assert label.evaluate("e => e.scrollWidth <= e.clientWidth + 1")
        p.locator('dialog[open] [data-act=borrow]').press('Enter')
        p.locator('[data-act=export][data-id=mix]').first.press('Enter')
        brief = p.locator('#brief').input_value()
        assert credit in brief and accession in brief
        for kind in ('md', 'json'):
            with p.expect_download() as download:
                p.locator(f'dialog[open] [data-act={kind}]').press('Enter')
            text = download.value.path().read_text('utf8')
            assert (text if kind == 'md' else json.loads(text)['brief']) == brief
    finally:
        p.close()


def copy_record(p, key):
    p.locator('dialog[open] [data-act=share]').first.press('Enter')
    p.wait_for_function('k=>window.copied?.endsWith("#style/"+k)', arg=key)
    link = urlsplit(p.evaluate('window.copied'))
    assert link.scheme == 'https' and link.netloc == 'projects.prisantlabs.com'
    assert link.path == '/design-style-library/' and not link.query
    return '#' + link.fragment


def shared(browser, width, errors):
    sender = fresh(browser, width, '#style/' + work, errors)
    work_link = copy_record(sender, work)
    sender.locator('dialog .wordLink').press('Enter')
    sender.locator('dialog .studyFull').wait_for()
    term_link = copy_record(sender, term)
    check_record(sender, term)
    sender.locator('.studyFull').press('Enter')
    check_record(sender, work)
    sender.close()
    for key, link, parent in ((term, term_link, '#index'), (work, work_link, '#explore')):
        # Paste only the public fragment, never visit the public host.
        p = fresh(browser, width, '#saved', errors)
        start = p.evaluate('history.length')
        p.goto(base + 'index.html' + link)
        check_record(p, key)
        assert p.evaluate('history.length') == start + 1
        p.reload()
        check_record(p, key)
        p.go_back()
        p.wait_for_function("()=>location.hash==='#saved' && page==='saved' && !modal.open")
        p.go_forward()
        check_record(p, key)
        if key == term:
            p.locator('dialog [data-act=useTerm]').press('Enter')
            p.wait_for_function("()=>page==='mixer'")
            p.go_back()
            check_record(p, key)
        p.keyboard.press('Escape')
        p.wait_for_function("hash=>!modal.open && location.hash===hash", arg=parent)
        p.go_back()
        assert p.url.endswith('#saved')
        p.close()


def tools(browser, width, errors):
    p = fresh(browser, width, '#compare', errors)
    p.goto(base + 'index.html#style/cma-132924')
    p.locator('dialog a[href="#room/cma-132924"]').press('Enter')
    p.wait_for_function("()=>page==='room'")
    p.go_back()
    check_record(p, 'cma-132924')
    p.go_forward()
    p.wait_for_function("()=>page==='room'")
    p.close()
    p = fresh(browser, width, '#saved', errors)
    bridge = base + 'index.html#drift/ikat/synth/form/all'
    p.goto(bridge)
    p.locator('[data-act=mixCross]').press('Enter')
    p.wait_for_function("()=>page==='mixer'")
    p.go_back()
    assert p.url == bridge
    p.locator('.crossing').wait_for()
    p.go_forward()
    p.reload()
    p.wait_for_function("()=>page==='mixer'")
    p.go_back()
    assert p.url == bridge
    p.go_back()
    assert p.url.endswith('#saved')
    p.close()


def recovery(browser, errors):
    for old, new in [('#pair/missing', '#explore'), ('#layers/removed', '#explore'),
                     ('#lesson/removed', '#explore'), ('#retired', '#explore'),
                     ('#studies', '#explore'), ('#index/retired', '#index'),
                     ('#search/cabinet', '#explore'), ('#trail/0', '#trails'),
                     ('#mix/instrument', '#mixer')]:
        p = fresh(browser, 390, '#saved', errors)
        start = p.evaluate('history.length')
        p.goto(base + 'index.html' + old)
        p.wait_for_function('hash=>location.hash===hash', arg=new)
        assert p.url.endswith(new), (old, p.url)
        assert p.evaluate('history.length') == start + 1, old
        if old == '#studies':
            assert p.evaluate("section==='studies'")
        if old == '#search/cabinet':
            assert p.input_value('#query').startswith('I want a desktop')
        if old == '#trail/0':
            assert p.locator('.journey').count() == 1
        p.go_back()
        assert p.url.endswith('#saved'), old
        p.go_forward()
        assert p.url.endswith(new)
        p.reload()
        assert p.url.endswith(new)
        p.close()


if __name__ == '__main__':
    failures = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        try:
            for w in (390, 1366):
                shared(browser, w, failures)
                tools(browser, w, failures)
            qualified_credit(browser, failures, 'cma-133422', '1955.79.2',
                             'Workshop of Boucicaut Master (French, Paris, active about 1410–25)')
            qualified_credit(browser, failures, 'cma-170809', '2013.309.a',
                             'Attributed to Farukh Chela (Indian) or Govardhan (Indian, active c.1596–1645) or Dhanraj (Indian)')
            recovery(browser, failures)
            assert not failures, failures
        finally:
            browser.close()
    print('Shared works, terms, cross-tool returns and old addresses passed offline.')
