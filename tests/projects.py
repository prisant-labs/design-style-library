"""From a blank tool search to a variation, an editor and a usable download."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys

remote = len(sys.argv) > 1
base = sys.argv[1].rstrip('/')+'/' if remote else Path.cwd().as_uri()+'/'
errors = []
cases = [
    ('graphic', 'compose', '#cpTitle', 'graphic design|change type|poster|design a poster series'),
    ('interiors', 'room', '#rmStage', 'interiors|choose a wall colour|color my walls|paint a room'),
    ('objects', 'vessel', '#vsScene[style*="--shelf"]', 'industrial design|physical product|physical objects|change bottle shape'),
    ('painting', 'values', '#vaArt svg', 'fine art|art design|painting|drawing|three tones')
]


def ids():
    return p.locator('.tkGo').evaluate_all('nodes=>nodes.map(n=>n.dataset.tool)')


def download(selector):
    with p.expect_download() as result:
        p.locator(selector).click()
    data = result.value.path().read_bytes()
    if p.locator('dialog[open]').count():
        p.keyboard.press('Escape')
    return data


def exercise(studio):
    if studio == 'compose':
        p.fill('#cpTitle', 'River Light')
        p.locator('.cpCard input').first.press('Home')
        p.locator('.cpArt').first.click()
        svg = download('[data-act=cpSVG]')
        assert b'River Light' in svg and b'Hidden Flora' not in svg
        assert 'River' not in p.url
    if studio == 'room':
        before = p.locator('.rmRole code').all_text_contents()
        assert before == ['#E4B0AD', '#366D51', '#8C1E36']
        p.locator('#rmSource').click(position={'x': 36, 'y': 40})
        after = p.locator('.rmRole code').all_text_contents()
        assert before[0] != after[0] and before[1:] == after[1:]
        assert download('#rmDownload').startswith(b'\x89PNG')
    if studio == 'vessel':
        p.locator('#vsWidth2').press('Shift+ArrowRight')
        assert int(p.input_value('#vsWidth2')) > 0 and p.url.endswith('/scale')
        p.locator('[data-act=vsSave]').click()
        svg = download('[data-act=vsDownload][data-id=svg]')
        assert b'20 mm' in svg and b'clevelandart.org/art/' in svg
    if studio == 'values':
        p.locator('[data-va=mode][data-val=paint]').click()
        paper = p.locator('#vaPaper')
        for n in '123':
            paper.press(n)
            paper.press('Space')
            paper.press('Shift+ArrowRight')
        p.locator('[data-va=mode][data-val=overlay]').click()
        p.locator('[data-va=against]').click()
        assert p.locator('.vaWindow > svg polyline').count() == 3
        p.locator('[data-va=mode][data-val=paint]').click()
        p.locator('[data-va=export]').click()
        svg = download('[data-va=save][data-val=svg]')
        assert svg.count(b'<polyline') == 3 and b'CC0' in svg


with sync_playwright() as pw:
    browser = pw.chromium.launch()
    try:
        p = browser.new_page(offline=not remote, reduced_motion='reduce')
        p.set_default_timeout(25000 if remote else 8500)
        p.add_init_script("Object.defineProperty(navigator,'clipboard',{value:{writeText:t=>window.copied=t}})")
        p.on('pageerror', lambda err: errors.append(str(err)))
        p.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
        p.goto(base+'index.html#tools')
        p.wait_for_selector('.tkInvite')
        total = len(ids())
        assert p.locator('.tkInvite').count() == len(cases)
        for width in (320, 390, 520, 780, 1040, 1410):
            p.set_viewport_size({'width':width, 'height':860})
            assert p.evaluate("""() => {
              const top=document.querySelector('.tkBar').getBoundingClientRect().top
              return document.documentElement.scrollWidth<=innerWidth &&
                [...document.querySelectorAll('.tkInvite')].every(a=>{
                  const link=a.getBoundingClientRect(), label=a.querySelector('span').getBoundingClientRect()
                  return link.bottom<=top && label.bottom<=link.bottom+1 && label.right<=link.right+1
                })
            }"""), width
        for project, tool, target, phrases in cases:
            for phrase in phrases.split('|'):
                p.fill('#toolSearch', phrase)
                assert ids()[0] == tool, (phrase, ids())
            p.locator('.tkTry').first.click()
            assert p.url.endswith('#tools/project/'+project)
            p.go_back()
            assert p.input_value('#toolSearch') == phrase and ids()[0] == tool
            p.locator('#toolReset').click()
            path = '#tools/project/'+project
            p.locator(f'.tkInvite[href="{path}"]').press('Enter')
            assert len(ids()) == len(set(ids())) == 8 and ids()[0] == tool
            assert p.url.endswith(path)
            p.locator('.tkRead').click()
            p.wait_for_selector('dialog[open] h1')
            p.keyboard.press('Escape')
            p.wait_for_selector('dialog[open]', state='hidden')
            assert p.url.endswith(path)
            pictures, notes, links = set(), set(), set()
            for n in (0, 2, 1):
                variation = p.locator(f'[data-setting="{n}"]')
                variation.press('Space')
                assert variation.get_attribute('aria-pressed') == 'true'
                img = p.locator('.tkScene img:visible')
                img.evaluate('i=>i.decode()')
                pictures.add(img.get_attribute('src'))
                notes.add(p.inner_text('#toolNote'))
                p.locator('.tkShare').click()
                link = p.evaluate('window.copied')
                assert link.startswith('https://') and link.endswith(p.evaluate('location.hash'))
                links.add(link)
                preset = variation.get_attribute('data-preset')
                assert p.locator('.tkEdit').get_attribute('href') == '#'+preset
                p.locator('.tkEdit').press('Enter')
                p.wait_for_selector(target)
                assert p.url.endswith('#'+preset), p.url
                if n == 1:
                    exercise(tool)
                p.go_back()
                p.wait_for_selector('.tkEdit')
                assert p.evaluate("document.activeElement.matches('.tkEdit')")
                assert variation.get_attribute('aria-pressed') == 'true'
                assert link.endswith(p.evaluate('location.hash'))
            assert len(links) == len(pictures) == len(notes) == 3
            p.go_back()
            p.wait_for_selector('.tkInvite')
            assert p.evaluate('document.activeElement.hash') == path
            assert len(ids()) == total

        p.set_viewport_size({'width':360,'height':760})
        for project, variant in [('interiors','petal'), ('painting','bridge'), ('graphic','offset'), ('objects','wide')]:
            p.goto(base+'wall.html#tools/project/'+project+'/'+variant)
            p.wait_for_selector('.tkEdit')
            assert p.url.endswith('/'+variant)
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
            expected = 'off center' if variant == 'offset' else variant
            assert expected == p.inner_text('.tkChoices [aria-pressed=true]').lower()
        p.select_option('#toolOutput','OBJ')
        assert ids() == ['vessel']
        p.locator('[data-goal="Discover"]').click()
        assert not ids()
        p.locator('[data-tool-reset]:visible').last.click()
        assert len(ids()) == 8
        p.fill('#toolSearch','choose a wall color')
        assert not ids()
        p.locator('[data-tool-wide]').click()
        assert p.url.endswith('#tools') and ids() == ['room']
        p.go_back()
        assert p.input_value('#toolSearch') == 'choose a wall color'
        p.fill('#toolSearch','private404 colour constructor')
        assert not ids() and 'private404' not in p.evaluate('JSON.stringify([location.href,history.state,localStorage,sessionStorage])')
        p.reload()
        assert p.input_value('#toolSearch') == '' and p.url.endswith('/wide')
        p.goto(base+'directory.html#view?set=guides&Family=Signal+systems')
        p.locator('#bar .tkLaunch').click()
        p.locator('.tkInvite[href$="/interiors"]').click()
        assert 'Family=Signal+systems' in p.locator('[data-tool=clues]').get_attribute('href')
        p.locator('[data-tool-return]').click()
        p.locator('[data-tool-return]').click()
        p.wait_for_selector('#libSearch')
        assert 'Family=Signal+systems' in p.url
        p.goto(base+'index.html#tools/project/objects/invalid')
        assert p.url.endswith('#tools') and len(ids()) == total
        assert not errors, errors[:3]
        print('Four projects, twelve variations, editor handoffs, exports, privacy and return paths passed.')
    finally:
        browser.close()
