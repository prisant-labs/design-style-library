"""Choose and replace finalists in Saved without changing bookmarks or project content."""
import json
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

base=sys.argv[1].rstrip('/')+'/' if len(sys.argv)>1 else Path.cwd().as_uri()+'/'
directory=base+'directory.html'
out=Path('_local/verification')
out.mkdir(parents=True,exist_ok=True)
errors=[]


def visit(browser,width,blocked=False):
    p=browser.new_page(offline=base.startswith('file:'),viewport={'width':width,'height':860},
                       reduced_motion='reduce',has_touch=True)
    p.set_default_timeout(20000 if base.startswith('https:') else 9000)
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:errors.append((r.url,r.status)) if r.status>=400 else None)
    if blocked:
        p.add_init_script("Storage.prototype.setItem=()=>{throw new Error('Storage blocked')}")
    return p


def project(p):
    return p.evaluate('[S.custom,S.case,S.medium,S.selected,S.mix,S.locks,S.mixes,S.mixLocks]')


def choice(p,key):
    return p.locator(f'.savedPick[data-id="{key}"]')


def saved(p,picks,chosen):
    p.wait_for_selector('.savedChooser')
    assert p.url.endswith('#saved')
    assert p.evaluate('S.saved')==picks
    assert p.evaluate('S.compare')==chosen
    assert p.locator('.savedVisuals .cover').evaluate_all('els=>els.map(el=>el.dataset.id)')==picks
    assert p.locator('.savedSlots button').evaluate_all('els=>els.map(el=>el.dataset.id)')==chosen
    assert p.locator('.savedChooser [role=status]').inner_text()==f'{len(chosen)} of 3 selected'
    assert p.locator('.savedChooser [href="#compare"]').count()==bool(chosen)
    for k in chosen:
        assert choice(p,k).get_attribute('aria-pressed')=='true'
    assert p.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
    assert not errors,errors[:3]


def comparison(p,chosen,title):
    p.wait_for_selector('.comparison')
    assert p.url.endswith('#compare')
    assert p.locator('[data-proof]').evaluate_all('els=>els.map(el=>el.dataset.proof)')==chosen
    assert p.locator('.comparison .proofTitle').all_text_contents()==[title]*len(chosen)
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    assert p.evaluate("!JSON.stringify([location.href,history.state]).includes('Orchard')")


def save_five(p):
    p.goto(directory+'#view?set=guides&five=1')
    p.wait_for_selector('.fiveList')
    picks=p.evaluate('queue.map(g=>g.key)')
    assert len(set(picks))==5
    save=p.locator('[data-lib=saveFive]')
    assert 'Save five styles' in save.inner_text()
    save.press('Enter')
    p.locator('.fiveButtons a[href="#saved"]').press('Enter')
    saved(p,picks,[])
    return picks


def exercise(browser):
    p=visit(browser,1440)
    p.goto(directory+'#saved')
    p.wait_for_selector('.empty')
    assert not p.locator('.savedChooser,[data-act=backup]').count()
    p.goto(directory+'#compare')
    assert 'sample' in p.locator('.intro').inner_text().lower()
    assert not p.evaluate('S.compare.length')
    p.locator('[data-act=edit]').click()
    title='Orchard Lines'
    p.fill('#edit [name=title]',title)
    p.fill('#edit [name=subtitle]','Notes from two walks')
    p.fill('#edit [name=list]','May | Early flowers | A north path\nJune | Fruit | A south path')
    p.fill('#edit [name=brief]','Private project notes')
    p.locator('#edit button').click()
    before=project(p)
    picks=save_five(p)
    assert project(p)==before
    chosen=[picks[3],picks[0],picks[2]]
    for i,key in enumerate(chosen):
        choice(p,key).press('Enter')
        saved(p,picks,chosen[:i+1])
        assert p.locator('.savedPick:focus').get_attribute('data-id')==key

    key=picks[4]
    choice(p,key).press('Space')
    p.wait_for_selector('dialog.savedSwap[open]')
    p.keyboard.press('Escape')
    saved(p,picks,chosen)
    assert p.locator('.savedPick:focus').get_attribute('data-id')==key
    choice(p,key).press('Enter')
    p.locator('[data-act=replaceCompared]').nth(1).press('Enter')
    chosen[1]=key
    saved(p,picks,chosen)
    assert p.locator('.savedPick:focus').get_attribute('data-id')==key
    assert project(p)==before
    p.locator('.savedSlots button').first.press('Enter')
    first=chosen.pop(0)
    saved(p,picks,chosen)
    assert p.locator('.savedSlots button:focus').count()==1
    choice(p,first).press('Enter')
    chosen.append(first)
    saved(p,picks,chosen)

    for width in [1440,1024,768,390,320]:
        p.set_viewport_size({'width':width,'height':850})
        p.evaluate('scrollTo(0,0)')
        saved(p,picks,chosen)
        if width in [1440,320]:
            p.locator('#status:empty').wait_for(state='attached')
            p.screenshot(path=out/f'saved-compare-{width}.png')
    choice(p,picks[1]).tap()
    p.wait_for_selector('.savedSwap[open]')
    assert p.evaluate('modal.scrollWidth<=modal.clientWidth+1')
    p.locator('.savedSwap [data-act=close]').tap()
    p.locator('.savedChooser a').tap()
    comparison(p,chosen,title)
    assert project(p)==before
    p.go_back()
    saved(p,picks,chosen)
    p.go_forward()
    comparison(p,chosen,title)
    p.reload()
    comparison(p,chosen,title)
    p.locator('.compareSaved a').press('Enter')
    p.reload()
    saved(p,picks,chosen)
    assert project(p)==before
    assert p.locator('[data-act=backup]').get_attribute('aria-describedby')=='collectionInfo'
    with p.expect_download() as download:
        p.locator('[data-act=backup]').press('Enter')
    data=json.loads(download.value.path().read_text('utf8'))
    assert set(data)=={'saved','mixes','sourceKeys','locks'}
    assert [record['key'] for record in data['saved']]==picks
    assert title not in json.dumps(data) and 'Private project notes' not in json.dumps(data)

    # Museum works and index entries remain in the collection. Stale comparison slots are ignored.
    p.evaluate("""()=>{
        S.saved=[works[0].key,'aat-300053233','art-deco','unknown-key']
        S.compare=['missing',works[0].key,'art-deco','art-deco',null]
        persist()
    }""")
    p.reload()
    p.wait_for_selector('article.term')
    assert p.evaluate("S.saved.join() === [works[0].key,'aat-300053233','art-deco','unknown-key'].join()")
    assert p.evaluate('S.compare')==['art-deco']
    assert p.locator('.savedPick').count()==1
    assert p.locator('.savedVisuals .cover').count()==2
    assert project(p)==before
    p.close()


def overlap(browser):
    p=visit(browser,390)
    p.goto(directory+'#view?set=guides&five=1')
    p.wait_for_selector('.fiveList')
    picks=p.evaluate('queue.map(g=>g.key)')
    existing=[picks[-1],picks[0]]
    p.evaluate('keys=>{S.saved=keys;persist()}',existing)
    p.reload()
    p.wait_for_selector('.fiveList')
    assert p.evaluate('queue.map(g=>g.key)')==picks
    p.locator('[data-lib=saveFive]').tap()
    expected=[key for key in picks if key not in existing]+existing
    p.locator('.fiveButtons a[href="#saved"]').tap()
    saved(p,expected,[])
    choice(p,picks[0]).tap()
    saved(p,expected,[picks[0]])
    choice(p,picks[0]).tap()
    saved(p,expected,[])
    p.go_back()
    p.wait_for_selector('.fiveList')
    assert p.evaluate('queue.map(g=>g.key)')==picks
    p.go_forward()
    saved(p,expected,[])
    p.close()


def temporary(browser):
    p=visit(browser,390,True)
    picks=save_five(p)
    for key in picks[:3]:
        choice(p,key).tap()
    saved(p,picks,picks[:3])
    assert 'This visit only' in p.inner_text('#storageNotice')
    p.locator('.savedChooser a').tap()
    p.wait_for_selector('.comparison')
    assert p.evaluate('S.compare')==picks[:3]
    p.go_back()
    saved(p,picks,picks[:3])
    p.reload()
    p.wait_for_selector('.empty')
    assert not p.evaluate('S.saved.length+S.compare.length')
    p.close()


with sync_playwright() as pw:
    browser=pw.chromium.launch()
    try:
        exercise(browser)
        overlap(browser)
        temporary(browser)
        assert not errors,errors[:3]
        print('Saved order, replacement, personal content, Back, reload, export, keyboard and temporary comparison passed.')
    finally:
        browser.close()
