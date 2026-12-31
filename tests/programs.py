"""A folding program, two print faces and a reusable stepped structure."""
from pathlib import Path
from xml.etree import ElementTree as ET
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
            p.locator('[data-program="'+name+'"]:visible').first.click()
        def act(name):
            p.locator('[data-act="'+name+'"]:visible').first.click()
        def view(name,selector):
            p.mouse.move(0,0)
            p.evaluate('document.fonts.ready')
            p.locator(selector).evaluate('el=>el.scrollIntoView({block:"center"})')
            p.screenshot(path=out/('program-'+name+'.png'))
        def getfile(selector):
            with p.expect_download() as d:
                p.locator(selector).click()
            return d.value.path().read_text('utf8')
        p.goto(base+'browse.html')
        p.locator('a[href="index.html#lesson/art-deco/gala/4/color"]').first.click()
        p.wait_for_selector('#billFront svg')
        go('lesson/art-deco/seaside/3/color')
        p.wait_for_selector('#foldStage')
        assert p.evaluate("document.activeElement.id==='programTitle'")
        assert p.locator('#programSteps').input_value()=='3'
        assert 'Hidden Flora' in p.locator('#billFront').text_content()
        p.locator('#foldStage').press('ArrowRight')
        assert p.locator('#foldStage').get_attribute('data-face')=='inside'
        p.locator('#foldStage').press('Home')
        p.locator('[data-program=inside]').press('Enter')
        assert p.locator('#foldStage').get_attribute('data-face')=='inside'
        assert 'Salt marsh' in p.locator('#billRight').text_content()
        view('spread','.programDesk')
        tap('back')
        p.select_option('#programEntry','4')
        assert 'Alder stand' in p.locator('#billBack').text_content()
        tap('cover')
        p.locator('#programSteps').press('End')
        assert p.locator('#adjustStudy').input_value()=='6'
        tap('mono')
        assert p.url.endswith('#lesson/art-deco/seaside/6/mono')
        assert p.locator('[data-study=mono]').get_attribute('aria-pressed')=='true'
        for width in [320,390,768,910,1280]:
            p.set_viewport_size({'width':width,'height':900})
            for face in ['cover','inside','back']:
                tap(face)
                assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(width,face)
                if width==390:
                    view('phone-'+face,'#foldStage')
        p.set_viewport_size({'width':1440,'height':990})
        original=['news','riso~reef~-12','map','wood']
        p.evaluate('mix=>{parts.update(mix,[true,true,false,true]);persist()}',original)
        p.reload()
        p.wait_for_selector('#programProject .inkImprint')
        text='Dunes & <Tide> · 夜'
        p.locator('.programDesk [data-act=edit]').click()
        p.fill('[name=title]',text)
        assert text in p.locator('#programDraft').text_content()
        assert 'Hidden Flora' in p.locator('#billFront').text_content()
        p.keyboard.press('Escape')
        assert 'Hidden Flora' in p.locator('#billFront').text_content()
        p.locator('.programDesk [data-act=edit]').click()
        p.fill('[name=title]',text)
        p.fill('[name=subtitle]','An evening by the river')
        p.fill('textarea[name=list]','Cove | 05:45 | <script>alert(1)</script>\nSunset | 18:14 | Night walk')
        assert 'Sunset' in p.locator('#programDraft').text_content()
        p.locator('#edit button').click()
        assert p.locator('#programSteps').input_value()=='6'
        assert text in p.locator('#billFront').text_content()
        cover=getfile('[data-program=svg]')
        svg=ET.fromstring(cover)
        assert text in ''.join(svg.itertext()) and 'https://' in svg.find('{*}desc').text
        assert '<script' not in cover and 'href=' not in cover
        sheet=getfile('[data-program=sheet]')
        file=out/'program.html'
        file.write_text(sheet,'utf8')
        second=tab()
        second.goto(file.resolve().as_uri())
        assert not second.locator('script,img,iframe').count()
        assert second.locator('svg').count()==4
        assert [s.get_attribute('data-side') for s in second.locator('svg').all()]==['back','cover','left','right']
        assert 'Night walk' in second.locator('body').text_content()
        assert '<script>alert(1)' in second.locator('body').text_content()
        assert not second.locator('svg [fill^="#"]:not([fill="#000"],[fill="#fff"])').count()
        pdf=second.pdf(path=out/'program.pdf',prefer_css_page_size=True,print_background=True)
        assert len(re.findall(rb'/Type\s*/Page\b',pdf))==2
        second.close()
        for medium in 'wdpm':
            p.locator('[data-study=apply][data-medium='+medium+']').click()
            p.wait_for_selector('#programProject .m-'+medium+' .billCrown[data-steps="6"]')
            assert p.evaluate('S.mix')==original
        p.locator('#programProject .entry').last.click()
        assert 'Sunset' in p.locator('#billBack').text_content()
        view('project','.inkPractice')
        p.locator('[data-study=ingredient]').click()
        p.wait_for_selector('#working .billCrown')
        key='art-deco~seaside~6~mono'
        chosen=[*original[:2],key,'wood']
        assert p.evaluate('S.mix')==chosen and p.evaluate('S.locks')==[True]*4
        assert p.evaluate("tokens(S.mix).paper===item('wood').palette[0]")
        assert p.locator('#working .inkImprint').count()
        act('undo')
        assert p.evaluate('S.mix')==original
        act('redo')
        act('saveMix')
        p.reload()
        p.wait_for_selector('#working .billCrown')
        act('recipeCard')
        assert p.url.endswith('#recipe/'+','.join(chosen))
        other=tab()
        other.goto(p.url)
        other.wait_for_selector('.sharedRecipe .billCrown')
        assert 'Dunes' not in other.locator('#content').inner_text()
        other.close()
        act('useRecipe')
        act('brief')
        assert '6 steps' in p.locator('#brief').input_value()
        bundle=json.loads(getfile('dialog [data-act=json]'))
        assert bundle['ingredients'][2]['key']==key and bundle['direction'][2]['program']['mono']
        assert bundle['ingredients'][2]['url'].endswith('#lesson/art-deco/seaside/6/mono')
        css=getfile('dialog [data-act=css]')
        assert '--forma-crown-steps: 6;' in css and '--forma-plate-x: -12;' in css
        prototype=out/'program-example.html'
        prototype.write_text(getfile('dialog [data-act=prototype]'),'utf8')
        p.keyboard.press('Escape')
        proof=tab()
        proof.goto(prototype.resolve().as_uri())
        for m in 'mwdp':
            proof.select_option('#edition',m)
            proof.wait_for_selector('#view .m-'+m+' .billCrown')
            if m!='p':
                proof.locator('.entry').first.click()
                proof.locator('.entry').last.click()
                assert 'Sunset' in proof.locator('.lead .caption').first.inner_text()
        proof.close()
        p.locator('#bar [href="#saved"]').click()
        act('savedMix')
        assert p.evaluate('S.locks')==[True]*4 and p.evaluate('S.mix')==chosen
        p.locator('a[href="#lesson/art-deco/seaside/6/mono"]').first.click()
        assert p.locator('#programSteps').input_value()=='6'
        for bad in ['news,riso,art-deco~gala~7~mono','news,riso,art-deco~gala~04~mono','news,riso,art-deco~seaside~0~bad','news,riso,'+key+'~x',key+',riso,map','news,'+key+',map','news,riso,map,'+key]:
            go('recipe/'+bad)
            p.wait_for_selector('.recipeError')
        go('lesson/art-deco/gala/-1/mono')
        p.wait_for_selector('#programSteps')
        assert p.locator('#programSteps').input_value()=='4'
        assert not errors,errors[:5]
        print('PASS • folding program, print order, one ink, four media, compound recipes, exports, escaping and recovery')
    finally:
        browser.close()
