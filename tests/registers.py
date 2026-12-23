"""Long and empty project checks in the app and standalone HTML."""
from pathlib import Path
import re
import sys
from playwright.sync_api import sync_playwright

out = Path('_local/verification')
out.mkdir(parents=True, exist_ok=True)
remote = len(sys.argv) > 1
base = sys.argv[1].rstrip('/') + '/' if remote else Path.cwd().as_uri() + '/'
errors = []
title = 'Blue-green glass vessel with a border of engraved leaves and flowering stems'
listing = '\n'.join(f'{title} | Case {i} | Record marker {i:03d}' for i in range(1, 201))

def check_entry(page, root, n):
    assert root.locator('.caption b').inner_text() == f'Case {n}'
    assert root.locator('.entry.selected').inner_text().find(f'Case {n}') != -1
    assert root.locator('.caption b').evaluate('el=>el.getBoundingClientRect().top>=0 && el.getBoundingClientRect().bottom<=innerHeight')
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')

def check_index(root):
    assert root.locator('.rows').evaluate("""rows=>{
        const area=rows.getBoundingClientRect()
        const item=rows.querySelector('.entry.selected').getBoundingClientRect()
        return rows.scrollWidth<=rows.clientWidth+1 &&
               item.top>=area.top-1 && item.bottom<=area.bottom+1 &&
               item.left>=area.left-1 && item.right<=area.right+1
    }""")

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    try:
        p = browser.new_page(viewport={'width': 390, 'height': 844}, offline=not remote)
        p.set_default_timeout(18000 if remote else 6500)
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.goto(base + 'index.html#mixer')
        p.wait_for_selector('#working')
        p.select_option('#scenario','Field survey · 200')
        p.locator('#working .registerLast').click()
        check_index(p.locator('#working'))
        p.locator('#working .entry.selected').press('PageUp')
        assert 'Station 19 / Visit 10' in p.locator('#working .caption b').inner_text()
        check_index(p.locator('#working'))
        p.evaluate("S.mix=getMix('cabinet');S.medium='m';draw()")
        assert p.locator('#working .entry').count() == 200
        p.locator('#working .registerLast').click()
        assert 'Visit 10' in p.locator('#working .caption b').inner_text()
        p.screenshot(path=out/'survey-phone.png')
        p.locator('[data-act=edit]').first.click()
        p.locator('#edit [name=subtitle]').fill('Study inventory')
        p.locator('#edit [name=title]').fill('The vessel collection')
        p.locator('#edit [name=list]').fill(listing)
        p.locator('#edit [type=submit]').click()
        root = p.locator('#working')
        assert root.locator('.entry').count() == 200
        root.locator('.entry').last.click()
        check_entry(p, root, 200)
        root.locator('.entry.selected').press('ArrowUp')
        check_entry(p, root, 198)
        root.locator('.entry.selected').press('ArrowDown')
        check_entry(p, root, 200)
        root.locator('.entry.selected').press('ArrowLeft')
        check_entry(p, root, 199)
        root.locator('.registerFirst').click()
        check_entry(p, root, 1)
        root.locator('.registerLast').click()
        check_entry(p, root, 200)
        p.screenshot(path=out/'register-phone.png')
        p.set_viewport_size({'width': 1440, 'height': 960})
        p.locator('[data-act=medium][data-id=d]').click()
        root.locator('.registerFirst').click()
        root.locator('.entry.selected').press('End')
        check_entry(p, root, 200)
        p.screenshot(path=out/'register-desk.png')
        p.locator('[data-act=brief][data-id=mix]').click()
        with p.expect_download(timeout=30000) as grab:
            p.locator('dialog [data-act=prototype]').click()
        standalone = out / 'register-export.html'
        grab.value.save_as(standalone)
        demo = browser.new_page(offline=True, viewport={'width': 390, 'height': 844})
        demo.on('pageerror', lambda e: errors.append(str(e)))
        demo.goto(standalone.resolve().as_uri())
        for medium in ('m','d','w'):
            demo.select_option('#edition', medium)
            stage = demo.locator('#view')
            stage.locator('.registerFirst').click()
            check_entry(demo, stage, 1)
            stage.locator('.entry.selected').press('End')
            check_entry(demo, stage, 200)
        demo.select_option('#edition','p')
        demo.emulate_media(media='print')
        rows = demo.locator('.printRegister tbody tr')
        assert rows.count() == 200
        assert [f'Record marker {i:03d}' in text for i,text in enumerate(rows.all_text_contents(),1)] == [True]*200
        assert not demo.locator('.paper-ref:visible').count()
        pdf = demo.pdf(prefer_css_page_size=True, print_background=True)
        (out/'register.pdf').write_bytes(pdf)
        pages = len(re.findall(rb'/Type\s*/Page\b', pdf))
        assert 2 < pages < 120, pages
        demo.close()
        p.keyboard.press('Escape')
        p.locator('[data-act=edit]').first.click()
        p.locator('#edit [name=list]').fill('')
        p.locator('#edit [type=submit]').click()
        assert 'No entries' in root.inner_text()
        assert '0 / 0' in root.locator('.pHead b').inner_text().replace('\xa0',' ')
        assert not errors, errors
        print('PASS • 200 duplicate titles, keyboard and phone navigation, standalone export and', pages, 'PDF pages')
    except Exception:
        p.screenshot(path=out/'register-error.png')
        raise
    finally:
        browser.close()
