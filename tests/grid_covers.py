"""Keep above-fold covers, search, keyboard, print and manual fallback useful offline."""
from pathlib import Path
from playwright.sync_api import sync_playwright

root=Path.cwd()
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    try:
        for filename,field,card in [('index.html','#query','#results .card .cover'),('directory.html','#libSearch','#libList .lOpen')]:
            url=(root/filename).as_uri()
            for width in (320,390,1440):
                context=browser.new_context(offline=True,viewport={'width':width,'height':850},reduced_motion='reduce')
                p=context.new_page()
                p.set_default_timeout(11000)
                errors=[]
                seen=[]
                p.on('pageerror',lambda error:errors.append(str(error)))
                p.on('request',lambda req:seen.append(req.url))
                p.goto(url)
                p.locator(card+' img').first.wait_for()
                p.evaluate('document.fonts.ready')
                p.wait_for_timeout(250)
                def ready():
                    p.wait_for_function("""sel=>Array.from(document.querySelectorAll(sel+' img')).every(n=>{
                        const r=n.getBoundingClientRect()
                        return r.top>=innerHeight||r.bottom<=0||n.complete&&n.naturalWidth>0
                    })""",arg=card)
                    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
                ready()
                cards=p.locator(card)
                all_keys=cards.evaluate_all('nodes=>nodes.map(n=>n.dataset.id)')
                assert len(all_keys)>16
                deferred=p.locator(card+' img[data-cover-src]')
                assert deferred.count()>0
                assert len(set(u for u in seen if '/assets/covers/' in u))<len(all_keys)
                assert not any('/assets/examples/' in u for u in seen)
                # A keyboard jump can land below the observed region before the next frame.
                cards.last.focus()
                assert cards.last.locator('img').get_attribute('src')
                ready()
                assert cards.last.evaluate('n=>n===document.activeElement')
                # Replace the page while the old elements might still be observed.
                search=p.locator(field)
                search.fill('FormaUnexpectedQuery')
                p.wait_for_function('selector=>!document.querySelector(selector)',arg=card)
                search.fill('art')
                search.fill('Art Deco')
                p.wait_for_function('selector=>document.querySelector(selector)?.dataset.id==="art-deco"',arg=card)
                search.press('ArrowDown')
                assert p.evaluate("document.activeElement.dataset.id==='art-deco'")
                p.keyboard.press('Enter')
                p.locator('.pfImage').first.wait_for()
                p.go_back()
                p.locator('.pfImage').first.wait_for(state='hidden')
                assert p.input_value(field)=='Art Deco'
                assert cards.first.get_attribute('data-id')=='art-deco'
                search.fill('')
                p.wait_for_function('([sel,count])=>document.querySelectorAll(sel).length===count',arg=[card,len(all_keys)])
                assert cards.evaluate_all('nodes=>nodes.map(n=>n.dataset.id)')==all_keys
                ready()
                # Simulate the pre-print lifecycle without creating a system print job.
                p.evaluate("window.dispatchEvent(new Event('beforeprint'))")
                assert not deferred.count()
                assert cards.evaluate_all("""async nodes=>Promise.all(nodes.map(async card=>{
                    const img=card.querySelector('img[src]')
                    await img.decode()
                    return img.naturalWidth>0 && img.src.includes('/assets/covers/')
                })).then(results=>results.every(Boolean))""")
                assert not errors and not any(u.startswith(('http:','https:')) for u in seen)
                print(filename,width,'px · covers, search, keyboard, Back and print')
                context.close()
            context=browser.new_context(offline=True,viewport={'width':390,'height':850})
            p=context.new_page()
            p.set_default_timeout(9000)
            p.add_init_script("Object.defineProperty(window,'IntersectionObserver',{value:undefined})")
            p.goto(url)
            p.locator(card).first.wait_for()
            assert p.locator(card+' img[src]').count()==p.locator(card).count()
            assert not p.locator('img[data-cover-src]').count()
            print(filename,'· no observer fallback')
            context.close()
    finally:
        browser.close()
