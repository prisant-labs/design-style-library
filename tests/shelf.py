"""Offline guide pins, role changes, credit, clean recipe and additive backup restore."""
from pathlib import Path
import json
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
address = (root / 'index.html').as_uri()
errors = []
initial = {'palette': 'riso', 'typography': 'news', 'structure': 'map'}
edited = {**initial, 'palette': 'night-rain'}
version1 = dict(format='forma-backup', version=1, saved=[], mixes=[], locks=[])
incoming = {**version1, 'version': 2, 'shelf': edited}
marker = 'Offline private example'
custom = dict(title=marker, subtitle='Quiet', list='One | Two | Three', brief=marker + ' <script>text</script>')
mix = ['synth', 'cabinet', 'natural', 'art-deco']
locks = [False, True, False, True]
seed = dict(mix=mix, locks=locks, custom=custom, searches=[dict(name=marker, params='set=guides&q=private')])
seed['case'] = 'Your content'


def fresh(browser, width=390, state=None, script='', route='#saved'):
    p = browser.new_page(offline=True, reduced_motion='reduce', viewport={'width': width, 'height': 844})
    p.set_default_timeout(5200)
    p.on('pageerror', lambda err: errors.append(str(err)))
    p.on('request', lambda req: errors.append('Unexpected network request') if req.url.startswith(('http:', 'https:')) else None)
    # Capture the exact public link without touching the system clipboard.
    p.add_init_script("Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.recipeCopy=text}}})")
    if script:
        p.add_init_script(script)
    p.goto(address + route)
    if state:
        p.evaluate("x=>localStorage.setItem('forma.v1', JSON.stringify(x))", state)
        p.reload()
    return p


def enter(p, selector):
    control = p.locator(selector).first
    control.wait_for()
    control.focus()
    p.keyboard.press('Enter')


def fits(p):
    assert p.evaluate("""()=>document.documentElement.scrollWidth<=innerWidth+1&&
        (!modal.open||modal.scrollWidth<=modal.clientWidth+1)&&
        [...document.querySelectorAll('#pinShelf,.pinProfile,.pinPicker,.pinTile')].every(e=>e.scrollWidth<=e.clientWidth+1)""")


def preserved(p, shelf):
    assert p.evaluate('[S.mix,S.locks,S.custom,S.shelf||{},S.saved,S.mixes]') == [mix, locks, custom, shelf, [], []]


def pin(p, role, key):
    p.goto(address + '#style/' + key)
    enter(p, '.pinProfile>summary')
    selector = f'.pinProfile [data-act=pinGuide][data-id="{role}|{key}"]'
    enter(p, selector)
    assert p.locator(selector).evaluate('b=>b===document.activeElement')
    fits(p)


def selected(p, role, key):
    enter(p, f'[data-act=choosePin][data-id={role}]')
    assert p.evaluate("document.activeElement.id==='pinSelect'")
    p.select_option('#pinSelect', key)
    fits(p)


def raw(p):
    return p.evaluate("[localStorage.getItem('forma.v1'),JSON.stringify(S)]")


def export_backup(p):
    with p.expect_download() as download:
        enter(p, '#modal [data-confirm]')
    assert download.value.suggested_filename == 'design-style-library-backup.json'
    return json.loads(download.value.path().read_text('utf8'))


def upload(p, data):
    p.locator('#backupFile').set_input_files(
        dict(name='shelf-test.json', mimeType='application/json', buffer=json.dumps(data).encode('utf8')))


def preview(p, data):
    enter(p, '[data-act=portable]')
    upload(p, data)
    p.locator('#dialog-title', has_text='Review restore').wait_for()
    fits(p)


def opt(p):
    p.locator('#modal [name=shelf]').press('Space')


def journey(browser, width):
    p = fresh(browser, width, seed)
    assert p.locator('#pinShelf[open]').count() == 0
    for role, key in initial.items():
        pin(p, role, key)
    preserved(p, initial)
    enter(p, '[data-act=openShelf]')
    assert p.evaluate("document.activeElement.matches('#pinShelf>summary')")
    fits(p)
    p.reload()
    preserved(p, initial)
    assert p.locator('#pinShelf .pinTile').count() == 3
    assert p.locator('.pinCredit').count() == 3
    body = p.locator('#pinShelf').inner_text()
    assert all(label in body for label in ('Risograph', 'Grenze Gotisch / Georgia', 'Connected stops'))
    assert marker not in body
    expected = p.evaluate("parts.record(['news','news','map','night-rain'])[3]")
    selected(p, 'palette', 'night-rain')
    enter(p, '#pinPreview .pinSource summary')
    assert expected['credit'] in p.locator('#pinPreview .pinSource').inner_text()
    assert p.locator('#pinPreview .pinSource a').get_attribute('href') == expected['url']
    p.keyboard.press('Escape')
    preserved(p, initial)
    selected(p, 'palette', 'night-rain')
    enter(p, '[data-act=savePin]')
    assert p.evaluate("document.activeElement.matches('[data-act=choosePin][data-id=palette]')")
    preserved(p, edited)
    enter(p, '[data-slot=palette] .pinSource summary')
    assert expected['credit'] in p.locator('#pinShelf .pinSource').inner_text()
    assert 'Cleveland Museum of Art' in expected['credit'] and 'CC0' in expected['credit']
    fits(p)
    enter(p, '[data-act=dropPin][data-id=structure]')
    assert p.evaluate("document.activeElement.matches('[data-act=choosePin][data-id=structure]')")
    assert p.locator('[data-act=copyShelf]').count() == p.locator('[data-act=previewShelf]').count() == 0
    preserved(p, dict(palette='night-rain', typography='news'))
    enter(p, '[data-act=undoPin]')
    preserved(p, edited)
    assert p.locator('[data-act=undoPin]').count() == 0
    enter(p, '[data-act=dropPin][data-id=structure]')
    selected(p, 'structure', 'map')
    enter(p, '[data-act=savePin]')
    preserved(p, edited)
    enter(p, '[data-act=copyShelf]')
    copy = p.evaluate('recipeCopy')
    assert copy == 'https://projects.prisantlabs.com/design-style-library/#recipe/news,news,map,night-rain'
    assert marker not in copy and 'file:' not in copy
    with p.expect_download() as event:
        enter(p, '[data-act=shelfCredits]')
    assert event.value.suggested_filename == 'design-style-library-recipe.txt'
    recipe = event.value.path().read_text('utf8')
    assert all(s in recipe for s in [expected['credit'], expected['url'], copy, 'Newspaper', 'Transit Atlas',
                                      'Rain Screen', 'Grenze Gotisch / Georgia', 'Fixed surface'])
    assert all(s not in recipe for s in [marker, 'file:', 'cabinet', 'art-deco', 'synth', '<script>'])
    enter(p, '[data-act=previewShelf]')
    assert p.url.endswith('#recipe/news,news,map,night-rain')
    preserved(p, edited)
    p.go_back()
    p.locator('#pinShelf[open]').wait_for()
    p.go_forward()
    p.locator('.sharedRecipe').wait_for()
    preserved(p, edited)
    enter(p, '[data-act=useRecipe]')
    assert p.evaluate('[S.mix,S.locks]') == [['news', 'news', 'map', 'night-rain'], [False] * 4]
    enter(p, '[data-act=undo]')
    preserved(p, edited)
    p.goto(address + '#saved')
    enter(p, '[data-slot=structure] [data-act=audition]')
    preserved(p, edited)
    enter(p, '[data-act=usePart]')
    assert p.evaluate('[S.mix,S.locks]') == [[*mix[:2], 'map', mix[3]], [False, True, True, True]]
    enter(p, '[data-act=undo]')
    preserved(p, edited)
    p.goto(address + '#saved')
    enter(p, '[data-act=portable]')
    assert not p.locator('#modal [name=shelf]').is_checked()
    assert not p.locator('#modal [name=project]').is_checked()
    v1 = export_backup(p)
    assert v1 == {**version1, 'preferences': dict(small=False, medium='m', infinite=False)}
    p.locator('#modal [name=preferences]').press('Space')
    opt(p)
    file = export_backup(p)
    assert file == incoming
    p.close()
    q = fresh(browser, width, route='#' + copy.split('#')[1])
    assert q.evaluate('parts.recipe()') == ['news', 'news', 'map', 'night-rain']
    assert marker not in q.locator('body').inner_text()
    assert q.evaluate('[S.saved,S.shelf||{},S.custom.title]') == [[], {}, '']
    q.close()
    print(f'PASS {width} px keyboard pin, reload, change, credit, remove, clean recipe, Back/Forward, Mixer undo and opt-in file')
    return file


def restore(browser, incoming_file):
    p = fresh(browser, 320)
    original = raw(p)
    preview(p, incoming_file)
    assert p.locator('#modal [data-confirm]').is_disabled()
    assert not p.locator('#modal [name=shelf]').is_checked()
    assert 'version 2' in p.locator('.portablePanel').inner_text()
    opt(p)
    p.keyboard.press('Escape')
    assert raw(p) == original
    preview(p, incoming_file)
    opt(p)
    enter(p, '#modal [data-confirm]')
    assert p.evaluate('S.shelf') == edited
    enter(p, '#undoRestore')
    assert raw(p) == original
    p.keyboard.press('Escape')
    preview(p, incoming_file)
    opt(p)
    enter(p, '#modal [data-confirm]')
    p.keyboard.press('Escape')
    p.reload()
    assert p.evaluate('S.shelf') == edited
    assert p.locator('#pinShelf .pinSource').count() == 1
    earlier = raw(p)
    preview(p, incoming_file)
    assert p.locator('#modal [data-confirm]').is_disabled()
    assert p.locator('#modal [name=shelf]').count() == 0
    assert 'Already pinned' in p.locator('.portableSkipped').text_content()
    p.keyboard.press('Escape')
    assert raw(p) == earlier
    p.close()
    state = {**seed, 'shelf': {'palette': 'riso'}}
    p = fresh(browser, 1280, state)
    original = raw(p)
    changed = {**incoming_file, 'shelf': {**edited, 'structure': 'lost-guide'}, 'saved': ['news']}
    preview(p, changed)
    notes = p.locator('.portableSkipped').text_content()
    assert 'Kept local pin' in notes and 'Unavailable guide' in notes
    assert 'Transit Atlas' not in p.locator('.portableOptions').text_content()
    opt(p)
    enter(p, '#modal [data-confirm]')
    assert p.evaluate('[S.saved,S.shelf,S.custom,S.mix]') == [['news'], dict(palette='riso', typography='news'), custom, mix]
    enter(p, '#undoRestore')
    assert raw(p) == original
    p.keyboard.press('Escape')
    preview(p, {**incoming_file, 'shelf': {'structure': 'cma-95381'}})
    assert 'Unavailable guide' in p.locator('.portableSkipped').text_content()
    assert p.locator('#modal [data-confirm]').is_disabled()
    p.keyboard.press('Escape')
    preview(p, {**version1, 'saved': ['map']})
    assert p.locator('#modal [name=shelf]').count() == 0
    enter(p, '#modal [data-confirm]')
    assert p.evaluate('[S.saved,S.shelf]') == [['map'], {'palette': 'riso'}]
    enter(p, '#undoRestore')
    p.keyboard.press('Escape')
    assert raw(p) == original
    preview(p, incoming_file)
    opt(p)
    p.evaluate("localStorage.setItem('forma.v1', JSON.stringify({shelf:{structure:'news'}}))")
    changed_state = raw(p)
    enter(p, '#modal [data-confirm]')
    assert 'another tab' in p.locator('.portablePanel [role=alert]').inner_text()
    assert raw(p) == changed_state
    p.keyboard.press('Escape')
    enter(p, '[data-act=dropPin][data-id=palette]')
    assert raw(p) == changed_state
    assert 'changed elsewhere' in p.locator('#status').inner_text()
    p.close()
    print('PASS restore preview, cancel, reload, duplicates, unavailable, local wins, stale write, v1, exact undo')


def malformed(browser):
    p = fresh(browser, state={**seed, 'shelf': initial})
    original = raw(p)
    for bad in [{**version1, 'version': 2}, {**version1, 'shelf': edited}, {**incoming, 'version': 3},
                *[{**incoming, 'shelf': val} for val in (None, 'news', ['map'], {}, {'font': 'map'},
                    {'palette': {'key': 'riso'}}, {'structure': ''}, {'typography': 'news~test'},
                    {'palette': 'a' * 129}, {'__proto__': 'news'}, {'palette': 'x"><img src=x>'})]]:
        enter(p, '[data-act=portable]')
        upload(p, {**bad, 'saved': ['map']})
        p.locator('.portablePanel [role=alert]', has_text='Nothing changed').wait_for()
        assert raw(p) == original
        p.keyboard.press('Escape')
    p.close()
    p = fresh(browser, state={'shelf': {'unknown': 'riso'}})
    original = raw(p)
    assert p.locator('.pinWarning').count() == 1
    enter(p, '[data-act=portable]')
    upload(p, incoming)
    p.locator('.portablePanel [role=alert]', has_text='unfamiliar shelf').wait_for()
    assert raw(p) == original
    p.close()
    p = fresh(browser, 320, state={'shelf': {'typography': 'missing-guide', 'structure': 'map'}})
    assert 'Guide unavailable' in p.locator('[data-slot=typography]').inner_text()
    assert p.locator('[data-act=previewShelf]').count() == 0
    enter(p, '[data-act=portable]')
    opt(p)
    assert export_backup(p)['shelf'] == {'structure': 'map'}
    p.keyboard.press('Escape')
    enter(p, '[data-act=dropPin][data-id=typography]')
    assert p.evaluate('S.shelf') == {'structure': 'map'}
    p.close()
    print('PASS strict versions, malformed and hostile pin data, unfamiliar storage and unavailable guide recovery')


def blocked(browser):
    for scenario in ("Storage.prototype.getItem=()=>{throw Error('Blocked')}",
                     "Storage.prototype.setItem=()=>{throw Error('Full')}",
                     "localStorage.setItem('forma.v1','{')"):
        p = fresh(browser, 320, script=scenario)
        pin(p, 'typography', 'news')
        assert p.evaluate('visitOnly&&S.shelf.typography==="news"')
        assert 'This visit only' in p.locator('.pinProfile').inner_text()
        enter(p, '[data-act=openShelf]')
        assert 'This visit only' in p.locator('#pinShelf').inner_text()
        enter(p, '[data-act=portable]')
        assert p.locator('#chooseBackup').is_disabled()
        opt(p)
        assert export_backup(p)['shelf'] == {'typography': 'news'}
        if scenario.startswith('localStorage'):
            assert p.evaluate("localStorage.getItem('forma.v1')") == '{'
        fits(p)
        p.close()
    p = fresh(browser, state={'shelf': {'palette': 'riso'}})
    preview(p, incoming)
    opt(p)
    p.evaluate("()=>{Storage.prototype.setItem=()=>{throw Error('quota')}}")
    original = raw(p)
    enter(p, '#modal [data-confirm]')
    assert 'could not write' in p.locator('.portablePanel [role=alert]').inner_text()
    assert raw(p) == original
    p.close()
    print('PASS visit-only rescue after blocked reads, quota or corrupt data, restore write failure leaves state intact')



def filtered(browser):
    p = fresh(browser, 390, seed, route='#explore')
    p.locator('#query').fill('Risograph')
    enter(p, '.cover[data-id=riso]')
    enter(p, '.pinProfile>summary')
    toggle = '[data-act=pinGuide][data-id="palette|riso"]'
    enter(p, toggle)
    preserved(p, {'palette': 'riso'})
    enter(p, toggle)
    preserved(p, {})
    enter(p, toggle)
    p.keyboard.press('Escape')
    # Back restores focus to the Explore card after the dialog closes.
    # Wait for that return before moving focus to Saved.
    p.wait_for_function("()=>!modal.open && !!history.state?.flowAt")
    assert p.locator('#query').input_value() == 'Risograph'
    enter(p, '#bar [href="#saved"]')
    enter(p, '[data-slot=palette] [data-act=detail]')
    enter(p, '.pinProfile>summary')
    enter(p, '[data-act=pinGuide][data-id="typography|riso"]')
    p.keyboard.press('Escape')
    p.wait_for_function("()=>!modal.open")
    preserved(p, {'palette': 'riso', 'typography': 'riso'})
    assert p.locator('#pinShelf [data-act=detail]').count() == 2
    pin(p, 'typography', 'news')
    preserved(p, {'palette': 'riso', 'typography': 'news'})
    enter(p, '[data-act=openShelf]')
    enter(p, '[data-slot=typography] [data-act=undoPin]')
    preserved(p, {'palette': 'riso', 'typography': 'riso'})
    p.goto(address + '#recipe/news,news,lost-guide,riso')
    p.locator('.recipeError').wait_for()
    preserved(p, {'palette': 'riso', 'typography': 'riso'})
    p.close()
    print('PASS filtered Explore, profile toggle, Saved guide, duplicate source in two roles, replacement undo, bad recipe')


def edited_role(browser):
    p = fresh(browser, 390, {**seed, 'shelf': initial})
    original = ['news', 'news', 'map', 'riso']
    for slot, replacement, pos in [('typography', 'art-deco', 0), ('structure', 'cabinet', 2), ('palette', 'wood', 3)]:
        selected(p, slot, replacement)
        enter(p, '[data-act=savePin]')
        enter(p, '[data-act=previewShelf]')
        expected = [*original]
        expected[pos] = replacement
        assert p.evaluate('parts.recipe()') == expected
        p.go_back()
        p.locator('#pinShelf[open]').wait_for()
        enter(p, '[data-act=undoPin]')
        preserved(p, initial)
    p.close()
    print('PASS independent palette, type and shape replacement with a constant public material')


with sync_playwright() as pw:
    browser = pw.chromium.launch()
    try:
        for width in (320, 390, 1376):
            exported = journey(browser, width)
        filtered(browser)
        edited_role(browser)
        restore(browser, exported)
        malformed(browser)
        blocked(browser)
    finally:
        browser.close()
assert not errors, errors
