"""A two-ink edition with reproducible artwork, protected type and portable plates."""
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
            p.locator('[data-ink="'+name+'"]:visible').first.click()
        def act(name):
            p.locator('[data-act="'+name+'"]:visible').first.click()
        def view(name,selector):
            p.mouse.move(0,0)
            p.evaluate('document.fonts.ready')
            p.locator(selector).evaluate('el=>el.scrollIntoView({block:"center"})')
            p.screenshot(path=out/('edition-'+name+'.png'))
        def getfile(selector):
            with p.expect_download() as d:
                p.locator(selector).click()
            return d.value.path().read_text('utf8')
        p.goto(base+'browse.html')
        p.locator('a[href="index.html#lesson/riso/lagoon/4"]').first.click()
        p.wait_for_selector('#inkCard svg')
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        go('lesson/riso')
        p.wait_for_selector('#inkCard svg')
        assert p.locator('#inkCard').get_by_text('Moss garden',exact=True).count()
        assert p.evaluate('dictionary.length')==0
        view('card','.inkEdition')
        p.locator('[data-ink=lens]').focus()
        p.keyboard.press('Enter')
        p.wait_for_selector('#inkLoupe svg')
        aperture=p.locator('#inkLoupe svg')
        before=aperture.get_attribute('viewBox')
        p.keyboard.press('ArrowRight')
        assert before!=aperture.get_attribute('viewBox')
        p.locator('#inkCard').hover(position={'x':280,'y':250})
        view('lens','.inkEdition')
        p.keyboard.press('Escape')
        assert not p.locator('#inkLoupe').is_visible()
        p.check('#inkSeries')
        edition=getfile('[data-ink=sheet]')
        deck=out/'edition-series.html'
        deck.write_text(edition,'utf8')
        deckTab=tab()
        deckTab.goto(deck.resolve().as_uri())
        assert deckTab.locator('section').count()==6 and deckTab.locator('svg').count()==18
        assert not deckTab.locator('[data-mode=first] text').count()
        assert 'Salt marsh' in deckTab.locator('[data-mode=second]').last.text_content()
        labels=deckTab.evaluate("""()=>[...document.querySelectorAll('[id]')].map(e=>e.id)""")
        assert len(set(labels))==len(labels)
        printed=deckTab.pdf(path=out/'edition-series.pdf',prefer_css_page_size=True,print_background=True)
        assert len(re.findall(rb'/Type\s*/Page\b',printed))==6
        deckTab.close()
        p.uncheck('#inkSeries')
        original=p.evaluate('S.mix.slice()')
        p.evaluate('S.locks=[true,false,true]')
        p.locator('[data-study=preset]').nth(2).click()
        p.locator('#adjustStudy').press('Home')
        assert p.locator('#inkShift').input_value()=='-20'
        tap('next')
        assert p.locator('#inkCard').get_by_text('Painted fern',exact=True).count()
        assert p.evaluate('S.mix')==original
        tap('first')
        assert p.locator('#inkCard [data-layer="color"]').count() and not p.locator('#inkCard text').count()
        tap('second')
        assert p.locator('#inkCard [data-layer="reading"]').count() and not p.locator('#inkCard [data-layer="color"]').count()
        fixed=p.locator('#inkCard [data-layer=reading]').inner_html()
        assert p.locator('#inkShift').is_disabled()
        p.locator('#adjustStudy').press('ArrowRight')
        assert p.locator('#adjustStudy').input_value()=='-19'
        assert fixed==p.locator('#inkCard [data-layer=reading]').inner_html()
        tap('both')
        assert p.url.endswith('#lesson/riso/reef/-19')
        p.locator('[data-study=fault]').click()
        assert p.locator('#inkCard [data-layer=color] text').count()==0
        p.locator('[data-study=fault]').click()
        assert p.locator('#inkCard [data-layer=color]').get_attribute('transform').startswith('translate(-19 ')
        view('reef','.inkEdition')
        for width in (320,375,390,540,740,820,1024,1280,1536):
            p.set_viewport_size({'width':width,'height':915})
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
            if width==390:
                view('phone','.inkEdition')
        p.set_viewport_size({'width':1440,'height':990})
        text='Dunes & <Tide> · 夜'
        p.locator('.inkEdition [data-act=edit]').click()
        p.fill('[name=title]',text)
        p.fill('[name=subtitle]','One & two')
        p.fill('textarea[name=list]','Cove & reef | 17:59 | <script>alert(1)</script>\nMarsh | 18:14 | Willow')
        p.locator('#edit button').click()
        assert p.evaluate("page==='lesson'&&S.mix[1]==='synth'")
        assert p.locator('#inkShift').input_value()=='-19'
        assert 'Cove & reef' in p.locator('#inkCard').text_content()
        raw=getfile('[data-ink=svg]')
        node=ET.fromstring(raw)
        assert text in ''.join(node.itertext()),[n.text for n in node.findall('.//{*}text')]
        assert '<script' not in raw and '<image' not in raw and 'href=' not in raw and 'https://' in raw
        assert node.find('{*}desc').text
        assert node.attrib['viewBox']=='0 0 960 640'
        sheet=getfile('[data-ink=sheet]')
        assert '<script' not in sheet and 'alert(1)' not in sheet
        file=out/'edition-plates.html'
        file.write_text(sheet,'utf8')
        second=tab()
        second.goto(file.resolve().as_uri())
        assert second.locator('svg').count()==3
        assert not second.locator('script,img,iframe').count()
        assert second.locator('svg [data-register]').count()==3
        assert second.locator('svg').nth(1).locator('text').count()==0
        assert second.locator('svg').nth(2).locator('[data-layer=color]').count()==0
        for i in [1,2]:
            assert not second.locator('svg').nth(i).evaluate("""s=>[...s.querySelectorAll('[fill],[stroke]')].some(n=>
              [n.getAttribute('fill'),n.getAttribute('stroke')].some(c=>c&&/^#[0-9a-f]+$/i.test(c)&&!['#000','#fff'].includes(c)))""")
        assert second.evaluate('new Set([...document.querySelectorAll("[id]")].map(n=>n.id)).size===document.querySelectorAll("[id]").length')
        printed=second.pdf(path=out/'edition-plates.pdf',prefer_css_page_size=True,print_background=True)
        assert len(re.findall(rb'/Type\s*/Page\b',printed))==3
        second.close()
        for medium in 'wdpm':
            p.locator('[data-study=apply][data-medium='+medium+']').click()
            p.wait_for_selector('#inkProject .m-'+medium)
            assert p.locator('#inkProject .proofTitle').first.inner_text()==text
            assert p.evaluate('S.mix')==original
        p.locator('#inkProject .entry').last.click()
        assert 'Marsh' in p.locator('#inkCard').text_content()
        assert p.locator('#inkCard [data-disc]').get_attribute('cx')==p.locator('#inkProject [data-disc]').get_attribute('cx')=='566'
        view('project','.inkPractice')
        p.locator('[data-study=ingredient]').click()
        p.wait_for_selector('#working .inkImprint')
        key='riso~reef~-19'
        chosen=[original[0],key,original[2]]
        assert p.evaluate('S.mix')==chosen and p.evaluate('S.locks')==[True]*3
        assert p.evaluate('S.medium')=='m'
        assert p.evaluate('tokens(S.mix).accent')=='#ee5072'
        assert p.evaluate('contrast(tokens(S.mix).paper,tokens(S.mix).ink)>=4.5')
        assert p.locator('#working .lead .caption strong').inner_text()=='Marsh'
        view('mixer','.desk')
        act('undo')
        assert p.evaluate('S.mix')==original
        act('redo')
        assert p.evaluate('S.mix')==chosen
        act('saveMix')
        p.reload()
        p.wait_for_selector('#working .inkImprint')
        assert p.evaluate('S.mix')==chosen
        act('recipeCard')
        assert p.url.endswith('#recipe/'+','.join(chosen)) and 'Dunes' not in p.url
        public=p.url
        assert p.locator('.sharedRecipe .inkImprint').count()
        other=tab()
        other.goto(public)
        other.wait_for_selector('.sharedRecipe .inkImprint')
        assert 'Dunes' not in other.locator('#content').inner_text()
        other.close()
        act('useRecipe')
        act('brief')
        assert 'Reef' in p.locator('#brief').input_value() and '-19' in p.locator('#brief').input_value()
        bundle=json.loads(getfile('dialog [data-act=json]'))
        assert bundle['ingredients'][1]['key']==key and bundle['direction'][1]['edition']['amount']==-19
        css=getfile('dialog [data-act=css]')
        assert '#ee5072' in css and '--forma-plate-x: -19;' in css and '--forma-plate-y: -7.98;' in css
        html=getfile('dialog [data-act=prototype]')
        out_file=out/'edition-example.html'
        out_file.write_text(html,'utf8')
        p.keyboard.press('Escape')
        proof=tab()
        proof.goto(out_file.resolve().as_uri())
        for m in 'mwdp':
            proof.select_option('#edition',m)
            proof.wait_for_selector('#view .m-'+m+' .inkImprint')
            if m!='p':
                proof.locator('.entry').first.click()
                assert proof.locator('#view [data-disc]').get_attribute('cx')=='655'
                proof.locator('.entry').last.click()
                assert proof.locator('#view [data-disc]').get_attribute('cx')=='566'
        assert 'Reef' in proof.locator('body').inner_text()
        proof.close()
        p.locator('#bar [href="#saved"]').click()
        act('savedMix')
        assert p.evaluate('S.locks')==[True]*3 and p.evaluate('S.mix')==chosen
        p.evaluate("parts.update(['news','synth','map','cabinet'],[true,false,true,true]);persist()")
        go('lesson/riso/dune/15')
        p.wait_for_selector('#inkCard')
        assert p.locator('#inkShift').input_value()=='15'
        p.locator('[data-study=ingredient]').click()
        assert p.evaluate('S.mix')==['news','riso~dune~15','map','cabinet']
        assert p.evaluate('S.locks')==[True]*4
        assert p.evaluate("tokens(S.mix).paper===item('cabinet').palette[0]")
        act('rejoin')
        assert p.evaluate("tokens(S.mix).accent==='#ff8341'")
        p.locator('a[href="#lesson/riso/dune/15"]').first.click()
        assert p.locator('#inkShift').input_value()=='15'
        for bad in ['news,riso~reef~-21,map','news,riso~bad~0,map','riso~lagoon~0,riso,map','news,riso,map,riso~dune~4']:
            go('recipe/'+bad)
            p.wait_for_selector('.recipeError')
        assert not errors,errors[:5]
        print('PASS • ink plates, shared geometry, text isolation, four media, saved recipes, locks, links and portable exports')
    finally:
        browser.close()
