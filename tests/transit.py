"""One ordered journey through the Mixer, offline proofs and A5 field edition."""
from pathlib import Path
import re
import sys
from xml.etree import ElementTree

from playwright.sync_api import sync_playwright

out = Path('_local/verification')
out.mkdir(parents=True, exist_ok=True)
remote = len(sys.argv) > 1
base = sys.argv[1].rstrip('/') + '/' if remote else Path.cwd().as_uri() + '/'
errors = []


def check_stop(root, n, focus=True):
    active = root.locator('.lineStop[aria-current=step]')
    assert active.count() == 1
    assert active.get_attribute('data-id') == str(n-1)
    if focus:
        assert active.evaluate('b=>b===document.activeElement')
    assert root.locator('.entry.selected').get_attribute('data-id') == str(n-1)
    assert root.locator('.caption small').first.inner_text() == f'Stop {n:02d}'
    assert root.locator('.caption strong').inner_text() in active.get_attribute('aria-label')
    assert root.locator('.steps .lit').get_attribute('data-id') == str(n-1)
    assert root.evaluate('el=>el.scrollWidth<=el.clientWidth+1')


def download(page, name):
    page.locator('[data-act=brief][data-id=mix]').click()
    path = out / f'transit-{name}.html'
    with page.expect_download(timeout=30000) as grab:
        page.locator('dialog [data-act=prototype]').click()
    grab.value.save_as(path)
    page.keyboard.press('Escape')
    return path.resolve().as_uri()


def ticket(page, selector, name, stop):
    path = out / f'transit-{name}.svg'
    with page.expect_download(timeout=30000) as grab:
        page.locator(selector).click()
    grab.value.save_as(path)
    svg = ElementTree.parse(path).getroot()
    assert svg.get('width') == '70mm'
    assert f'STOP {stop:02d} /' in svg.find('{*}title').text
    assert 'SIL Open Font License' in svg.find('{*}style').text
    assert 'font/woff2' in svg.find('{*}style').text
    assert not svg.findall('.//{*}script')
    assert not svg.findall('.//{*}image')
    labels = ' '.join(el.text for el in svg.iter() if el.tag.endswith('}text'))
    assert 'Look for silver tips' not in labels and 'No current sighting' not in labels
    return labels


def check_index(root):
    # The connector must paint over the page. Join both halves even when
    # the rows on either side have different heights.
    assert root.locator('.rows').first.evaluate("""rows=>{
        const items=Array.from(rows.querySelectorAll('.entry'))
        const connector=(row,side)=>{
            const s=getComputedStyle(row,side)
            const number=row.querySelector('.num').getBoundingClientRect()
            const r=row.getBoundingClientRect()
            return s.display!=='none'&&s.content!=='none'&&
              Math.abs(r.left+parseFloat(s.left)+parseFloat(s.width)/2-(number.left+number.width/2))<1.2&&
              Math.abs(r.height/2-parseFloat(s.height))<1.2
        }
        return getComputedStyle(rows).isolation==='isolate'&&items.every((row,i)=>
            (!i||connector(row,'::before'))&&(i===items.length-1||connector(row,'::after')))
    }""")


with sync_playwright() as pw:
    browser = pw.chromium.launch()
    try:
        app = browser.new_page(offline=not remote, viewport={'width': 390, 'height': 844}, has_touch=True)
        demo = browser.new_page(offline=True, viewport={'width': 1200, 'height': 945})
        for page in (app, demo):
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.set_default_timeout(18000 if remote else 6500)
        app.goto(base+'index.html#mixer')
        root = app.locator('#working')
        root.wait_for()
        assert root.locator('.lineStop').count() == 6
        root.locator('.lineStop').nth(1).tap()
        check_stop(root, 2)
        app.keyboard.press('ArrowRight')
        check_stop(root, 3)
        root.locator('.steps button').nth(3).tap()
        check_stop(root, 4, False)
        for medium in ('d', 'w', 'm'):
            app.locator(f'[data-act=medium][data-id={medium}]').first.click()
            root.locator('.lineStop').first.press('End')
            check_stop(root, 6)
            check_index(root)
            app.keyboard.press('Home')
            check_stop(root, 1)
        root.locator('.lineStop').nth(3).tap()
        app.locator('.ticketLink').click()
        app.wait_for_selector('#ticketPrint svg')
        assert app.locator('#ticketStop').input_value() == '3'
        app.select_option('#ticketStop', '1')
        app.select_option('#ticketStock', 'match')
        assert 'Painted fern' in ticket(app, '[data-act=ticketSave]', 'project-ticket', 2)
        app.emulate_media(media='print')
        marker = app.pdf(format='A4', print_background=True)
        (out/'transit-ticket.pdf').write_bytes(marker)
        assert len(re.findall(rb'/Type\s*/Page\b', marker)) == 1
        app.emulate_media(media='screen')
        app.keyboard.press('Escape')
        check_stop(root, 4, False)
        app.locator('[data-act=medium][data-id=p]').first.click()
        check_index(root)
        assert '05' in root.locator('.folio').last.inner_text()
        assert 'Alder stand' in root.locator('.onward').inner_text()
        assert not root.locator('.routeStrip button').count()
        assert root.locator('.paper-ref').count() == 6
        demo.goto(download(app, 'field'))
        stage = demo.locator('#view')
        for medium in ('w', 'd', 'm'):
            demo.select_option('#edition', medium)
            stage.locator('.lineStop').nth(2).click()
            check_stop(stage, 3)
            demo.keyboard.press('ArrowLeft')
            check_stop(stage, 2)
        demo.select_option('#edition', 'p')
        assert '03' in stage.locator('.screen-detail .folio').inner_text()
        assert stage.locator('.paper-ref').count() == 6
        assert 'Painted fern' in ticket(demo, '#saveTicket', 'offline-ticket', 2)
        demo.emulate_media(media='print')
        check_index(stage)
        assert stage.locator('.printonly:visible').count() == 6
        for n, leaf in enumerate(stage.locator('.printonly').all(), 1):
            assert leaf.locator('.lineStop[aria-current=step]').get_attribute('data-id') == str(n-1)
            assert f'p. {n+2 if n<6 else 1:02d}' in leaf.locator('.onward').inner_text()
        pdf = demo.pdf(prefer_css_page_size=True, print_background=True)
        (out/'transit-field.pdf').write_bytes(pdf)
        assert len(re.findall(rb'/Type\s*/Page\b', pdf)) == 7
        demo.emulate_media(media='screen')
        app.locator('[data-act=medium][data-id=m]').first.click()
        app.select_option('#scenario', 'Museum register')
        demo.goto(download(app, 'museum'))
        demo.select_option('#edition', 'p')
        demo.emulate_media(media='print')
        museum = demo.pdf(prefer_css_page_size=True, print_background=True)
        (out/'transit-museum.pdf').write_bytes(museum)
        assert len(re.findall(rb'/Type\s*/Page\b', museum)) == 13
        demo.emulate_media(media='screen')
        app.select_option('#scenario', 'Field survey · 200')
        root.locator('.lineStop').first.press('End')
        check_stop(root, 200)
        app.keyboard.press('PageUp')
        check_stop(root, 194)
        root.locator('.lineForward').tap()
        check_stop(root, 199)
        demo.goto(download(app, 'survey'))
        demo.select_option('#edition', 'd')
        stage.locator('.lineBack').click()
        check_stop(stage, 198)
        demo.keyboard.press('ArrowRight')
        check_stop(stage, 199)
        demo.keyboard.press('Home')
        check_stop(stage, 1)
        demo.keyboard.press('End')
        check_stop(stage, 200)
        labels = ticket(demo, '#saveTicket', 'last-ticket', 200)
        assert 'ROUTE / 199–200' in labels and 'Station 20 / Visit 10' in labels, labels
        assert ' 199 ' in labels and ' 200 ' in labels and 'Nº 200' in labels, labels
        demo.select_option('#edition', 'p')
        demo.emulate_media(media='print')
        assert demo.locator('.printRegister tbody tr').count() == 200
        assert not stage.locator('.paper-ref:visible').count()
        for size in (0, 1, 7, 12, 13, 200):
            app.evaluate("""n=>{
                S.case='Your content'
                S.custom.list=Array.from({length:n},(_,i)=>
                  (i%2?'Long'.repeat(30):'<i>Sample</i>')+' | Case '+i).join('\\n')
                S.selected=Math.max(0,n-1)
                draw()
            }""", size)
            assert not root.locator('.lineStop i').count()
            assert root.locator('.lineStop').count() == (size % 6 or min(size, 6))
            if size:
                check_stop(root, size, False)
                check_index(root)
            else:
                assert not root.locator('.routeStrip').count()
                assert not app.locator('.ticketLink').count()
        app.evaluate("""()=>{
            S.custom.title='<svg> & more'
            S.custom.list='<script> | <img> | Hidden note'
            S.selected=0
            draw()
        }""")
        app.locator('.ticketLink').click()
        app.wait_for_selector('#ticketPrint svg')
        labels = ticket(app, '[data-act=ticketSave]', 'custom-ticket', 1)
        assert '<script>' in labels and '<img>' in labels and 'Hidden note' not in labels
        assert not errors, errors
        print('PASS • named stops, keyboard and touch, four media, ticket SVG and print, 7 + 13 A5 pages, 0–200 records offline')
    finally:
        browser.close()
