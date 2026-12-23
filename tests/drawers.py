"""A six-place register on screen, on paper and in an offline prototype."""
from pathlib import Path

import sys,json,re
from playwright.sync_api import sync_playwright

remote=len(sys.argv)>1
base=sys.argv[1].rstrip('/')+'/' if remote else Path.cwd().as_uri()+'/'
out=Path('_local/verification')
out.mkdir(parents=True,exist_ok=True)
errors=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    try:
        def tab():
            p=browser.new_page(offline=not remote,viewport={'width':1440,'height':990},reduced_motion='reduce')
            p.set_default_timeout(18000 if remote else 5000)
            p.on('pageerror',lambda err:errors.append(str(err)))
            p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
            return p
        p=tab()
        def go(path):
            p.goto(base+'index.html#'+path)
        def tap(name):
            p.locator('[data-cabinet="'+name+'"]:visible').first.click()
        def act(name):
            p.locator('[data-act="'+name+'"]:visible').first.click()
        def view(name,selector):
            p.mouse.move(0,0)
            p.evaluate('document.fonts.ready')
            p.locator(selector).evaluate('el=>el.scrollIntoView({block:"center"})')
            p.screenshot(path=out/('drawer-'+name+'.png'))
        def getfile(selector):
            with p.expect_download() as d:
                p.locator(selector).click()
            return d.value.path().read_text('utf8')
        go('style/cma-95381')
        p.locator('dialog .drawerLink').first.click()
        p.wait_for_selector('#nightDesk .entry.selected')
        assert p.url.endswith('cabinet/velvet/43/cma-95381')
        go('lesson/cabinet/velvet/43')
        p.wait_for_selector('#nightDesk .drawerRack')
        desk=p.locator('#nightDesk')
        assert desk.locator('.entry').count()==6
        assert desk.locator('.visual img').count()
        assert desk.locator('.caption a').get_attribute('href').startswith('https://')
        original=p.evaluate('JSON.stringify(S)')
        assert desk.locator('.drawerChoice option').count()==101
        assert desk.locator('.railChips i').count()==601
        p.locator('#railScan').press('End')
        assert desk.locator('.entry.selected').get_attribute('data-id')=='600'
        assert p.locator('#railScan').evaluate('e=>document.activeElement===e')
        p.locator('#railScan').press('Home')
        assert desk.locator('.entry.selected').get_attribute('data-id')=='0'
        assert p.locator('.nightTrail button').count()==4
        view('museum','#nightDesk')
        index=out/'drawer-index.html'
        index.write_text(getfile('[data-cabinet=save]'),'utf8')
        colors=tab()
        colors.goto(index.resolve().as_uri())
        assert not colors.locator('img,script,iframe').count()
        assert colors.locator('article').count()==601 and colors.locator('i').count()==601*6
        assert colors.locator('section').count()==26
        path=colors.locator('.record').last.get_attribute('href').split('#')[1]
        pdf=colors.pdf(path=out/'drawer-index.pdf',prefer_css_page_size=True,print_background=True)
        assert len(re.findall(rb'/Type\s*/Page\b',pdf))==26
        colors.close()
        other=tab()
        other.goto(base+'index.html#'+path)
        other.wait_for_selector('#nightDesk .entry.selected')
        assert other.locator('#nightDesk .entry.selected').get_attribute('data-id')=='600'
        other.close()
        desk.locator('.entry').first.press('ArrowRight')
        assert desk.locator('.entry.selected').get_attribute('data-id')=='1'
        desk.locator('.entry.selected').press('ArrowDown')
        assert desk.locator('.entry.selected').get_attribute('data-id')=='4'
        desk.locator('.entry.selected').press('PageDown')
        assert desk.locator('.entry.selected').get_attribute('data-id')=='10'
        desk.locator('.drawerPin').click()
        desk.locator('.entry.selected').press('Home')
        desk.locator('.drawerReturn').click()
        assert desk.locator('.entry.selected').get_attribute('data-id')=='10'
        tap('survey')
        tap('archive')
        p.locator('#nightLight').press('Home')
        assert p.url.endswith('#lesson/cabinet/archive/12')
        assert p.locator('#adjustStudy').input_value()=='12'
        assert 'Tidal archive' in desk.inner_text()
        find=desk.locator('.drawerFind')
        find.fill('made up')
        assert 'No match' in desk.inner_text()
        find.fill('34 A2')
        find.press('Enter')
        def check(root,i,addr):
            assert root.locator('.entry.selected').get_attribute('data-id')==str(i)
            assert addr in root.locator('.caption').first.inner_text(),root.locator('.caption').first.inner_text()
            assert root.locator('.entry.selected').get_attribute('aria-pressed')=='true'
        check(desk,199,'34 · A2')
        assert desk.locator('.drawerVacant').count()==4
        assert desk.locator('.entry:not(.selected) .mini').evaluate('e=>getComputedStyle(e).opacity')=='0.12'
        assert desk.locator('.entry:not(.selected) .rName').evaluate('e=>getComputedStyle(e).opacity')=='1'
        assert desk.locator('.entry.selected .mini').evaluate('e=>getComputedStyle(e).opacity')=='1'
        find.fill('Visit 10')
        assert '20 matches' in desk.inner_text()
        desk.locator('[data-more-matches]').click()
        assert '7–12' in desk.inner_text()
        find.fill('')
        find.fill('Visit 10')
        find.press('Enter')
        check(desk,9,'02 · B1')
        desk.locator('.drawerChoice').select_option('6')
        check(desk,36,'07 · A1')
        assert p.evaluate('JSON.stringify(S)')==original
        for width in [320,390,768,900,1280]:
            p.set_viewport_size({'width':width,'height':860})
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
            if width==390:
                view('survey-phone','#nightDesk')
                desk.locator('.drawerRead').click()
                assert p.evaluate("document.activeElement.classList.contains('caption')")
                desk.locator('.drawerBack').click()
                assert p.evaluate("document.activeElement.classList.contains('selected')")
        p.set_viewport_size({'width':1440,'height':990})
        p.evaluate("parts.update(['news','riso~reef~-11','art-deco~gala~4~mono','wood'],[true,true,false,true]);S.case='Field survey · 200';S.selected=12;persist()")
        p.reload()
        p.wait_for_selector('#cabinetProject .inkImprint')
        chosen=['news','riso~reef~-11','cabinet~archive~12','wood']
        for m in 'wdpm':
            p.locator('[data-study=apply][data-medium='+m+']').click()
            p.wait_for_selector('#cabinetProject .m-'+m+' .drawerProof')
        p.locator('#cabinetProject .entry.selected').press('End')
        check(p.locator('#cabinetProject'),199,'34 · A2')
        assert p.evaluate("S.mix[2]")== 'art-deco~gala~4~mono'
        p.locator('[data-study=ingredient]').click()
        root=p.locator('#working')
        root.locator('.drawerRack').wait_for()
        assert p.evaluate('S.mix')==chosen and p.evaluate('S.locks')==[True]*4
        check(root,199,'34 · A2')
        act('undo')
        assert root.locator('.billCrown').count()
        act('redo')
        act('saveMix')
        p.reload()
        root.locator('.drawerRack').wait_for()
        assert p.evaluate('S.mix')==chosen
        act('recipeCard')
        assert p.url.endswith('#recipe/'+','.join(chosen))
        other=tab()
        other.goto(p.url)
        other.wait_for_selector('.recipeDemo .drawerProof')
        assert 'Tidal archive' not in other.locator('#content').inner_text()
        other.close()
        act('useRecipe')
        act('brief')
        assert '12%' in p.locator('#brief').input_value()
        bundle=json.loads(getfile('dialog [data-act=json]'))
        assert bundle['ingredients'][2]['drawer']['amount']==12
        assert bundle['ingredients'][2]['url'].endswith('#lesson/cabinet/archive/12')
        assert '--forma-neighbor-light: 0.12;' in getfile('dialog [data-act=css]')
        file=out/'drawer-survey.html'
        file.write_text(getfile('dialog [data-act=prototype]'),'utf8')
        p.keyboard.press('Escape')
        proof=browser.new_page(offline=True,viewport={'width':390,'height':844},reduced_motion='reduce')
        proof.on('pageerror',lambda err:errors.append(str(err)))
        proof.set_default_timeout(6000)
        proof.goto(file.resolve().as_uri())
        r=proof.locator('#view')
        for m in 'mwd':
            proof.select_option('#edition',m)
            field=r.locator('.drawerFind')
            field.fill('07 b2')
            field.press('Enter')
            check(r,40,'07 · B2')
            r.locator('.entry.selected').press('End')
            check(r,199,'34 · A2')
            assert proof.evaluate('document.documentElement.scrollWidth<=innerWidth')
            r.locator('.entry.selected').press('Home')
            check(r,0,'01 · A1')
        proof.select_option('#edition','p')
        proof.emulate_media(media='print')
        ledger=proof.locator('.printRegister tbody tr')
        assert ledger.count()==200
        assert '34' in ledger.last.inner_text() and 'A2' in ledger.last.inner_text()
        pdf=proof.pdf(path=out/'drawer-register.pdf',prefer_css_page_size=True,print_background=True)
        assert 3<len(re.findall(rb'/Type\s*/Page\b',pdf))<100
        proof.close()
        p.locator('a[href="#lesson/cabinet/archive/12"]').first.click()
        assert p.locator('#nightLight').input_value()=='12'
        p.locator('#cabinetEdit').click()
        p.fill('[name=title]','Private <name> & 字')
        p.fill('textarea[name=list]','')
        p.locator('#edit button').click()
        assert 'No entries' in p.locator('#cabinetProject').inner_text()
        assert p.locator('#cabinetProject .drawerVacant').count()==6
        assert 'Private' not in p.url
        for bad in ['news,riso,cabinet~archive~11','news,riso,cabinet~fake~50','news,riso,cabinet~velvet~043','news,riso,cabinet~daylight~101','news,riso,cabinet~velvet~43~x','cabinet~velvet~43,riso,map','news,cabinet~velvet~43,map','news,riso,map,cabinet~velvet~43']:
            go('recipe/'+bad)
            p.wait_for_selector('.recipeError')
        assert not errors,errors[:5]
        print('PASS • 34 drawers, search, fixed addresses, light, keyboard, recipes, 200-row print and offline export')
    finally:
        browser.close()
