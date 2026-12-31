"""One offline museum study, both color readings, existing Mixer and real downloads."""
from pathlib import Path
import json
import re
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
APP = (ROOT / 'index.html').as_uri()
OUT = ROOT / '_local' / 'verification' / 'museum-palette'
OUT.mkdir(parents=True, exist_ok=True)
WORK, GUIDE = 'cma-164667', 'ikat'
OBJ = 'Length of silk velvet ikat'
SOURCE = 'https://clevelandart.org/art/2006.153'
CREDIT = ['Gift of Guido Goldman', '2006.153', 'CC0', 'Cleveland Museum of Art']
DARK, LIGHT = '#320e1b', '#c1b6ac'
PROGRAM = 'art-deco~seaside~6~mono'
CONTENT = dict(title='Night watch', subtitle='Three studies in color',
               list='One | 01 | Compass\nTwo | 02 | Lantern\nThree | 03 | Texture',
               brief='NOTES_ONLY_TEXT')
MIX = ['news', 'synth', PROGRAM, 'wood']
LOCKS = [True, False, True, True]
ERRORS = []
NETWORK = []


def tab(browser, width=1440):
    p = browser.new_page(offline=True, reduced_motion='reduce', viewport={'width':width, 'height':870})
    p.set_default_timeout(7000)
    p.on('pageerror', lambda error: ERRORS.append(str(error)))
    p.on('request', lambda req: NETWORK.append(req.url) if req.url.startswith(('http:', 'https:')) else None)
    return p


def button(p, action, key=None):
    identity = '' if key is None else f'[data-id="{key}"]'
    return p.locator(f'[data-act="{action}"]{identity}:visible').first


def press(p, action, key=None):
    button(p, action, key).press('Enter')


def state(p):
    return p.evaluate('[S.mix,S.locks,S.medium,S.case,S.selected,S.custom,S.saved,S.mixes]')


def paper(p, selector):
    return p.locator(selector+' .proof').first.evaluate("e=>e.style.getPropertyValue('--paper')")


def fits(p):
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    if p.locator('#modal[open]').count():
        assert p.evaluate('modal.scrollWidth<=modal.clientWidth+1')


def photo(p, name):
    p.evaluate('document.fonts.ready')
    fits(p)
    p.screenshot(path=OUT/(name+'.png'))


def download(p, action, prefix):
    with p.expect_download() as pending:
        press(p, action)
    target = OUT / (prefix+'-'+pending.value.suggested_filename)
    pending.value.save_as(target)
    return target


def verify_proof(browser, path, medium, label, paper_color, custom):
    html = path.read_text('utf8')
    for forbidden in ['NOTES_ONLY_TEXT', 'UNRELATED_SAVED', 'file:', 'localStorage', 'sessionStorage']:
        assert forbidden not in html, forbidden
    p = tab(browser, 320)
    try:
        p.goto(path.as_uri())
        p.locator('#view .proof').first.wait_for()
        credit = p.locator('.projectCredits > div').last
        assert credit.locator('a').get_attribute('href') == SOURCE
        assert all(term in credit.inner_text() for term in [*CREDIT, OBJ, label, 'digital image'])
        assert p.locator('#edition').input_value() == medium
        if custom:
            assert p.evaluate("JSON.parse(document.getElementById('project').textContent).selected") == 1
        for value in 'mwdp':
            p.select_option('#edition', value)
            p.locator('#view .m-'+value+' .proof').first.wait_for()
            assert paper(p, '#view') == paper_color
            fits(p)
            if custom:
                assert p.locator('#view .billCrown[data-steps="6"]').count()
                assert 'Two' in p.locator('#view .entry.selected').first.text_content()
                assert 'Lantern' in p.locator('#view .lead .caption').first.text_content()
            if value == medium:
                photo(p, label.split()[0]+'-download-320')
        assert label in p.locator('#view .printDirection').first.text_content()
        assert '2006.153' in p.locator('#view .printDirection').first.text_content()
        pdf = p.pdf(path=path.with_suffix('.pdf'), prefer_css_page_size=True, print_background=True)
        assert len(re.findall(rb'/Type\s*/Page\b', pdf)) >= 2
        if custom:
            p.select_option('#edition', 'd')
            p.locator('#view .entry').last.press('Enter')
            assert 'Texture' in p.locator('#view .lead .caption').first.text_content()
            p.select_option('#edition', 'm')
            assert 'Three' in p.locator('#view .entry.selected').first.text_content()
    finally:
        p.context.close()


def from_guide(browser):
    p = tab(browser)
    try:
        p.goto(APP+'#mixer')
        p.locator('#working').wait_for()
        p.evaluate("""fixture=>{
          Object.assign(S,fixture); persist()
        }""", dict(mix=MIX, locks=LOCKS, custom=CONTENT, selected=1, medium='m',
                   case='Your content', saved=['UNRELATED_SAVED'], mixes=[['wood','news','riso']]))
        p.goto('about:blank')
        p.goto(APP+'#style/'+WORK)
        p.locator('.observation button').first.wait_for()
        before = state(p)
        assert before[:6] == [MIX, LOCKS, 'm', 'Your content', 1, CONTENT], before
        assert OBJ in p.locator('.detail h1').inner_text()
        photo(p, 'work-1440')
        p.locator('.observation button[data-id=ikat]').press('Enter')
        press(p, 'pfExample', 'variation')
        p.locator('.pfExamples[data-active=variation]').wait_for()
        assert p.url.endswith('#style/ikat/example-variation')
        button(p,'audition','ikat|3').scroll_into_view_if_needed()
        photo(p, 'guide-1440')
        press(p,'audition','ikat|3')
        assert paper(p, '#partProof') == LIGHT
        assert button(p, 'textileTone', GUIDE).get_attribute('aria-pressed') == 'true'
        assert 'Actual dyes may differ' in p.locator('.textileLab').inner_text()
        assert p.locator('.textileLab a').first.get_attribute('href') == SOURCE
        assert 'Two' in p.locator('#partProof .entry.selected').first.text_content()
        press(p,'textileTone',WORK)
        assert paper(p, '#partProof') == DARK
        assert 'Dark ground' in button(p,'usePart').text_content()
        assert p.locator('#partProof .billCrown[data-steps="6"]').count()
        assert p.locator('#partCaption').text_content() == 'Dark ground'
        values = p.locator('.textileValues b').all_text_contents()
        assert values == ['#320e1b','#c1b6ac','#3e424e','#816544']
        photo(p, 'dark-preview-1440')
        p.evaluate("parts.actions.textileTone('unavailable')")
        assert paper(p, '#partProof') == DARK
        press(p, 'contrastPart')
        assert paper(p, '#partProof') == p.evaluate('tokens(S.mix).paper')
        assert p.locator('#partCaption').text_content() == 'Current mix'
        assert state(p) == before
        p.keyboard.press('Escape')
        p.locator('.pfExamples[data-active=variation]').wait_for()
        assert p.evaluate("document.activeElement.dataset.id==='ikat|3'")
        assert state(p) == before
        press(p, 'audition', 'ikat|3')
        press(p, 'textileTone', WORK)
        press(p, 'usePart')
        p.locator('#working').wait_for()
        after = [[*MIX[:3], WORK], LOCKS, *before[2:]]
        assert state(p) == after
        assert paper(p, '#working') == DARK
        assert 'Dark ground' in p.locator('.textileNote').inner_text()
        assert 'Two' in p.locator('#working .entry.selected').first.text_content()
        assert p.locator('#working .billCrown[data-steps="6"]').count()
        p.locator('.textileNote').scroll_into_view_if_needed()
        photo(p, 'editor-1440')
        press(p, 'undo')
        assert state(p) == before
        press(p, 'redo')
        assert state(p) == after
        p.go_back()
        p.locator('.pfExamples[data-active=variation]').wait_for()
        assert p.url.endswith('#style/ikat/example-variation')
        p.go_back()
        p.locator('.detail h1').wait_for()
        assert p.url.endswith('#style/'+WORK)
        p.go_forward()
        p.locator('.pfExamples[data-active=variation]').wait_for()
        p.go_forward()
        p.locator('#working').wait_for()
        p.reload()
        p.locator('#working').wait_for()
        assert state(p) == after
        press(p, 'visitTextile', WORK)
        assert OBJ in p.locator('.detail h1').text_content()
        p.go_back()
        p.locator('#working').wait_for()
        assert state(p) == after
        press(p, 'visitTextile', WORK)
        p.keyboard.press('Escape')
        p.locator('#working').wait_for()
        p.wait_for_url(APP+'#mixer')
        assert state(p) == after
        press(p, 'export', 'mix')
        brief = p.locator('#brief').input_value()
        assert all(t in brief for t in ['Dark ground', SOURCE, *CREDIT, CONTENT['brief']])
        assert download(p, 'md', 'dark').read_text('utf8') == brief
        css = download(p, 'css', 'dark').read_text('utf8')
        assert all(s in css for s in [*values,*CREDIT,SOURCE,'Dark ground'])
        assert CONTENT['brief'] not in css and CONTENT['title'] not in css
        record = json.loads(download(p, 'json', 'dark').read_text('utf8'))
        assert [row['key'] for row in record['ingredients']] == after[0]
        assert record['direction'][2]['program']['mono']
        assert record['ingredients'][3]['url'] == SOURCE
        assert all(t in record['ingredients'][3]['credit'] for t in [*CREDIT,'Dark ground'])
        assert [record['tokens'][k] for k in ('paper','ink','accent','secondary')] == values
        assert record['content']['title'] == CONTENT['title']
        assert 'UNRELATED_SAVED' not in json.dumps(record)
        # file: requests can bypass route interception. Simulate a missing kit for one load.
        p.evaluate("""()=>{
            const head=document.head, append=head.append
            head.append=function(node){
                if(node.tagName==='SCRIPT' && node.src.includes('kit.js')){
                    delete head.append
                    node.src='missing-kit-for-test.js'
                }
                return append.call(head,node)
            }
        }""")
        files = []
        p.on('download',lambda d:files.append(d.suggested_filename))
        press(p, 'prototype')
        p.locator('#status').filter(has_text='export kit').wait_for()
        assert not files and state(p) == after and p.locator('#brief').input_value() == brief
        target = download(p,'prototype','dark')
        assert len(files)==1
        verify_proof(browser, target, 'm', 'Dark ground', DARK, True)
    finally:
        p.context.close()


def from_work(browser):
    p = tab(browser,320)
    try:
        p.add_init_script("""Storage.prototype.setItem=()=>{throw new DOMException('Blocked','SecurityError')}""")
        p.goto(APP+'#style/'+WORK)
        p.locator('.detail h1').wait_for()
        before = state(p)
        assert len(before[0]) == 3
        assert 'Light ground' in p.evaluate("printDirection(['ikat','ikat','ikat','ikat'],'Field guide')")
        press(p, 'borrow', WORK)
        assert paper(p,'#partProof') == DARK
        press(p, 'textileTone', GUIDE)
        assert paper(p,'#partProof') == LIGHT
        photo(p,'light-preview-320')
        press(p, 'backPart')
        assert OBJ in p.locator('.detail h1').text_content() and state(p) == before
        assert p.evaluate("document.activeElement.dataset.act==='borrow'")
        press(p,'audition',WORK+'|3')
        press(p,'textileTone',GUIDE)
        press(p,'usePart')
        p.locator('#working').wait_for()
        assert 'This visit only' in p.locator('#storageNotice').inner_text()
        after = [[*before[0],GUIDE],[*before[1],True],*before[2:]]
        assert state(p) == after and paper(p,'#working') == LIGHT
        photo(p,'light-editor-320')
        press(p,'brief','mix')
        assert all(t in p.locator('#brief').input_value() for t in [*CREDIT, SOURCE,'Light ground'])
        verify_proof(browser, download(p,'prototype','light'), before[2], 'Light ground', LIGHT, False)
        p.keyboard.press('Escape')
        p.go_back()
        p.locator('.detail h1').wait_for()
        assert p.url.endswith('#style/'+WORK) and state(p) == after
        p.reload()
        p.locator('.detail h1').wait_for()
        assert state(p) == before
    finally:
        p.context.close()


def filtered_and_fallbacks(browser):
    p = tab(browser,390)
    try:
        p.goto(APP+'#saved')
        p.goto(APP+'#explore')
        press(p, 'section','works')
        p.locator('#query').fill('velvet ikat')
        press(p,'detail',WORK)
        p.locator('.observation button').press('Enter')
        press(p, 'pfExample', 'variation')
        p.locator('.pfExamples[data-active=variation]').wait_for()
        press(p,'audition','ikat|3')
        p.locator('.textileLab img').evaluate("img=>img.src='missing-work-for-test.webp'")
        p.locator('.textileLab small').filter(has_text='Photo unavailable').wait_for()
        assert paper(p, '#partProof') == LIGHT
        photo(p,'photo-failed-390')
        press(p, 'usePart')
        p.locator('#working').wait_for()
        p.go_back()
        p.locator('.pfExamples[data-active=variation]').wait_for()
        p.go_back()
        p.locator('.detail h1').wait_for()
        assert p.url.endswith('#style/'+WORK)
        assert 'velvet' not in p.evaluate('JSON.stringify(history.state)').lower()
        p.keyboard.press('Escape')
        # Dialog focus returns before the queued history traversal can finish.
        p.wait_for_url(APP+'#explore')
        p.locator('#query').wait_for()
        p.locator('[data-id="cma-164667"][data-act=detail]:focus').wait_for()
        assert p.url.endswith('#explore') and p.locator('#query').input_value() == 'velvet ikat'
        assert 'velvet' not in p.evaluate('JSON.stringify(history.state)').lower()
        assert p.evaluate('!modal.open')
        p.go_back()
        p.wait_for_url(APP+'#saved')
        p.goto(APP+'#style/ikat/example-invalid')
        p.locator('.pfPage').wait_for()
        assert p.url.endswith('#style/ikat')
        p.evaluate("""()=>{
            S.case='Your content'
            S.selected=-7
            S.custom={title:'',subtitle:'',list:'',brief:''}
        }""")
        press(p,'audition','ikat|3')
        assert 'Untitled project' in p.locator('#partProof').text_content()
        assert 'undefined' not in p.locator('#partProof').text_content()
        press(p,'backPart')
        p.evaluate("""()=>{
            S.mix=['news','missing-source','map']
            persist()
        }""")
        p.goto(APP+'#style/'+WORK)
        p.locator('.detail h1').wait_for()
        assert 'Repair your mix' in p.locator('.partTray').inner_text()
        press(p, 'borrow', WORK)
        p.locator('.mixRepair').wait_for()
        assert state(p)[0] == ['news','missing-source','map']
        assert not p.locator('.textileLab').count()
    finally:
        p.context.close()


def directory_work(browser):
    p = tab(browser,390)
    try:
        directory = (ROOT/'directory.html').as_uri()
        p.goto(directory+'#saved')
        p.goto(directory+'#view?set=works&q=velvet+ikat')
        row = '.lOpen[data-id="cma-164667"]'
        p.locator(row).first.press('Enter')
        p.locator('.observation button').press('Enter')
        press(p,'audition','ikat|3')
        press(p,'usePart')
        p.locator('#working').wait_for()
        p.go_back()
        p.locator('.pfPage').wait_for()
        p.go_back()
        p.locator('.detail h1').wait_for()
        p.keyboard.press('Escape')
        p.wait_for_function('()=>!!history.state?.flowAt && !modal.open')
        p.locator(row+':focus').wait_for()
        assert p.input_value('#libSearch') == 'velvet ikat'
        p.go_back()
        p.wait_for_url(directory+'#saved')
    finally:
        p.context.close()


def filtered_directory(browser):
    p = tab(browser,1440)
    try:
        deep = (ROOT/'directory.html').as_uri()+'#view?set=guides&q=Ikat'
        p.goto(deep)
        p.locator('.lOpen[data-id=ikat]').first.press('Enter')
        press(p,'pfExample','variation')
        press(p,'audition','ikat|3')
        press(p,'textileTone',WORK)
        press(p,'usePart')
        p.locator('#working').wait_for()
        p.go_back()
        p.locator('.pfExamples[data-active=variation]').wait_for()
        assert p.url == deep
        p.go_back()
        p.locator('.lOpen[data-id=ikat]:focus').wait_for()
        assert p.url == deep
    finally:
        p.context.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch()
    try:
        from_guide(browser)
        print('PASS • museum, guide variation, dark ground, undo, history, persistence, blocked kit, downloaded JSON and HTML')
        from_work(browser)
        print('PASS • work, light ground, blocked storage, narrow display and portable HTML')
        filtered_and_fallbacks(browser)
        print('PASS • filtered search restoration, missing photo, invalid example, empty project and damaged mix')
        directory_work(browser)
        filtered_directory(browser)
        print('PASS • filtered Directory, selected example and card focus')
        assert not ERRORS, ERRORS
        assert not NETWORK, NETWORK
    finally:
        browser.close()
