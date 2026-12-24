"""Exercise durable and visit-only saves in fresh offline Chromium profiles."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path.cwd().as_uri() + '/'
proof = Path('_local/verification')
proof.mkdir(parents=True, exist_ok=True)
errors = []
fault = """() => {
  const write = Storage.prototype.setItem
  Storage.prototype.setItem = function (key, value) {
    if (key === 'forma.v1' && window.blockWrite) throw new DOMException('Full', 'QuotaExceededError')
    return write.call(this, key, value)
  }
}"""


def visit(browser, path, width, blocked=False):
    p = browser.new_page(offline=True, viewport={'width': width, 'height': 844}, reduced_motion='reduce')
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.set_default_timeout(10000)
    p.add_init_script('(' + fault + ')();window.blockWrite=' + json.dumps(blocked))
    p.goto(root + path)
    return p


def feedback(p, blocked):
    msg = p.inner_text('#status').lower()
    assert ('this visit only' in msg) == blocked, msg
    assert p.locator('#storageNotice').is_visible() == blocked
    if blocked:
        assert 'saved to your collection' not in msg and 'mix and locks saved' not in msg


def bookmark(browser, width, blocked):
    p = visit(browser, 'directory.html', width, blocked)
    p.fill('#libSearch', 'paper')
    launch = p.locator('.lOpen').first
    key = launch.get_attribute('data-id')
    launch.press('Enter')
    button = p.locator('#modal [data-act=save]')
    for added in (True, False, True):
        button.press('Enter')
        feedback(p, blocked)
        assert button.evaluate('el => el === document.activeElement')
        assert button.get_attribute('aria-label').startswith('Unsave ' if added else 'Save ')
        assert p.evaluate('key => S.saved.includes(key)', key) == added
    if blocked:
        p.locator('#status').wait_for(state='hidden')
        assert p.locator('#modal .storageHint').is_visible()
        assert p.evaluate('modal.scrollWidth <= modal.clientWidth + 1')
        p.screenshot(path=proof / f'storage-profile-{width}.png')
    p.keyboard.press('Escape')
    # Closing the profile queues a browser Back. Reload the restored list entry.
    p.wait_for_function("()=>!modal.open && !!history.state?.flowAt")
    assert p.input_value('#libSearch') == 'paper'
    assert p.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
    if blocked:
        assert p.locator('#storageNotice').is_visible()
    p.reload()
    assert p.evaluate('key => S.saved.includes(key)', key) != blocked
    p.close()


def shortlist(browser, blocked):
    p = visit(browser, 'directory.html', 390, blocked)
    p.locator('[data-lib=five]:visible').first.press('Enter')
    picks = p.evaluate('queue.map(g=>g.key)')
    assert len(picks) == 5
    p.locator('[data-lib=saveFive]').press('Enter')
    feedback(p, blocked)
    assert p.evaluate('S.saved') == picks
    if blocked:
        assert 'set saved' not in p.inner_text('.fiveButtons').lower()
        p.screenshot(path=proof / 'storage-shortlist.png')
        with p.expect_download() as event:
            p.locator('#storageNotice [data-act=backup]').press('Enter')
        payload = json.loads(event.value.path().read_text('utf8'))
        assert [item['key'] for item in payload['saved']] == picks
        assert not payload['mixes']
    p.locator('.fiveList .bookmark').first.press('Enter')
    assert p.evaluate("document.activeElement.matches('.fiveList .bookmark')")
    assert len(p.evaluate('S.saved')) == 4
    p.reload()
    assert p.evaluate('S.saved') == ([] if blocked else picks[1:])
    p.close()


def mixer(browser, blocked):
    p = visit(browser, 'index.html#mixer', 1440, blocked)
    ingredients = p.evaluate('S.mix')
    p.locator('[data-act=saveMix]').press('Enter')
    feedback(p, blocked)
    assert p.evaluate('S.mixes') == [ingredients]
    if blocked:
        p.screenshot(path=proof / 'storage-mixer.png')
        with p.expect_download() as event:
            p.locator('#storageNotice [data-act=backup]').press('Enter')
        assert json.loads(event.value.path().read_text('utf8'))['sourceKeys'] == [ingredients]
    p.reload()
    assert p.evaluate('S.mixes') == ([] if blocked else [ingredients])
    p.close()


def search_and_trail(browser):
    p = visit(browser, 'directory.html', 1440, True)
    p.fill('#libSearch', 'paper')
    p.locator('[data-lib=savedViews]:visible').first.press('Enter')
    p.fill('#libSave input', 'Paper samples')
    p.locator('#libSave button').press('Enter')
    feedback(p, True)
    p.reload()
    assert not p.evaluate('S.searches?.length')
    p.goto(root + 'index.html#trail/0')
    p.locator('[data-act=saveTrail]').press('Enter')
    feedback(p, True)
    assert len(p.evaluate('S.saved')) == 5
    p.reload()
    assert not p.evaluate('S.saved.length')
    p.close()


def recover(browser):
    p = visit(browser, 'index.html', 390)
    controls = p.locator('.card .bookmark')
    controls.nth(0).press('Enter')
    saved = p.evaluate("localStorage.getItem('forma.v1')")
    p.evaluate('window.blockWrite=true')
    controls.nth(1).press('Enter')
    feedback(p, True)
    assert p.evaluate("localStorage.getItem('forma.v1')") == saved
    p.evaluate('window.blockWrite=false')
    controls.nth(2).press('Enter')
    feedback(p, False)
    p.reload()
    assert len(p.evaluate('S.saved')) == 3
    # A corrupted record must survive read failure, including the next save.
    p.evaluate("localStorage.setItem('forma.v1','{broken')")
    p.reload()
    controls.nth(0).press('Enter')
    feedback(p, True)
    assert p.evaluate("localStorage.getItem('forma.v1')") == '{broken'
    p.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch()
    try:
        for blocked in [True, False]:
            for width in [320, 390, 1440]:
                bookmark(browser, width, blocked)
            shortlist(browser, blocked)
            mixer(browser, blocked)
        recover(browser)
        search_and_trail(browser)
        assert not errors, errors
        print('Storage checks passed for bookmarks, shortlists, mixes, export, focus and recovery.')
    finally:
        browser.close()
