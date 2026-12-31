"""Saved round trips between fresh offline origins and direct local HTML. All data is synthetic."""
from pathlib import Path
from urllib.parse import unquote, urlsplit
from playwright.sync_api import sync_playwright
import json

root = Path(__file__).resolve().parents[1]
proof = root / '_local' / 'verification'
proof.mkdir(parents=True, exist_ok=True)
disk = root.as_uri() + '/'
origin_a, origin_b = 'https://a.forma.test/edition/', 'https://b.forma.test/edition/'
errors = []
term, work = 'aat-300019031', 'cma-95381'
mix = ['news', 'riso~lagoon~3', 'map']
extended = ['art-deco', 'synth', 'cabinet~archive~48', work]
poster = ['synth', 'cabinet', 'art-deco~matinee~3~mono']
project = dict(title='Orchard Lines', subtitle='River Walk', list='Seed | Red | 10\nLeaf | Gold | 20',
               brief='Fictional private text <img src=x onerror=alert(1)>')
patterns = dict(name='Paper studies', params='set=guides&Discipline=Graphics&Discipline=Painting&Mood=Quiet&sort=name&q=folding&omit=blue')
omitted = dict(name='Omitted search', params='set=works&q=secret')
source = dict(saved=['art-nouveau', work, term], mixes=[mix, extended, poster],
              mixLocks=[[True, False, False], [True, True, False, False], [False, False, True]],
              searches=[patterns, omitted], small=True, medium='d', infinite=True, custom=project, case='Your content',
              compare=['map', 'news'], history=['swan'], mix=['news', 'map', 'synth'],
              photo='fictional photo marker', draft='fictional studio marker')
portable = dict(format='forma-backup', version=1, saved=source['saved'], mixes=source['mixes'],
                locks=source['mixLocks'], preferences=dict(small=True, medium='d', infinite=True))


def deliver(route):
    # The browser sees distinct HTTPS origins. Fulfil requests in memory with the local app files.
    url = urlsplit(route.request.url)
    if url.hostname not in ('a.forma.test', 'b.forma.test') or not url.path.startswith('/edition/'):
        errors.append('Unexpected request ' + str(url.hostname))
        return route.abort()
    path = (root / unquote(url.path[9:])).resolve()
    if root not in path.parents or not path.is_file():
        errors.append('Missing resource ' + url.path)
        return route.abort()
    route.fulfill(path=path)


def visit(browser, base=disk, width=390, seed=None, init=None):
    p = browser.new_page(viewport=dict(width=width, height=844), reduced_motion='reduce', offline=True)
    if base != disk:
        p.route('**/*', deliver)
    p.on('pageerror', lambda err: errors.append(str(err)))
    p.set_default_timeout(10000)
    if init:
        p.add_init_script(init)
    p.goto(base + 'index.html#saved')
    if seed is not None:
        p.evaluate("x=>localStorage.setItem('forma.v1', JSON.stringify(x))", seed)
        p.reload()
    p.locator('[data-act=portable]').wait_for()
    return p


def state(p):
    return p.evaluate("[localStorage.getItem('forma.v1'),JSON.stringify(S)]")


def review(p):
    p.locator('[data-act=portable]').press('Enter')
    p.locator('#chooseBackup').wait_for()
    assert p.evaluate("modal.open && document.activeElement.matches('#modal [data-act=close]')")


def cancel(p):
    p.keyboard.press('Escape')
    p.wait_for_function("()=>!modal.open && document.activeElement.matches('[data-act=portable]')")


def upload(p, data, name='forma-backup.json', mime='application/json'):
    raw = data if isinstance(data, bytes) else json.dumps(data).encode('utf8')
    p.locator('#backupFile').set_input_files(dict(name=name, mimeType=mime, buffer=raw))


def preview(p, data):
    review(p)
    upload(p, data)
    p.locator('#dialog-title', has_text='Review restore').wait_for()
    assert p.evaluate('modal.scrollWidth <= modal.clientWidth + 1')


def press(p):
    p.locator('[data-confirm]').press('Enter')


def apply(p):
    press(p)
    p.locator('#undoRestore').wait_for()
    assert state(p)[0]


def search(p):
    p.locator('summary', has_text='Choose searches').press('Enter')
    p.locator('[name=search]').first.press('Space')


def download(p, legacy=False):
    with p.expect_download() as event:
        if legacy:
            p.locator('[data-act=backup]').press('Enter')
        else:
            press(p)
    assert event.value.suggested_filename == ('design-style-library-collection.json' if legacy else 'design-style-library-backup.json')
    return json.loads(event.value.path().read_text('utf8'))


def capture(p, tag):
    width = p.viewport_size['width']
    assert p.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
    assert p.evaluate('!modal.open || modal.scrollWidth <= modal.clientWidth + 1')
    p.evaluate('document.fonts.ready')
    p.screenshot(path=proof / f'portable-{tag}-{width}.png')


def round_trip(browser):
    a = visit(browser, origin_a, 1366, source)
    assert a.evaluate("location.origin==='https://a.forma.test' && !navigator.onLine")
    assert a.evaluate("!S.mixes.some(parts.missing)")
    legacy = download(a, True)
    assert [v['key'] for v in legacy['saved']] == source['saved'] and 'name' in legacy['saved'][0]
    assert legacy['sourceKeys'] == source['mixes'] and legacy['locks'] == source['mixLocks']
    review(a)
    capture(a, 'backup')
    assert not a.locator('input[name=project]').is_checked()
    assert not a.locator('[name=search]:checked').count()
    assert download(a) == portable  # No project, history, active mix, search terms, draft or photo.
    a.locator('input[name=project]').press('Space')
    search(a)
    assert 'folding' in a.inner_text('.portableOptions')
    full = download(a)
    assert full == dict(portable, searches=[patterns], project=project)
    cancel(a)

    b = visit(browser, origin_b)
    assert b.evaluate("location.origin==='https://b.forma.test' && !navigator.onLine")
    assert state(b)[0] is None
    preview(b, full)
    assert not b.locator('.portablePanel :checked').count()
    assert b.locator('.portablePanel summary', has_text='3 mixes').count()
    assert not b.locator('.portablePanel img').count()
    capture(b, 'preview')
    b.locator('.portablePanel button', has_text='Cancel').press('Enter')
    b.wait_for_function('()=>!modal.open')
    assert state(b)[0] is None
    preview(b, full)
    for name in ('preferences', 'project'):
        b.locator(f'[name={name}]').press('Space')
    search(b)
    assert b.inner_text('.portableActions [role=status]') == '3 items · 3 mixes · 1 search · display settings · project text'
    apply(b)
    capture(b, 'done')
    b.locator('#undoRestore').press('Enter')
    assert state(b)[0] is None
    cancel(b)
    preview(b, full)
    for name in ('preferences', 'project'):
        b.locator(f'[name={name}]').press('Space')
    search(b)
    apply(b)
    cancel(b)
    b.reload()
    current = b.evaluate('S')
    for k in ('saved', 'mixes', 'mixLocks', 'small', 'medium', 'infinite', 'custom'):
        assert current[k] == source[k], k
    assert current['searches'] == [patterns] and current['compare'] == current['history'] == []
    assert current['case'] == 'Field guide' and 'draft' not in current and 'photo' not in current
    capture(b, 'saved')
    b.goto(origin_b + 'directory.html')
    b.locator('[data-lib=open]:visible').press('Enter')
    b.locator('[data-lib=savedViews]:visible').first.press('Enter')
    b.locator('[data-lib=restore]').press('Enter')
    assert b.input_value('#libSearch') == 'folding'
    assert b.evaluate("new URLSearchParams(location.hash.slice(6)).get('Mood')==='Quiet'&&new URLSearchParams(location.hash.slice(6)).getAll('Discipline').join(',')==='Graphics,Painting'")
    b.goto(origin_b + 'index.html#saved')
    review(b)
    capture(b, 'backup')
    assert download(b) == portable
    b.locator('input[name=project]').press('Space')
    search(b)
    returned = download(b)
    assert returned == full
    before = state(a)
    preview(a, returned)
    assert 'Nothing new' in a.inner_text('.portablePanel') and a.locator('[data-confirm]').is_disabled()
    cancel(a)
    assert state(a) == before
    a.close()
    b.close()
    print('Two offline origin round trip, opt-ins, search reuse, undo and duplicate pass.')
    return legacy, full


def disk_legacy(browser, legacy):
    # Restore the old full-record download on disk, then import it again without duplicating anything.
    p = visit(browser, width=320)
    preview(p, legacy)
    assert 'Collection JSON' in p.inner_text('.portablePanel') and state(p)[0] is None
    capture(p, 'legacy')
    apply(p)
    cancel(p)
    p.reload()
    p.locator('[data-act=backup]').wait_for()
    current = p.evaluate('S')
    for k in ('saved', 'mixes', 'mixLocks'):
        assert current[k] == source[k]
    assert current['custom']['title'] == '' and not current.get('searches')
    before = state(p)
    preview(p, legacy)
    assert p.locator('[data-confirm]').is_disabled()
    cancel(p)
    assert state(p) == before
    basic = dict(saved=[dict(key='riso', name='<img src=x>')], mixes=[[dict(key=k) for k in ['news', 'synth', 'map']]])
    preview(p, basic)
    assert '<img' not in p.inner_text('.portablePanel') and not p.locator('.portablePanel img').count()
    apply(p)
    assert p.evaluate("S.saved.at(-1)==='riso' && !S.mixLocks.at(-1).some(Boolean)")
    p.locator('#undoRestore').press('Enter')
    assert state(p) == before
    p.close()
    print('Direct local HTML, legacy records, locks and repeated import pass.')


def conflicts(browser, full):
    local = dict(saved=['map', work], mixes=[mix], mixLocks=[[False, False, True]],
                 searches=[dict(name=patterns['name'], params='set=works')],
                 custom=dict(project, title='Keep this project'), history=['swan'], compare=['map'])
    p = visit(browser, width=1366, seed=local)
    before = state(p)
    stale = dict(full, saved=[work, 'news', 'old-guide', 'news'],
                 mixes=[mix, poster, poster, ['news', 'expired', 'map'], [work, 'synth', 'map']],
                 locks=[[True, False, False]] * 5,
                 searches=[patterns, dict(name='Bad mood', params='set=guides&Mood=Unknown'),
                           dict(name='Bad focus', params='set=guides&focus=expired'),
                           dict(name='Unfamiliar', params='set=guides&Discipline=Undocumented'),
                           dict(name='Stale pick', params='set=guides&five=1&picks=map%2Cmissing')])
    preview(p, stale)
    assert not p.locator('.portablePanel input[name=project],.portablePanel input[name=search]').count()
    p.locator('.portableSkipped summary').press('Enter')
    skipped = p.inner_text('.portableSkipped')
    for reason in ['old-guide', 'Kept earlier locks', 'Duplicate mix', 'existing project text', 'expired',
                   'Search name in use', 'Unsupported search filters', 'Stale pick']:
        assert reason in skipped, skipped
    capture(p, 'conflicts')
    assert state(p) == before
    apply(p)
    current = p.evaluate('S')
    assert current['saved'] == ['map', work, 'news'] and current['mixes'] == [mix, poster]
    assert current['mixLocks'] == local['mixLocks'] + [[True, False, False]]
    assert current['small'] is False and current['medium'] == 'm'
    for k in ('custom', 'searches', 'compare', 'history'):
        assert current[k] == local[k]
    p.locator('#undoRestore').press('Enter')
    assert state(p) == before
    cancel(p)
    preview(p, dict(portable, saved=['news'], mixes=[], locks=[],
                    preferences=dict(small=False, medium='m', infinite=False)))
    assert 'Display settings already match.' in p.inner_text('.portablePanel')
    assert p.locator('.portableSkipped').count() == 0
    cancel(p)
    preview(p, dict(format='forma-backup', version=1, saved=['only-stale'], mixes=[], locks=[]))
    assert p.locator('[data-confirm]').is_disabled()
    cancel(p)
    assert state(p) == before
    p.close()
    print('Source validity, stale keys, search values, duplicates, order, locks and project conflicts pass.')


def invalid(browser):
    p = visit(browser, seed=dict(saved=['riso'], history=['map'], custom=project))
    before = state(p)
    bad = [
        (b'{}', 'wrong.html', 'text/html'), (b'{}', 'wrong.json', 'text/html'),
        (b'',), (b' ' * (8 * 1024 * 1024 + 1),), (b'\xffinvalid',), (b'{broken',),
        ([1, 2],), (dict(version=2, format='forma-backup'),), (dict(direction=[], content={}),),
        (dict(portable, locks=[]),), (dict(portable, preferences=dict(small='yes', medium='d', infinite=True)),),
        (dict(portable, project=dict(project, list=[])),), (dict(portable, saved=[None]),),
        (dict(portable, saved=['<img src=x>']),), (dict(portable, __proto__=dict(test=True)),),
        (dict(saved=[], mixes=[[dict(key='map')]], locks=[]),),
        (dict(saved=[], mixes=[mix], sourceKeys=[['news', 'riso', 'synth']]),)
    ]
    for case in bad:
        review(p)
        upload(p, *case)
        p.locator('.portablePanel [role=alert]').wait_for()
        assert 'Nothing changed' in p.inner_text('.portablePanel [role=alert]')
        cancel(p)
        assert state(p) == before
    # A cancelled file picker leaves the dialog open. Dismissing during an async read cannot reopen it.
    review(p)
    p.locator('#backupFile').set_input_files([])
    assert p.locator('#chooseBackup').is_enabled()
    p.evaluate("""() => {
        const read = File.prototype.arrayBuffer
        File.prototype.arrayBuffer = function() {
            return new Promise(resolve=>{window.finishRead=()=>resolve(read.call(this))})
        }
    }""")
    upload(p, dict(portable, saved=['news']))
    p.wait_for_function('()=>!!window.finishRead')
    assert p.locator('#chooseBackup').is_disabled()
    cancel(p)
    review(p)
    p.evaluate('()=>window.finishRead()')
    p.evaluate('()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
    assert p.locator('#chooseBackup').is_enabled()
    cancel(p)
    assert state(p) == before
    p.close()
    print('Malformed files, unsupported formats, size, encoding and interrupted reads pass.')


def failures(browser):
    local = dict(saved=['riso'], custom=project)
    p = visit(browser, seed=local)
    before = state(p)
    preview(p, portable)
    p.evaluate("""() => {
        const set = Storage.prototype.setItem
        Storage.prototype.setItem = function(key, value) {
            if (window.block && key==='forma.v1') throw new DOMException('Full','QuotaExceededError')
            return set.call(this, key, value)
        }
        window.block=true
    }""")
    press(p)
    assert 'could not write' in p.inner_text('.portablePanel [role=alert]')
    assert state(p) == before
    p.evaluate('window.block=false')
    apply(p)
    merged = state(p)
    p.evaluate('window.block=true')
    p.locator('#undoRestore').press('Enter')
    assert 'still in place' in p.inner_text('.portablePanel [role=alert]') and state(p) == merged
    p.evaluate('window.block=false')
    p.locator('#undoRestore').press('Enter')
    assert state(p) == before
    cancel(p)
    preview(p, portable)
    p.evaluate("localStorage.setItem('forma.v1', JSON.stringify({saved:['news']}))")
    changed = state(p)
    press(p)
    assert 'another tab' in p.inner_text('.portablePanel [role=alert]') and state(p) == changed
    cancel(p)
    p.reload()
    preview(p, portable)
    apply(p)
    p.evaluate("localStorage.setItem('forma.v1', JSON.stringify({saved:['map']}))")
    changed = state(p)
    p.locator('#undoRestore').press('Enter')
    assert 'another tab' in p.inner_text('.portablePanel [role=alert]') and state(p) == changed
    p.close()
    for init in ("Storage.prototype.getItem=()=>{throw Error('Blocked')}", "localStorage.setItem('forma.v1','{')"):
        p = visit(browser, init=init)
        p.locator('header a[href="#explore"]').first.press('Enter')
        p.locator('#content [data-act=save]').first.press('Enter')
        p.locator('header a[href="#saved"]').first.press('Enter')
        review(p)
        assert p.locator('#chooseBackup').is_disabled() and p.locator('.portableBlocked').is_visible()
        capture(p, 'blocked')
        assert download(p)['saved'] == p.evaluate('S.saved')
        if init.startswith('localStorage'):
            assert state(p)[0] == '{'
        p.close()
    print('Blocked reads and writes, undo failure, invalid local storage, visit-only backup and stale tabs pass.')

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    try:
        old, backup = round_trip(browser)
        disk_legacy(browser, old)
        conflicts(browser, backup)
        invalid(browser)
        failures(browser)
        assert not errors, errors
    finally:
        browser.close()
