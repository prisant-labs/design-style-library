"""Check public navigation, the independent Reports workspace and its offline package."""
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from playwright.sync_api import sync_playwright, expect
import sys

root = Path(__file__).resolve().parents[1]
base = sys.argv[1].rstrip('/') + '/' if len(sys.argv) > 1 else root.as_uri() + '/'
gallery = base + 'interfaces/index.html'
workspace = base + 'interfaces/familiar/index.html'
errors = []


def enterprise(page):
    url = base + 'interfaces/enterprise/index.html'
    page.goto(gallery)
    page.locator('#query').fill('redwood')
    page.locator('#redwood').press('Enter')
    page.wait_for_url(url + '#work/redwood/two/list')
    expect(page.locator('.when').first).to_contain_text('Due')
    page.locator('[data-a=expand-0]').press('Enter')
    expect(page.locator('.unfold')).to_contain_text('Due 18 June')
    expect(page.locator('.record.picked')).to_have_count(2)
    page.go_back()
    expect(page.locator('#redwood')).to_be_focused()
    page.goto(url + '#work/fiori/two/list')
    page.locator('[data-a=panel]').press('Enter')
    expect(page.locator('.sheetTop')).to_contain_text('survey · Draft')
    page.locator('.record .arrow').first.tap()
    page.locator('[data-a=return]').press('Enter')
    expect(page.locator('[data-a=title-0]')).to_be_focused()
    expect(page.locator('.sheetTop')).to_contain_text('survey · Draft')
    page.locator('[data-a=panel]').click()
    page.locator('input[type=search]').fill('unknown')
    page.locator('[data-a=panel]').click()
    page.locator('[data-a=resetFilter]').press('Enter')
    expect(page.locator('input[type=search]')).to_be_focused()
    page.goto(url + '#work/spectrum/two/list')
    page.locator('input[type=search]').fill('Hill')
    expect(page.locator('.hiddenNames')).to_contain_text('1 hidden · River survey')
    page.reload()
    expect(page.locator('.record.picked')).to_have_count(2)
    page.goto(url + '#work/invalid/two/list')
    expect(page.locator('[role=alert]')).to_contain_text('Unknown view')
    page.goto(url + '#compare/fiori/spectrum/two/list')
    expect(page.locator('.pair .frame')).to_have_count(2)
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')


def products(page, width):
    url = base + 'interfaces/products/index.html'
    page.goto(gallery)
    page.fill('#query', 'linear')
    expect(page.locator('li:visible')).to_have_count(1)
    page.locator('#linear').press('Enter')
    page.wait_for_url(url + '#work/linear/two/list')
    page.keyboard.press('Control+k')
    command = page.locator('input[name=command]')
    expect(command).to_be_focused()
    command.fill('open River')
    command.press('Enter')
    expect(page.locator('.matches button:focus')).to_have_text('Open River survey')
    page.keyboard.press('Enter')
    expect(page.locator('.detail h2')).to_contain_text('River survey')
    page.go_back()
    expect(command).to_be_focused()
    page.go_back()
    expect(page.locator('#linear')).to_be_focused()
    page.fill('#query', 'notion')
    page.locator('#notion').tap()
    page.locator('[data-a=history-0]').tap()
    page.locator('[data-a=day-2]').press('Enter')
    expect(page.locator('.point')).to_contain_text('No observation')
    page.locator('[data-a=return]').press('Enter')
    expect(page.locator('[data-a=history-0]')).to_be_focused()
    page.fill('input[type=search]', 'Hill')
    expect(page.locator('.hiddenNames')).to_contain_text('River survey')
    page.locator('a[href="../index.html"]').click()
    page.locator('#products-compare').click()
    page.locator('.pair [data-a=pick-1]').first.press('Space')
    expect(page.locator('.pair .record.picked')).to_have_count(2)
    if width <= 801:
        page.locator('[data-a=flip]').tap()
        expect(page.locator('.pair .frame').last).to_be_visible()
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    page.reload()
    expect(page.locator('.pair .record.picked')).to_have_count(4)
    page.goto(url + '#compare/linear/linear/two/list')
    expect(page.locator('[role=alert]')).to_contain_text('Unknown view')
    if width == 320:
        page.goto(gallery)
        with TemporaryDirectory() as temp:
            with page.expect_download() as event:
                page.locator('a[download][href="estuary-products.zip"]').click()
            path = Path(temp) / 'products.zip'
            event.value.save_as(path)
            with ZipFile(path) as archive:
                assert set(archive.namelist()) == {'index.html', 'LICENSE.txt', 'DM-Sans-OFL.txt', 'README.txt'}
                assert archive.testzip() is None
                archive.extractall(temp)
            page.context.set_offline(True)
            try:
                page.goto((Path(temp) / 'index.html').as_uri())
                expect(page.locator('.record.picked')).to_have_count(2)
                assert not page.locator('a[href="../index.html"]').count()
                page.locator('[data-a=compare]').click()
                expect(page.locator('.pair .frame')).to_have_count(2)
            finally:
                page.context.set_offline(base.startswith('file:'))


def workflows(page, width):
    for collection, first, second in [('ledger', 'stripe', 'vercel'), ('canvas', 'slack', 'figma')]:
        workspace_url = base + 'interfaces/' + collection + '/index.html'
        page.goto(gallery)
        page.fill('#query', first)
        expect(page.locator('li:visible')).to_have_count(1)
        page.locator('#' + first).press('Enter')
        page.wait_for_url(workspace_url + '#work/' + first + '/two/list')
        expect(page.locator('[data-a=pick-2]')).to_be_disabled()
        page.go_back()
        expect(page.locator('#' + first)).to_be_focused()
        page.locator('#' + collection + '-compare').click()
        page.locator('.pair [data-a=pick-1]').first.press('Space')
        expect(page.locator('.pair .record.picked')).to_have_count(2)
        if width <= 801:
            page.locator('[data-a=flip]').tap()
            expect(page.locator('.pair .frame').last).to_be_visible()
        page.reload()
        expect(page.locator('.pair .record.picked')).to_have_count(4)
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        if width == 320:
            page.goto(gallery)
            with TemporaryDirectory() as temp:
                with page.expect_download() as event:
                    page.locator('a[download][href="estuary-' + collection + '.zip"]').click()
                path = Path(temp) / 'collection.zip'
                event.value.save_as(path)
                with ZipFile(path) as archive:
                    assert set(archive.namelist()) == {'index.html', 'LICENSE.txt', 'DM-Sans-OFL.txt', 'README.txt'}
                    assert archive.testzip() is None
                    archive.extractall(temp)
                page.context.set_offline(True)
                try:
                    page.goto((Path(temp) / 'index.html').as_uri())
                    expect(page.locator('.record.picked')).to_have_count(2)
                    assert not page.locator('a[href="../index.html"]').count()
                    page.select_option('#style', second)
                    expect(page.locator('#style')).to_have_value(second)
                finally:
                    page.context.set_offline(base.startswith('file:'))

    page.goto(base + 'interfaces/ledger/index.html#work/stripe/two/list')
    page.locator('[data-a=date-18]').press('Enter')
    expect(page.locator('.hiddenNames')).to_contain_text('Hill survey')
    page.goto(base + 'interfaces/ledger/index.html#work/vercel/two/list')
    page.locator('[data-a=env-Preview]').tap()
    page.locator('[data-a=build-Failed]').tap()
    expect(page.locator('[data-a=all]')).to_be_disabled()
    page.locator('[data-a=build-Ready]').press('Enter')
    expect(page.locator('[data-a=title-0]')).to_be_visible()
    for key, reveal in [('slack', 'thread-2'), ('figma', 'inspect-2')]:
        page.goto(base + 'interfaces/canvas/index.html#work/' + key + '/two/list')
        expect(page.locator('.scope .skip')).to_contain_text('locked', ignore_case=True)
        page.locator('[data-a=' + reveal + ']').press('Enter')
        page.locator('[data-a=history-2]').press('Enter')
        expect(page.locator('.detail h2')).to_contain_text('River survey appendix')
        page.locator('[data-a=return]').press('Enter')
        expect(page.locator('[data-a=history-2]')).to_be_focused()
        expect(page.locator('[data-a=pick-2]')).to_be_disabled()
        expect(page.locator('.record.picked')).to_have_count(2)


def check(browser, width):
    page = browser.new_page(offline=base.startswith('file:'), reduced_motion='reduce',
                            has_touch=True, viewport=dict(width=width, height=844))
    page.set_default_timeout(15000)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda r: errors.append(r.url[:120]) if
            r.url.startswith('http') and not r.url.startswith(base) else None)
    page.on('response', lambda res: errors.append(res.url) if res.status >= 400 else None)
    page.goto(base + 'index.html#explore')
    page.locator('.card .bookmark').first.click()
    saved = page.evaluate('S.saved.slice()')
    assert saved
    page.locator('[data-act=filters]').press('Enter')
    page.select_option('.filterwell [data-filter=Family]', 'Interface systems')
    count = page.locator('.card').count()
    assert count
    page.locator('.card .cover').first.press('Enter')
    dialog = page.locator('dialog[open]')
    dialog.wait_for()
    # Escape hides the dialog before its native close handler restores the route.
    # Let the pending history update finish before following Interfaces.
    dialog.evaluate('''el => {
        window.profileClosed = new Promise(done => el.addEventListener('close', () => done(true), {once:true}))
    }''')
    page.keyboard.press('Escape')
    page.evaluate('window.profileClosed')
    dialog.wait_for(state='hidden')
    page.wait_for_url(base + 'index.html#explore')
    launch = page.locator('header .toInterfaces')
    launch.press('Enter')
    page.wait_for_url(gallery)
    expect(page.locator('header [aria-current=page]')).to_have_text('Interfaces')
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.go_back()
    expect(launch).to_be_focused()
    assert page.evaluate('filters.Family') == 'Interface systems'
    assert page.locator('.card').count() == count
    assert page.evaluate('S.saved') == saved
    page.go_forward()
    page.wait_for_url(gallery)
    page.reload()
    assert page.evaluate('Promise.all([...document.images].map(i=>i.decode())).then(()=>true)')
    cards = page.locator('li:visible')
    expect(cards).to_have_count(17)
    page.fill('#query', '<unknown>')
    expect(cards).to_have_count(0)
    page.locator('.lookup button').press('Enter')
    expect(cards).to_have_count(17)
    page.fill('#query', 'fluent')
    expect(cards).to_have_count(1)
    page.locator('#fluent-2').tap()
    page.wait_for_url(workspace + '#work/fluent-2/two/list')
    expect(page.locator('.record.picked')).to_have_count(2)
    page.go_back()
    expect(page.locator('#fluent-2')).to_be_focused()
    page.locator('#compare').press('Enter')
    expect(page.locator('.pair .frame')).to_have_count(2)
    page.locator('a[href="../index.html"]').first.press('Enter')
    page.wait_for_url(gallery)
    page.locator('header nav a[href="../index.html"]').press('Enter')
    page.wait_for_url(base + 'index.html')
    assert page.evaluate('S.saved') == saved
    url = base + 'directory.html#view?set=guides&Family=Interface+systems'
    page.goto(url)
    page.locator('.lOpen').first.wait_for()
    url = page.url
    launch.tap()
    page.wait_for_url(gallery)
    page.go_back()
    expect(launch).to_be_focused()
    assert page.url == url and 'Family=Interface+systems' in url
    page.reload()
    assert page.url == url
    page.goto(workspace + '#work/unknown/two/list')
    expect(page.locator('[role=alert]')).to_contain_text('Unknown view')
    page.goto(base + 'style-guide/index.html')
    link = page.locator('a[href="../interfaces/familiar/index.html"]')
    link.press('Enter')
    page.wait_for_url(workspace)
    page.go_back()
    expect(link).to_be_focused()
    page.keyboard.press('Tab')
    expect(page.locator('a[href="components.html"]:focus')).to_have_count(1)
    enterprise(page)
    products(page, width)
    workflows(page, width)
    if width == 320:
        page.goto(gallery)
        with TemporaryDirectory() as temp:
            with page.expect_download() as event:
                page.locator('a[download][href="estuary-eight.zip"]').click()
            path = Path(temp) / 'eight.zip'
            event.value.save_as(path)
            with ZipFile(path) as archive:
                assert set(archive.namelist()) == {'index.html', 'LICENSE.txt', 'DM-Sans-OFL.txt', 'README.txt'}
                assert archive.testzip() is None
                archive.extractall(temp)
            page.context.set_offline(True)
            page.goto((Path(temp) / 'index.html').as_uri() + '#work/liquid-glass/two/list')
            expect(page.locator('.record.picked')).to_have_count(2)
            assert not page.locator('a[href="../index.html"]').count()
    page.close()
    assert not errors, errors
    print(width, 'Interfaces, filtered return, Saved and component guide passed')


with sync_playwright() as pw:
    browser = pw.chromium.launch()
    try:
        for width in (320, 390, 801, 1440):
            check(browser, width)
    finally:
        browser.close()
