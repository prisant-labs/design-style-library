"""Check both profile layouts, private project previews and return navigation."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json
import sys
from tempfile import TemporaryDirectory

base=sys.argv[1].rstrip('/')+'/' if len(sys.argv)>1 else Path.cwd().as_uri()+'/'
out=Path('_local/verification')
out.mkdir(parents=True,exist_ok=True)
notes=json.loads(Path('catalog/profiles.json').read_text('utf8'))
guides=json.loads(Path('catalog/guides.json').read_text('utf8'))
assert notes=={g['key']:g['description'] for g in guides if not g.get('look')}
assert len(set(notes.values()))==len(notes)
errors=[]


def tap(action,value=None):
    selector='[data-act="'+action+'"]'
    if value is not None:
        selector+='[data-id="'+value+'"]'
    p.locator('#modal '+selector).first.click()


def state():
    return p.evaluate('[S.case,S.selected,S.medium,S.mix,S.locks,S.custom]')


def ready():
    p.wait_for_selector('.pfPage[open] h1')
    p.evaluate('document.fonts.ready')
    assert p.evaluate('modal.scrollWidth<=modal.clientWidth+1 && document.documentElement.scrollWidth<=innerWidth+1')
    assert not errors,errors[:4]


def shot(name,key):
    ready()
    # Request offscreen pictures before checking the exact guide and decoding every file.
    p.evaluate("window.dispatchEvent(new Event('beforeprint'))")
    pic=p.locator(f'.pfExamples[data-active=anchor] .pfExampleArt[src="assets/examples/{key}/anchor.webp"]')
    assert pic.evaluate("""async img=>{
        img.loading='eager'
        await img.decode()
        return img.isConnected && img.naturalWidth>0 && img.naturalHeight>0 && img.currentSrc===img.src
    }""")
    p.locator('.pfExamples[data-active=anchor][data-picture=ready]').wait_for(state='attached')
    assert not p.locator('#modal [data-preview-src]').count()
    p.evaluate("""Promise.all([...modal.querySelectorAll('img')].map(i=>{i.loading='eager';return i.decode()}))""")
    p.evaluate("Promise.all([...document.querySelectorAll('main img')].filter(i=>i.getBoundingClientRect().top<innerHeight).map(i=>{i.loading='eager';return i.decode()}))")
    p.mouse.move(0,0)
    p.screenshot(path=out/('profile-'+name+'.png'))


def resize(w,h=880):
    p.set_viewport_size({'width':w,'height':h})
    ready()


def brief_flow(w):
    p.set_viewport_size({'width': w, 'height': 880})
    p.goto(base+'directory.html#view?set=guides&q=Swiss')
    p.locator('.lOpen[data-id=swiss-style]').first.press('Enter')
    ready()
    before=state()
    tap('pfFormat','d')
    tap('brief')
    assert 'Swiss Modernism' in p.input_value('#brief')
    tap('edit')
    p.fill('#edit [name=title]','Orchard Lines')
    p.fill('#edit [name=brief]','A guide for hill walkers')
    p.locator('#edit button[type=submit]').press('Enter')
    assert p.locator('#brief').is_visible(), 'Content edits must return to the chosen brief'
    assert p.input_value('#briefMedium')=='d' and state()==before
    answer=p.input_value('#brief')
    assert 'Orchard Lines · Desktop app' in answer and 'Typography from Swiss Modernism' in answer
    assert 'A guide for hill walkers' in answer and 'Letterform Archive' in answer
    assert p.evaluate("!JSON.stringify([history.state,location.href,localStorage]).includes('Orchard Lines')")
    assert p.evaluate('modal.scrollWidth<=modal.clientWidth+1')
    p.screenshot(path=out/f'brief-{w}.png')
    p.fill('#brief',answer+'\nBring a map')
    p.select_option('#briefMedium','w')
    assert 'Orchard Lines · Website' in p.input_value('#brief')
    p.select_option('#briefMedium','d')
    assert p.input_value('#brief')==answer+'\nBring a map'
    tap('edit')
    p.fill('#edit [name=title]','Never applied')
    p.keyboard.press('Escape')
    assert p.input_value('#brief')==answer+'\nBring a map'
    with TemporaryDirectory() as folder:
        for action in ['md','json','prototype']:
            with p.expect_download() as event:
                tap(action)
            path=Path(folder)/event.value.suggested_filename
            event.value.save_as(path)
            text=path.read_text('utf8')
            if action=='md':
                assert text==p.input_value('#brief')
            elif action=='json':
                data=json.loads(text)
                assert data['medium']=='d' and data['content']['title']=='Orchard Lines'
                assert data['brief']==p.input_value('#brief')
                assert [g['key'] for g in data['direction']]==['swiss-style']*3
            else:
                assert 'Bring a map' not in text and 'A guide for hill walkers' not in text
                proof=browser.new_page(offline=True)
                try:
                    proof.goto(path.as_uri())
                    proof.wait_for_selector('.m-d')
                    assert 'Orchard Lines' in proof.title()
                finally:
                    proof.close()
    tap('edit')
    p.fill('#edit [name=title]','Cedar Street')
    p.locator('#edit button[type=submit]').press('Enter')
    assert p.locator('#edit input:invalid').count()==1
    p.locator('#edit input[type=checkbox]').check()
    p.locator('#edit button[type=submit]').press('Enter')
    assert 'Cedar Street · Desktop app' in p.input_value('#brief')
    tap('pfReturn')
    ready()
    assert state()==before
    p.keyboard.press('Escape')
    p.wait_for_function("()=>!modal.open && !!history.state?.flowAt")
    assert p.input_value('#libSearch')=='Swiss'
    p.goto(base+'index.html#style/cabinet')
    ready()
    tap('brief')
    assert 'Work metadata and images from Cleveland Museum of Art' in p.input_value('#brief')
    tap('edit')
    p.fill('#edit [name=title]','Night studies')
    p.locator('#edit button[type=submit]').press('Enter')
    assert 'Night studies' in p.input_value('#brief')
    assert 'Work metadata and images from Cleveland Museum of Art' in p.input_value('#brief')
    assert state()==before
    p.keyboard.press('Escape')


def print_recipe():
    address=base+'directory.html#view?set=guides&q=Technical+Manual&omit=FictionalOrchard'
    for width in (320,1440):
        p.set_viewport_size({'width':width,'height':780})
        p.goto('about:blank')
        p.goto(address)
        entry=p.locator('button.lItemTitle[data-id=manual]')
        entry.press('Enter')
        ready()
        label=p.locator('#modal h1').text_content()
        jump=p.locator('#modal [data-act=pfJump][data-id=make]').first
        jump.press('Enter')
        area=p.locator('#modal .pfMake')
        assert area.evaluate('s=>s===document.activeElement')
        for reading in (True,False):
            if not reading:
                # Keep the old focus but scroll back to the top.
                p.evaluate('modal.scrollTo(0,0)')
                p.wait_for_function('modal.scrollTop<2')
            before=p.evaluate('[location.href,modal.scrollTop]')
            p.evaluate("""()=>{
              window.addEventListener('beforeprint',()=>{
                window.printedRecipe=modal.querySelector('[data-print-make] .pfPrintTitle strong')?.textContent||''
              },{once:true})
            }""")
            assert p.pdf(format='Letter',landscape=width>1000,margin=dict.fromkeys(['top','bottom','left','right'],'0.4in')).startswith(b'%PDF')
            assert p.evaluate('printedRecipe')==(label if reading else '')
            if reading:
                p.wait_for_function("!modal.querySelector('[data-print-make],.pfPrintTitle')")
                # Repeat on smaller paper without overriding the page margins.
                p.evaluate('''() => window.addEventListener('beforeprint', () => {
                  const notes = modal.querySelector('[data-print-make]')
                  window.smallPaper = [
                    notes?.querySelector('.pfPrintTitle strong')?.textContent,
                    notes?.querySelector('.pfCaution')?.textContent
                  ]
                }, {once:true})''')
                assert p.pdf(format='A5',landscape=width>1000).startswith(b'%PDF')
                assert p.evaluate('smallPaper')==[label,area.locator('.pfCaution').text_content()]
            p.wait_for_function("!modal.querySelector('[data-print-make],.pfPrintTitle')")
            p.wait_for_function('y=>Math.abs(modal.scrollTop-y)<=1',arg=before[1])
            assert p.url==before[0] and area.evaluate('s=>s===document.activeElement')
        p.go_back()
        p.wait_for_function('!modal.open')
        assert p.url==address and entry.evaluate('e=>document.activeElement===e')


def print_pending_picture():
    address=base+'directory.html#view?set=guides&q=Technical+Manual&omit=FictionalOrchard'
    p.goto('about:blank')
    p.goto(address)
    entry=p.locator('button.lItemTitle[data-id=manual]')
    entry.press('Enter')
    ready()
    picture=p.locator('#modal .pfMedia .pfImage img')
    picture.evaluate('i=>i.decode()')
    src=picture.get_attribute('src')
    alt=picture.get_attribute('alt')
    assert alt
    # Model an unavailable picture without making a failing request.
    picture.evaluate("i=>i.removeAttribute('src')")
    for pending in (True,False):
        if not pending:
            picture.evaluate('async (i,src)=>{i.src=src;await i.decode()}',src)
        p.evaluate("""()=>{
          window.addEventListener('beforeprint',()=>{
            const note=modal.querySelector('.pfPrintDescription')
            window.printedDescription=note?.lastChild.textContent||''
          },{once:true})
        }""")
        assert p.pdf(format='A4').startswith(b'%PDF')
        assert p.evaluate('printedDescription')==(alt if pending else '')
        p.wait_for_function("!modal.querySelector('.pfPrintDescription')")
        assert picture.is_visible()
    p.go_back()
    p.wait_for_function('!modal.open')
    assert p.url==address and entry.evaluate('e=>document.activeElement===e')


def print_open_example():
    address=base+'directory.html#view?set=guides&q=Albumen+Street+View&omit=FictionalOrchard'
    for width in (390,1440):
        p.set_viewport_size({'width':width,'height':780})
        p.goto('about:blank')
        p.goto(address)
        entry=p.locator('button.lItemTitle[data-id=street]')
        entry.press('Enter')
        ready()
        tap('pfJump','examples')
        tap('pfExample','transfer')
        chosen=p.locator('.pfExamples[data-active=transfer][data-picture=ready]')
        chosen.wait_for()
        image=chosen.locator('.pfExampleArt').element_handle()
        before=p.evaluate('[modal.scrollTop,location.href,document.activeElement.dataset.id]')
        p.evaluate("""()=>{
          window.addEventListener('beforeprint',()=>{
            window.printedExample=!!modal.querySelector('[data-print-example][data-active=transfer]')
          },{once:true})
        }""")
        assert p.pdf(format='A4').startswith(b'%PDF')
        p.wait_for_function("!modal.querySelector('[data-print-example]')")
        p.evaluate("new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))")
        assert p.evaluate('printedExample')
        assert image.evaluate("i=>i.isConnected&&i.naturalWidth>0")
        after=p.evaluate('[modal.scrollTop,location.href,document.activeElement.dataset.id]')
        assert before[1:]==after[1:] and abs(before[0]-after[0])<2,(width,before,after)
        p.go_back()
        p.wait_for_function("()=>!modal.open")
        assert p.url==address and entry.evaluate("e=>document.activeElement===e")
        # Media emulation hides the list without dispatching real print events.
        # Check the selector separately from returning after a real PDF.
        entry.press('Enter')
        ready()
        try:
            p.emulate_media(media='print')
            assert p.evaluate("!content.getClientRects().length")
            p.go_back()
            p.wait_for_function("()=>!modal.open")
            assert p.evaluate('content.getClientRects().length>0')
        finally:
            p.emulate_media(media='screen')


def first_picture():
    address=base+'directory.html#view?set=guides&q=Albumen+Street+View'
    for mode,width in [('scroll',320),('jump',390),('print',320),('fallback',320)]:
        p.set_viewport_size({'width':width,'height':640})
        p.goto('about:blank')
        p.goto(address)
        entry=p.locator('button.lItemTitle[data-id=street]')
        if mode=='fallback':
            p.evaluate('window.IntersectionObserver=undefined')
        entry.press('Enter')
        ready()
        img=p.locator('.pfExamples[data-active=anchor] .pfExampleArt')
        img.wait_for(state='attached')
        url='assets/examples/street/anchor.webp'
        assert img.get_attribute('alt')
        assert img.evaluate('i=>i.getBoundingClientRect().top>innerHeight+320')
        if mode!='fallback':
            assert img.get_attribute('src') is None and img.get_attribute('data-preview-src')==url
        if mode=='scroll':
            p.locator('.pfExamples .pfPictureFrame').scroll_into_view_if_needed()
        elif mode=='jump':
            tap('pfJump','examples')
        elif mode=='print':
            p.evaluate("window.dispatchEvent(new Event('beforeprint'))")
        p.locator('.pfExamples[data-active=anchor][data-picture=ready]').wait_for(state='attached')
        assert img.get_attribute('src')==url and img.get_attribute('data-preview-src') is None
        assert img.get_attribute('loading')==('eager' if mode=='print' else 'lazy')
        assert img.evaluate('async i=>{await i.decode();return i.isConnected&&i.currentSrc===i.src&&i.naturalWidth>0}')
        p.go_back()
        p.wait_for_function("()=>!modal.open")
        assert p.url==address and entry.evaluate('e=>document.activeElement===e')


def related_pictures():
    p.set_viewport_size({'width':320,'height':640})
    address=base+'directory.html#view?set=guides&Discipline=Graphics&q=Albumen+Street+View'
    for mode in ('scroll','jump','print','fallback'):
        p.goto('about:blank')
        p.goto(address)
        link=p.locator('a.lOpen[data-id=street]')
        link.wait_for()
        if mode=='fallback':
            p.evaluate('window.IntersectionObserver=undefined')
        link.press('Enter')
        ready()
        photo=p.locator('.pfExamples[data-active=transfer] .pfExampleArt[src]')
        photo.evaluate('i=>i.decode()')
        assert photo.get_attribute('src')=='assets/examples/street/transfer.webp'
        group=p.locator('.pfRelated')
        covers=group.locator('img')
        assert covers.count()==4
        assert all(covers.evaluate_all("imgs=>imgs.map(i=>!!i.alt)"))
        if mode!='fallback':
            assert covers.evaluate_all("imgs=>imgs.every(i=>i.dataset.previewSrc&&!i.hasAttribute('src'))")
        if mode=='jump':
            tap('pfJump','related')
        elif mode=='print':
            p.evaluate("window.dispatchEvent(new Event('beforeprint'))")
        elif mode=='scroll':
            group.scroll_into_view_if_needed()
        p.wait_for_function("()=>[...modal.querySelectorAll('.pfRelated img')].every(i=>i.getAttribute('src'))")
        assert covers.evaluate_all("""async imgs=>{
            await Promise.all(imgs.map(i=>{i.loading='eager';return i.decode()}))
            return imgs.every(i=>i.isConnected&&i.currentSrc===i.src&&i.naturalWidth>0&&!i.dataset.previewSrc)
        }""")
        p.go_back()
        p.wait_for_function("()=>!modal.open")
        assert p.url==address and link.evaluate('e=>document.activeElement===e')


def forward_width():
    # Changing the selection in the side panel reuses the same visit.
    p.goto('about:blank')
    p.goto(base+'index.html#explore')
    first=p.locator('#results .cover[data-id=y2k]').first
    second=p.locator('#results .cover[data-id=natural]').first
    first.press('Enter')
    ready()
    assert p.evaluate("profiles.split()")
    second.click()
    ready()
    assert p.evaluate("current==='natural' && profiles.split()")
    tap('pfSize')
    assert p.evaluate("modal.matches(':modal')")
    for step in range(2):
        p.go_back()
        p.wait_for_selector('#modal', state='hidden')
        p.wait_for_selector('#results .cover[data-id=natural]:focus')
        if step==0:
            p.go_forward()
            ready()
            assert p.evaluate("current==='natural' && modal.matches(':modal')"), 'Forward lost full page'
    # Even the same guide starts a new visit with the usual side panel.
    second.press('Enter')
    ready()
    assert p.evaluate("current==='natural' && profiles.split()")
    p.goto('about:blank')


def retry_artwork():
    p.goto('about:blank')
    p.goto(base+'index.html#style/glass')
    ready()
    picture=p.locator('#modal .pfImage img').first
    picture.evaluate('i=>i.decode()')
    src=picture.get_attribute('src')
    name=picture.get_attribute('alt')
    action=p.locator('#modal .pfImage')
    label=action.get_attribute('aria-label')
    caption=p.locator('#modal .pfCaption').inner_text()
    # Trigger the image failure path without an external or deliberately broken request.
    picture.evaluate("i=>{i.removeAttribute('src'); i.dispatchEvent(new Event('error'))}")
    assert 'Retry artwork' in action.inner_text(), 'No visible retry for unavailable artwork'
    assert name in p.locator('#modal .pfArtStatus').inner_text()
    assert 'Retry artwork' in action.get_attribute('aria-label')
    action.press('Enter')
    picture.evaluate('i=>i.decode()')
    p.locator('#modal .pfImage:not([data-unavailable])').wait_for(state='visible')
    assert picture.get_attribute('src')==src
    assert action.get_attribute('aria-label')==label and action.evaluate('e=>document.activeElement===e')
    assert p.locator('#modal .pfCaption').inner_text()==caption
    assert p.locator('#modal .pfArtStatus').inner_text()==''
    ready()
    p.goto('about:blank')


with sync_playwright() as pw:
    browser=pw.chromium.launch()
    try:
        p=browser.new_page(offline=base.startswith('file:'),viewport={'width':1460,'height':960},reduced_motion='reduce')
        p.set_default_timeout(22000 if base.startswith('https:') else 9000)
        p.on('pageerror',lambda err:errors.append(str(err)))
        p.on('response',lambda r:errors.append((r.url,r.status)) if r.status>=400 else None)
        p.on('console',lambda msg:errors.append(msg.text[:180]) if msg.type=='error' else None)
        retry_artwork()
        print_recipe()
        print_pending_picture()
        print_open_example()
        first_picture()
        related_pictures()
        for w in (1440,390):
            brief_flow(w)
        p.set_viewport_size({'width':1460,'height':960})
        forward_width()
        p.goto(base+'index.html')
        p.wait_for_selector('.card')
        before=state()
        width=p.locator('main').bounding_box()['width']
        card=p.locator('.cover[data-id=y2k]')
        card.focus()
        card.press('Enter')
        shot('split','y2k')
        assert p.evaluate("profiles.split() && !modal.matches(':modal')")
        assert p.locator('main').bounding_box()['width']<width-350
        assert p.locator('.pfStart').bounding_box()['y']<660
        assert p.locator('.pfIntro h1').inner_text()=='Y2K'
        p.evaluate('modal.scrollTop=400')
        assert p.evaluate('scrollY===0 && modal.scrollTop>390')
        p.evaluate('scrollTo(0,500)')
        assert p.evaluate('scrollY>480 && modal.scrollTop>390')
        p.locator('.cover[data-id=natural]').click()
        ready()
        assert p.locator('.pfIntro h1').inner_text()=='Natural History Illustration'
        assert p.evaluate('modal.scrollTop===0')
        tap('pfView','book')
        tap('pfSize')
        shot('full','natural')
        assert p.evaluate("modal.matches(':modal')")
        assert p.locator('.pfImage .pfCover').is_visible()
        tap('pfZoom')
        p.wait_for_selector('.pfZoomed .pfCover')
        tap('pfReturn')
        ready()
        assert p.locator('.pfImage .pfCover').count()==1
        tap('pfView','sleeve')
        assert p.locator('.pfImage .pfDisc').count()==1
        tap('pfView','original')
        tap('pfJump','related')
        related=p.locator('.pfRelated [data-act=pfRelated]')
        assert len(set(related.evaluate_all('els=>els.map(el=>el.dataset.id)')))==4
        assert p.locator('.pfRelated').bounding_box()['y']<220
        relative=related.first.get_attribute('data-id')
        related.first.click()
        assert p.evaluate('current')==relative
        tap('pfPrevious')
        assert p.evaluate('current')=='natural'
        assert p.locator('.pfRelated').bounding_box()['y']<220
        tap('pfJump','play')
        assert p.locator('.pfPaths').is_visible()
        tap('pfJump','top')
        for medium in 'wmdp':
            tap('pfFormat',medium)
            assert p.locator('.pfScreen .m-'+medium).count()==1
            assert p.locator('.pfScreen button').count()==0
            assert state()==before
        tap('brief')
        assert p.input_value('#briefMedium')=='p'
        tap('pfReturn')
        assert state()==before
        tap('audition','natural|0')
        p.wait_for_selector('#partProof')
        assert state()==before
        tap('backPart')
        assert p.locator('.pfScreen .m-p').count()==1
        tap('compare')
        assert p.locator('.pfCompareLink').is_visible()
        tap('compare')
        assert not p.locator('.pfCompareLink').is_visible()
        tap('remix')
        p.wait_for_selector('#working .m-p')
        assert state()[3]==['natural']*3
        p.go_back()
        ready()
        assert p.locator('dialog .pfScreen .m-p').count()==1
        p.keyboard.press('Escape')
        p.wait_for_function("()=>!modal.open && !!history.state?.flowAt")
        assert p.locator('main').bounding_box()['width']==width
        p.goto(base+'directory.html#view?set=guides')
        p.wait_for_selector('.lOpen')
        p.locator('.lOpen[data-id=y2k]').click()
        ready()
        p.fill('#libSearch','history')
        p.locator('.lOpen[data-id=natural]').click()
        assert p.locator('.pfIntro h1').inner_text()=='Natural History Illustration'
        tap('pfFormat','w')
        for w in [1260,1120,970,680,390,320,1370]:
            resize(w)
            p.wait_for_function("()=>profiles.split()===(innerWidth>=1120)")
            assert p.locator('.pfScreen .m-w').count()==1
            assert p.locator('.pfStart').bounding_box()['y']<790
            if w==390:
                shot('phone','natural')
        p.keyboard.press('Escape')
        # Escape closes the dialog first, then returns to the list entry.
        p.wait_for_function("()=>!modal.open && !!history.state?.flowAt")
        assert p.input_value('#libSearch')=='history'
        p.goto(base+'index.html#style/y2k')
        ready()
        assert p.evaluate("modal.matches(':modal')") and p.url.endswith('#style/y2k')
        p.evaluate("S.case='Your content';S.custom.title='Private cover example'")
        tap('pfFormat','d')
        assert 'Private cover example' in p.locator('.pfScreen').text_content()
        assert p.evaluate("!JSON.stringify([history.state,location.href]).includes('Private cover example')")
        tap('pfView','book')
        assert p.locator('.pfImage svg').count()>0
        p.keyboard.press('Escape')
        p.wait_for_selector('#modal',state='hidden')
        p.goto(base+'index.html#style/sky-shape')
        ready()
        assert p.locator('.pfStudios [href="#values/sky-shape"]').count()==1
        for width,height in [(640,360),(320,480)]:
            p.set_viewport_size({'width':width,'height':height})
            p.goto('about:blank')
            p.goto(base+'index.html#style/swiss-style')
            ready()
            for medium in 'dpwm':
                choice=p.locator(f'[data-act=pfFormat][data-id="{medium}"]')
                choice.scroll_into_view_if_needed()
                choice.press('Enter')
                assert p.locator('.pfFormats :focus').get_attribute('data-id')==medium
                rect=choice.bounding_box()
                toolbar=p.locator('.pfBar').bounding_box()
                assert rect['y']>=toolbar['y']+toolbar['height'] and rect['y']+rect['height']<=height, (width,medium,rect)
        assert not errors,errors[:4]
        print('Profiles passed for split and full views, examples, four formats, active filters, return, resizing, privacy and Mixer.')
    finally:
        browser.close()
