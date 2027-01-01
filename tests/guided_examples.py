"""Check the same picture details and reading exercises on file and hosted routes."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json
import sys

root=Path.cwd()
base=sys.argv[1].rstrip('/')+'/' if len(sys.argv)>1 else root.as_uri()+'/'
local=base.startswith('file:')
out=root/'_local/verification/study'
out.mkdir(parents=True,exist_ok=True)
studies=json.loads((root/'catalog/example-details.json').read_text('utf8'))
errors=[]

def check(p,k,study,w):
    p.goto('about:blank')
    p.goto(base+'index.html#style/'+k+'/example-anchor')
    box=p.locator('.pfExamples')
    box.locator('.pfExampleArt').wait_for()
    assert box.locator('.pfStudy').count()==1
    assert study['context']['scope'] in box.locator('.pfEvidence').text_content()
    assert study['context']['reuse'] in box.locator('.pfEvidence').text_content()
    p.evaluate('document.fonts.ready')
    if k=='art-deco' and w==320:
        alts=p.evaluate("""()=>Object.fromEntries(guides.filter(g=>g.art.sheet).map(g=>{
            const holder=document.createElement('div')
            holder.innerHTML=artView(g)
            return [g.key,holder.querySelector('img').alt]
        }))""")
        covers=json.loads((root/'catalog/cover-notes.json').read_text('utf8'))
        assert alts=={key:value['alt'] for key,value in covers.items()}
        mixed=p.evaluate("brief(['news','riso~dune~-19','art-deco~seaside~4~mono'],'p')")
        for guide in ('news','riso','art-deco'):
            for source in studies[guide]['evidence']:
                assert source['url'] in mixed
    if w==320:
        briefs=p.evaluate("k=>[...'wmdp'].map(m=>brief(getMix(k),m))",k)
        for source in study['evidence']:
            assert all(text.count(source['url'])==1 for text in briefs),(k,source['title'])
    assert not box.locator('.pfRegion').count()
    assert box.locator('.pfEvidence a').first.get_attribute('href')==study['evidence'][0]['url']
    bar=box.locator('.pfStudyBar')
    detail=bar.locator('[data-id=details]')
    task=bar.locator('[data-id=task]')
    body=box.locator('#pfStudyBody')
    detail.press('Enter')
    assert detail.get_attribute('aria-pressed')=='true'
    def geometry():
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth && modal.scrollWidth<=modal.clientWidth+1'),(w,k,'overflow')
        assert p.evaluate("""()=>{const r=document.activeElement.getBoundingClientRect()
            return r.top>=document.querySelector('.pfBar').getBoundingClientRect().bottom-2&&r.bottom<=innerHeight+2}"""),(w,k,'focus',p.evaluate('document.activeElement.outerHTML'))
    for i,region in enumerate(study['details']):
        b=bar.locator('.pfSteps button').nth(i)
        b.press('Enter')
        assert b.get_attribute('aria-pressed')=='true'
        assert body.locator('h3').inner_text()==region['label']
        assert body.locator('p').inner_text()==region['note']
        assert p.url.endswith('/example-'+region['role'])
        marker=box.locator('.pfRegion')
        marker.wait_for()
        x,y,a,h=region['box']
        r=marker.bounding_box()
        f=box.locator('.pfExampleArt').bounding_box()
        assert abs(r['x']-f['x']-f['width']*x/100)<1
        assert abs(r['y']-f['y']-f['height']*y/100)<1
        assert abs(r['width']-f['width']*a/100)<1
        assert abs(r['height']-f['height']*h/100)<1
        geometry()
        if body.locator('.pfMagnify').count():
            magnify=body.locator('.pfMagnify')
            magnify.locator('summary').press('Enter')
            assert magnify.locator('div').is_visible()
            assert p.evaluate('modal.scrollWidth<=modal.clientWidth+1')
            if w==390 and k in ('riso','art-deco'):
                magnify.scroll_into_view_if_needed()
                p.screenshot(path=out/f'{w}-{k}-{i}-zoom.png')
            magnify.locator('summary').press('Enter')
        if k=='art-deco' and w in (390,1440):
            p.screenshot(path=out/f'{w}-{k}-{i}.png')
    task.press('Enter')
    assert not box.locator('.pfRegion').count()
    assert task.get_attribute('aria-pressed')=='true'
    assert body.locator('h3').inner_text()==study['task']['exercise']
    assert p.url.endswith('/example-'+study['reading']['role'])
    assert not body.locator('details[open]').count()
    box.locator('.pfExampleArt').wait_for()
    geometry()
    if k in ['art-deco','riso','cabinet'] and w in [320,390,1440]:
        p.screenshot(path=out/f'{w}-{k}-task.png')
    for i,text in enumerate([study['reading']['text'],study['task']['check'],study['task']['transfer']]):
        section=body.locator('details').nth(i)
        section.locator('summary').press('Enter')
        assert section.locator('p').first.inner_text()==text
    box.locator('.pfExampleChoices [data-id=variation]').press('Enter')
    assert body.is_hidden() and not box.locator('.pfRegion').count()
    diagram=box.locator('.pfOneChange')
    assert not diagram.locator('svg').count()
    current=p.url
    diagram.locator(':scope > summary').press('Enter')
    diagram.locator('svg').wait_for()
    diagram.locator('.fcSwitch button').first.press('ArrowRight')
    assert diagram.locator('.fcStudy').get_attribute('data-side')=='1'
    assert p.url==current and box.get_attribute('data-active')=='variation'
    assert diagram.locator('svg desc').text_content()==diagram.locator('.fcRead p').text_content()
    if k=='map':
        assert 'Dashed blue Hill line' in diagram.locator('svg desc').text_content()
        assert diagram.locator('svg path[stroke="#185485"]').count()
        assert diagram.locator('svg path[stroke="#b12821"]').count()
    assert p.evaluate('modal.scrollWidth<=modal.clientWidth+1')
    if w in (390,1440) and k in ('art-deco','riso','cabinet'):
        diagram.scroll_into_view_if_needed()
        p.screenshot(path=out/f'{w}-{k}-drawing.png')
    count={'acid-graphics':1,'chrome-type':1,'variable-type':1,'gradient-mesh':1,'ikat':4,'cabinet':4,'term':4,'riso':1,'art-nouveau':1}.get(k,2)
    choices=diagram.locator('.fcChoose select')
    assert choices.count()==int(count>1)
    if count>1:
        assert choices.locator('option').count()==count
        choices.focus()
        for n in range(2,count+1):
            choices.press('ArrowDown')
            assert choices.evaluate('s=>s===document.activeElement')
            assert diagram.locator('.fcStudy').get_attribute('data-study')==k+'-'+str(n)
            assert diagram.locator('.fcStudy').get_attribute('data-side')=='0'
            assert diagram.locator('svg desc').text_content()==diagram.locator('.fcRead p').text_content()
            diagram.locator('.fcSwitch button').first.press('End')
            assert diagram.locator('.fcStudy').get_attribute('data-side')=='1'
            assert diagram.locator('svg desc').text_content()==diagram.locator('.fcRead p').text_content()
            assert p.url==current and p.evaluate('modal.scrollWidth<=modal.clientWidth+1')
            choices.focus()
        choices.press('Home')
        assert diagram.locator('.fcStudy').get_attribute('data-study')==k
        assert diagram.locator('.fcStudy').get_attribute('data-side')=='1'
        if k=='ikat' and w in (320,390,1440):
            diagram.scroll_into_view_if_needed()
            p.screenshot(path=out/f'{w}-{k}-drawings.png')
    diagram.locator(':scope > summary').press('Enter')
    source=box.locator('.pfEvidence')
    source.locator('summary').press('Enter')
    assert source.locator('article').count()==len(study['evidence'])
    assert p.evaluate('modal.scrollWidth<=modal.clientWidth+1')
    if k=='art-deco':
        source.scroll_into_view_if_needed()
        p.screenshot(path=out/f'{w}-{k}-sources.png')

def resize(p):
    p.set_viewport_size(dict(width=1380,height=800))
    p.goto(base+'index.html')
    p.locator('.card .cover[data-id="art-deco"]').first.press('Enter')
    p.locator('[data-act=pfJump][data-id=examples]').press('Enter')
    p.locator('[data-act=pfStudy][data-id=details]').press('Enter')
    selected=p.locator('[data-act=pfRegion][data-id="2"]')
    selected.press('Enter')
    p.set_viewport_size(dict(width=630,height=410))
    p.wait_for_selector('dialog.pfPage:not(.pfDock) [data-act=pfRegion][data-id="2"]:focus')
    assert p.locator('.pfExamples').get_attribute('data-active')=='repair'
    assert p.locator('.pfRegion').is_visible()
    p.locator('[data-act=pfStudy][data-id=task]').press('Enter')
    p.locator('#pfStudyBody summary').nth(1).press('Enter')
    p.set_viewport_size(dict(width=1380,height=800))
    p.wait_for_selector('.pfDock #pfStudyBody details[open] summary:focus')
    assert p.locator('#pfStudyBody details[open] p').inner_text()==studies['art-deco']['task']['check']
    p.keyboard.press('Escape')
    p.locator('.pfPage[open]').wait_for(state='hidden')


def missing_files(browser):
    p=browser.new_page(offline=True)
    p.on('pageerror',lambda err:errors.append(str(err)))
    p.set_default_timeout(6500)
    p.route('**/controlled-studies.js*',lambda route:route.abort(),times=1)
    p.goto(base+'index.html#style/art-deco/example-anchor')
    control=p.locator('.pfOneChange > summary')
    control.press('Enter')
    p.get_by_text('Drawing unavailable.',exact=False).wait_for()
    control.press('Enter')
    control.press('Enter')
    p.locator('.fcStudy svg').wait_for()
    p.goto('about:blank')
    # A partial optional note record must not break the original gallery.
    path='assets/examples/art-deco/notes.js'
    script=(root/path).read_text('utf8').strip()
    record=json.loads(script[len('window.FORMA_NOTES?.('):-2])
    record['study']={'details':[None]}
    p.route('**/art-deco/notes.js*',lambda route:route.fulfill(
        content_type='text/javascript',body='window.FORMA_NOTES?.('+json.dumps(record)+');'))
    p.goto(base+'index.html#style/art-deco/example-repair')
    p.locator('.pfExamples[data-active=repair] .pfExampleArt').wait_for()
    assert not p.locator('.pfStudy').count()
    assert p.locator('.pfExampleNote h3').inner_text()==record['examples'][4]['title']
    p.close()


with sync_playwright() as pw:
    b=pw.chromium.launch()
    try:
        if local:
            missing_files(b)
        for w,h in [(390,844),(1440,900),(320,568),(768,920),(640,360)]:
            p=b.new_page(viewport=dict(width=w,height=h),offline=local,reduced_motion='reduce')
            p.set_default_timeout(6000 if local else 30000)
            p.on('pageerror',lambda err:errors.append(str(err)))
            for k,study in studies.items():
                check(p,k,study,w)
            if w==1440:
                resize(p)
            assert not errors,errors[:3]
            print(w,'px',len(studies),'sets')
            p.close()
    finally:
        b.close()
