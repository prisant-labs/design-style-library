"""Follow the tour offline by keyboard and check that README links and filenames agree."""
from pathlib import Path
from urllib.parse import unquote
from xml.etree import ElementTree as ET
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
docs = (root/'README.md').read_text('utf8')
out = root/'_local'/'verification'/'walkthroughs'
out.mkdir(parents=True, exist_ok=True)
errors = []


def save(button, filename):
    with page.expect_download() as event:
        page.locator(button).press('Enter')
    assert event.value.suggested_filename == filename
    path = out / filename
    event.value.save_as(path)
    if page.locator('dialog[open]').count():
        page.keyboard.press('Escape')
    return path.read_bytes()


def follow(project, filename):
    if project == 'interiors':
        page.get_by_role('button', name='Paper', exact=True).press('Enter')
        assert page.url.endswith('/interiors/paper')
    page.locator('.tkEdit').press('Enter')
    if project == 'graphic':
        page.locator('#cpTitle').fill('River Light')
        caption = page.input_value('#cpLine')
        page.locator('[data-act=cpShare]').press('Enter')
        assert page.evaluate('window.shared').endswith('#compose/swiss-style/2-30-61/color')
        assert all('River' not in s and 'pocket' not in s for s in [page.url, page.evaluate('window.shared')])
        page.locator('.cpCard[data-key="swiss-style"] .text[data-act=cpLook]').press('Enter')
        preview = page.locator('.cpLarge img').get_attribute('src')
        data = save('[data-act=cpSVG]', filename).decode()
        assert unquote(preview.split(',', 1)[1]) == data
        assert all(s in data for s in ['River Light', caption, 'Col. 3', 'Letterform Archive', '<metadata>'])
    elif project == 'interiors':
        page.wait_for_selector('#rmDownload:enabled')
        assert page.locator('.rmRole code').all_text_contents() == ['#FBEED2', '#366D51', '#8C1E36']
        page.locator('[data-act=rmLink]').press('Enter')
        # Painting sample points in the same order and range (0 to 999) as the room tool.
        wall, chair, vase = (259, 145), (794, 653), (551, 496)
        coordinates = '-'.join(str(value) for point in (wall, chair, vase) for value in point)
        assert page.evaluate('window.shared').endswith('#room/cma-680376/' + coordinates)
        # Capture the attribution line painted on the board before PNG encoding.
        credit = page.locator('.rmCredit p').inner_text()
        assert 'China' in credit
        page.evaluate("""() => {
            window.boardText = []
            const stageHeight = document.querySelector('#rmStage').height
            const ctx = CanvasRenderingContext2D.prototype, paint = ctx.fillText
            ctx.fillText = function (line, ...args) {
                if (this.canvas.height > stageHeight) boardText.push(String(line))
                return paint.call(this, line, ...args)
            }
        }""")
        assert save('#rmDownload', filename).startswith(b'\x89PNG')
        lines = page.evaluate('window.boardText')
        assert any(credit in line and '1800s' in line for line in lines)
        assert any('Cleveland Museum of Art' in line and '1921.915.f' in line and 'CC0' in line for line in lines)
    elif project == 'objects':
        page.locator('#vsWidth2').press('End')
        page.wait_for_selector('#vsScene[style*="--shelf"]')
        page.locator('#vsDimensions').filter(has_text='256.6').wait_for()
        assert page.input_value('#vsHeight') == '240' and page.input_value('#vsWidth2') == '55'
        page.locator('[data-act=vsLink]').press('Enter')
        assert page.evaluate('window.shared').endswith('#vessel/bottle-form/iron.0.240.11/0,0,55,0,0/scale')
        page.locator('[data-act=vsSave]').press('Enter')
        data = save('[data-act=vsDownload][data-id=svg]', filename).decode()
        assert 'H 240 mm' in data and '20 mm' in data and 'clevelandart.org/art/' in data
        doc = ET.fromstring(data)
        assert abs(float(doc.get('width')[:-2])-42-256.6) < 0.05
        assert doc.find(".//{*}path[@id='wall']") is not None
    else:
        assert project == 'painting'
        page.locator('[data-va=pass][data-val="3"]').press('Enter')
        page.locator('[data-va=export]').press('Enter')
        paths = page.locator('.vaProof path').evaluate_all("ps=>ps.map(p=>p.getAttribute('d'))")
        data = save('[data-va=save][data-val=svg]', filename).decode()
        doc = ET.fromstring(data)
        assert [g.get('id') for g in doc.findall('{*}g')] == ['pass-1', 'pass-2', 'pass-3']
        assert paths and paths == [p.get('d') for p in doc.findall('.//{*}path')]
        assert 'Trouillebert' in data and 'Cleveland Museum of Art' in data and 'CC0' in data


with sync_playwright() as pw:
    browser = pw.chromium.launch()
    try:
        page = browser.new_page(offline=True, reduced_motion='reduce', viewport={'width': 320, 'height': 800})
        page.set_default_timeout(8500)
        page.add_init_script("Object.defineProperty(navigator,'clipboard',{value:{writeText:t=>window.shared=t}})")
        page.on('pageerror', lambda err: errors.append(str(err)))
        page.goto((root/'tour.html').as_uri())
        page.locator('.hero a[href="#projects"]').press('Enter')
        page.wait_for_selector('#projects:target:focus')
        page.locator('#projects img').evaluate_all('imgs=>Promise.all(imgs.map(i=>i.decode()))')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        cards = page.locator('#projects article')
        assert cards.count() == 4
        for index, key in enumerate(['graphic', 'interiors', 'objects', 'painting']):
            card = cards.nth(index)
            link = card.locator('a')
            hash_ = link.evaluate('a=>a.hash')
            filename = card.locator('code').inner_text()
            assert hash_.startswith('#tools/project/'+key+'/')
            assert any('https://projects.prisantlabs.com/design-style-library/'+hash_+')' in line and filename in line
                       for line in docs.splitlines())
            assert page.evaluate("document.activeElement.id === 'projects'")
            for _ in range(index+1):
                page.keyboard.press('Tab')
            assert link.evaluate('a=>a===document.activeElement')
            page.keyboard.press('Enter')
            page.wait_for_selector('.tkEdit')
            assert page.url.endswith(hash_)
            follow(key, filename)
            page.locator('.wayBack[href="tour.html#projects"]').press('Enter')
            page.wait_for_selector('#projects:target:focus')
            assert page.evaluate('document.activeElement.id') == 'projects'
        assert not errors, errors
        print('Four walkthroughs passed. Matching README links, keyboard starts, downloads, credits and return paths.')
    finally:
        browser.close()
