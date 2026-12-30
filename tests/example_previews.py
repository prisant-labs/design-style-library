"""Check first-example opt-in, lightweight derivatives, description-first cards and browser returns."""
from pathlib import Path
from urllib.parse import urlsplit, parse_qs
from playwright.sync_api import sync_playwright, expect
import base64, json, time

root = Path(__file__).resolve().parents[1]
base = root.as_uri() + '/'
route = base + 'directory.html#view?set=guides&Features=Five+examples'
cards = json.loads((root / 'catalog/examples.json').read_text('utf8'))
guarded = set(json.loads((root / 'catalog/example-text-first.json').read_text('utf8')))
folder = 'assets/covers/examples/'
out = root / '_local/verification/example-previews'
out.mkdir(parents=True, exist_ok=True)
errors = []


def fresh(browser, width=390, height=844):
    page = browser.new_page(offline=True, reduced_motion='reduce', viewport=dict(width=width, height=height))
    page.set_default_timeout(7000)
    files = []
    def observe(req):
        if req.url.startswith(base):
            files.append(req.url[len(base):].split('?')[0].split('#')[0])
        elif not req.url.startswith(('data:', 'blob:', 'about:')):
            errors.append(req.url[:140])
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.on('request', observe)
    return page, files


def tab_to(p, selector):
    for _ in range(155):
        if p.evaluate('s=>document.activeElement.matches(s)', selector):
            return
        p.keyboard.press('Tab')
    raise AssertionError('Tab never reached ' + selector)


def result_state(p):
    return p.locator('.listing').evaluate_all("""els=>els.map(el=>[
      el.querySelector('.lOpen').dataset.id,
      Array.from(el.querySelectorAll('.lDots button')).map(n=>n.dataset.value)
    ])""")


def first_batch(browser, width, height):
    p, files = fresh(browser, width, height)
    p.goto(base + 'index.html')
    p.locator('main .cover').first.wait_for()
    tab_to(p, '[data-act=discover]')
    p.keyboard.press('Enter')
    tab_to(p, 'dialog a[href*="Five+examples"]')
    p.keyboard.press('Enter')
    p.wait_for_url(route)
    p.locator('.lOpen').first.wait_for()
    assert not any(x.startswith((folder, 'assets/examples/')) for x in files)
    state = result_state(p)
    assert len(state) == 36 and state[0][0] == 'art-deco'
    before = p.evaluate('localStorage.getItem("forma.v1")')
    p.screenshot(path=out/f'covers-{width}.png')
    tab_to(p, '#lPreviews')
    toggle = p.get_by_role('switch', name='Preview examples')
    expect(toggle).not_to_be_checked()
    p.keyboard.press('Space')
    first = p.locator('.lPreview').first
    first.wait_for()
    expect(toggle).to_be_focused()
    expect(toggle).to_be_checked()
    assert p.url == route and p.evaluate('localStorage.getItem("forma.v1")') == before
    assert state == result_state(p)
    assert p.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
    assert first.locator('img').evaluate('async img=>{await img.decode();return img.naturalWidth===360&&img.naturalHeight===240}')
    batch = list({x for x in files if x.startswith(folder)})
    assert folder + 'cards.js' in batch
    assert 1 <= len(batch)-1 <= 12
    assert not any(x.startswith('assets/examples/') for x in files)
    size = sum((root / name).stat().st_size for name in batch)
    assert size < 275000
    p.screenshot(path=out/f'examples-{width}.png')
    # A switch is an input. Leave it before using the library's slash shortcut.
    p.keyboard.press('Shift+Tab')
    p.keyboard.press('/')
    expect(p.locator('#libSearch')).to_be_focused()
    p.keyboard.press('ArrowDown')
    expect(first).to_be_focused()
    p.keyboard.press('Enter')
    p.locator('.pfExamples[data-active=anchor][data-picture=ready]').wait_for()
    expect(p.locator('.pfExampleArt')).to_have_attribute('alt', cards['art-deco']['examples'][0]['alt'])
    p.go_back()
    p.locator('dialog[open]').wait_for(state='hidden')
    expect(first).to_be_focused()
    expect(toggle).to_be_checked()
    assert p.url == route and state == result_state(p)
    p.locator('.lPreview[data-id=op-art]').press('Enter')
    p.locator('.pfPatternAlt').wait_for()
    expect(p.locator('.pfExampleArt')).to_be_hidden()
    expect(p.locator('[data-act=pfPattern]')).to_have_attribute('aria-expanded', 'false')
    p.screenshot(path=out/f'read-first-{width}.png')
    p.keyboard.press('Escape')
    expect(p.locator('.lPreview[data-id=op-art]')).to_be_focused()
    p.wait_for_url(route)
    toggle.press('Space')
    expect(toggle).not_to_be_checked()
    assert state == result_state(p) and not p.locator('.lPreview').count()
    p.close()
    print(width, 'px. Keyboard, Back, opt-out and hidden pattern passed.', size, 'preview bytes requested')


def inspect_cards(browser):
    p, files = fresh(browser)
    p.goto(route)
    p.locator('#lPreviews').press('Space')
    buttons = p.locator('.lOpen.lPreview')
    buttons.first.wait_for()
    while buttons.count() < len(cards):
        count = buttons.count()
        p.locator('#libList .flowMore [data-lib=more]').press('Enter')
        assert buttons.count() > count
        expect(buttons.nth(count)).to_be_focused()
    data = buttons.evaluate_all("""buttons=>buttons.map(b=>{
      const img=b.querySelector('img')
      return {key:b.dataset.id,description:b.getAttribute('aria-description'),title:b.closest('article').querySelector('.lSub span').textContent,
          alt:img?.alt,src:img?.dataset.coverSrc||img?.getAttribute('src'),loading:img?.loading,
          text:b.querySelector('.lReadFirst')?.innerText}
    })""")
    assert len(data) == len(cards) and {b['key'] for b in data} == set(cards)
    for b in data:
        k = b['key']
        record = cards[k]
        first = record['examples'][0]
        assert b['title'] == first['title'] and first['alt'] in b['description']
        for name in ('credit', 'rights'):
            assert first.get(name, record[name]) in b['description']
        if k in guarded:
            assert 'Read first' in b['text'] and not b.get('src'), b
            assert not (root / folder / (k + '.webp')).exists()
        else:
            assert b['alt'] == first['alt'] and b['loading'] == 'lazy'
            assert b['src'].startswith(folder+k+'.webp?v=')
    assert not any(x.startswith('assets/examples/') for x in files)
    p.close()
    print('Every card checked against actual Start text, credits and image safety.')


def criteria(browser):
    p, files = fresh(browser, 1440, 900)
    p.goto(route)
    toggle = p.locator('#lPreviews')
    toggle.press('Space')
    p.locator('.lPreview').first.wait_for()
    p.locator('.lDots button').first.press('Enter')
    expect(toggle).to_be_checked()
    q = parse_qs(urlsplit(p.url).fragment.removeprefix('view?'))
    assert q['near'][0].startswith('#') and q['Features'] == ['Five examples']
    order, url = result_state(p), p.url
    toggle.press('Space')
    assert p.url == url and result_state(p) == order
    toggle.press('Space')
    p.locator('#libSearch').fill('Art Deco')
    expect(p.locator('.lOpen').first).to_have_attribute('data-id', 'art-deco')
    params = p.url.split('#view?')[1]
    p.locator('#libTools [data-lib=savedViews]').press('Enter')
    p.locator('#libSave input').fill('Demo examples')
    p.locator('#libSave button').press('Enter')
    expect(p.locator('dialog[open]')).to_have_count(0)
    assert p.evaluate('S.searches[0].params') == params
    p.locator('.lClear').press('Enter')
    expect(toggle).to_have_count(0)
    p.locator('#libTools [data-lib=savedViews]').press('Enter')
    p.locator('[data-lib=restore]').first.press('Enter')
    p.wait_for_url(base+'directory.html#view?'+params)
    expect(toggle).not_to_be_checked()
    p.reload()
    expect(toggle).not_to_be_checked()
    assert p.locator('#libSearch').input_value() == 'Art Deco'
    p.locator('#libSearch').fill('zzzzzz-no-such-guide')
    expect(toggle).to_have_count(0)
    expect(p.locator('.lOpen')).to_have_count(0)
    p.close()
    print('Search, color sort, home state, stored criteria, reload and empty result passed.')


def other_views(browser):
    p, files = fresh(browser)
    for path in ('directory.html', 'catalog.html#view?set=guides&Features=Five+examples',
                 'wall.html#view?set=guides&Features=Five+examples', 'directory.html#view?set=guides&Features=unknown',
                 'directory.html#view?set=works&Features=Five+examples',route[len(base):]+'&five=1'):
        p.goto(base+path)
        p.locator('#libList :is(.lOpen,.rowName)').first.wait_for()
        assert not p.locator('#lPreviews').count()
    assert not any(f.startswith(folder) for f in files)
    p.goto(route+'&Discipline=Graphics')
    p.locator('.lOpen[data-application]').first.wait_for()
    assert not p.locator('#lPreviews,.lPreview').count()
    p.goto(route+'&Features=3D+examples')
    p.locator('#lPreviews').press('Space')
    p.locator('.lPreview').first.wait_for()
    assert p.locator('.lOpen[data-id=art-deco] img').get_attribute('src') == 'assets/transfers/sconce.webp'
    p.close()
    print('Ordinary views, other libraries, discipline, shortlist and 3D choices retained.')


def missing(browser):
    p, files = fresh(browser)
    session = p.context.new_cdp_session(p)
    paused = []
    session.on('Fetch.requestPaused', lambda event: paused.append(event['requestId']))
    session.send('Network.enable')
    session.send('Network.setCacheDisabled', {'cacheDisabled':True})
    session.send('Fetch.enable', {'patterns':[{'urlPattern':'*'+folder+'cards.js*'},{'urlPattern':'*'+folder+'art-deco.webp*'}]})
    def release(method='failRequest', **extra):
        end = time.monotonic()+6
        while not paused and time.monotonic()<end:
            p.wait_for_timeout(20)
        assert paused
        session.send('Fetch.'+method, dict(requestId=paused.pop(0), **extra))
    p.goto(route)
    toggle = p.locator('#lPreviews')
    toggle.press('Space')
    release(errorReason='Failed')
    expect(toggle).not_to_be_checked()
    assert not p.locator('.lPreview').count()
    toggle.press('Space')
    stale = b'document.currentScript.formaPreviews={version:"stale",records:{}};'
    release('fulfillRequest', responseCode=200, responseHeaders=[dict(name='Content-Type', value='text/javascript')], body=base64.b64encode(stale).decode())
    expect(toggle).not_to_be_checked()
    assert not p.locator('.lPreview').count()
    toggle.press('Space')
    toggle.press('Space')
    release('continueRequest')
    p.wait_for_load_state('networkidle')
    assert not p.locator('.lPreview').count()
    toggle.press('Space')
    release(errorReason='Failed')
    expect(p.locator('.lPreview[data-id=art-deco]')).to_contain_text('Preview unavailable')
    p.locator('.lPreview[data-id=art-deco]').press('Enter')
    p.locator('.pfExamples[data-active=anchor][data-picture=ready]').wait_for()
    p.close()
    print('Missing or stale index, fast opt-out and missing thumbnail keep ordinary gallery access.')


def pending_return(browser):
    # Escape closes the dialog before the return through browser history.
    # Hold that traversal until another control has received the next key.
    for shortcut in (True, False):
        p, _ = fresh(browser, 768, 960)
        p.goto(route)
        toggle = p.locator('#lPreviews')
        toggle.press('Space')
        card = p.locator('.lPreview[data-id=op-art]')
        card.press('Enter')
        p.locator('.pfPatternAlt').wait_for()
        p.evaluate("""()=>{
          const back = history.back.bind(history)
          history.back = ()=>{
            window.resumeReturn = back
            document.body.dataset.pending = 'yes'
          }
          window.addEventListener('popstate', ()=>document.body.dataset.returned='yes', {once:true})
        }""")
        p.keyboard.press('Escape')
        expect(p.locator('body')).to_have_attribute('data-pending', 'yes')
        expect(card).to_be_focused()
        if shortcut:
            p.keyboard.press('/')
            destination = p.locator('#libSearch')
        else:
            toggle.focus()
            p.keyboard.down('Space')
            destination = toggle
        expect(destination).to_be_focused()
        p.evaluate('resumeReturn()')
        expect(p.locator('body')).to_have_attribute('data-returned', 'yes')
        if not shortcut:
            p.keyboard.up('Space')
            expect(toggle).not_to_be_checked()
        expect(destination).to_be_focused()
        assert p.url == route and not p.locator('dialog[open]').count()
        p.close()
    print('A delayed return preserves search focus and a switch press after Escape.')


def delayed(browser):
    p, _ = fresh(browser)
    session = p.context.new_cdp_session(p)
    paused = []
    session.on('Fetch.requestPaused', lambda event: paused.append(event['requestId']))
    session.send('Fetch.enable', {'patterns':[{'urlPattern':'*'+folder+'cards.js*'}]})
    p.goto(route)
    p.locator('#lPreviews').press('Space')
    p.locator('.lOpen').first.press('Enter')
    p.locator('.pfExamples[data-active=anchor][data-picture=ready]').wait_for()
    assert len(paused) == 1
    session.send('Fetch.continueRequest', dict(requestId=paused.pop()))
    p.locator('#lPreviews[aria-busy]').wait_for(state='hidden')
    expect(p.locator('[data-act=pfExample][data-id=anchor]')).to_be_focused()
    p.go_back()
    expect(p.locator('.lPreview').first).to_be_focused()
    assert p.url == route
    p.close()
    print('Opening a result while the preview list is loading preserves keyboard return.')


with sync_playwright() as pw:
    browser = pw.chromium.launch()
    try:
        for width, height in [(320,740),(390,844),(768,960),(1440,900)]:
            first_batch(browser, width, height)
        inspect_cards(browser)
        criteria(browser)
        other_views(browser)
        missing(browser)
        delayed(browser)
        pending_return(browser)
        assert not errors, errors[:4]
    finally:
        browser.close()
