"""Exercise offline-first loading, search, cross-links and collection export."""
from pathlib import Path
import json,sys
from playwright.sync_api import sync_playwright

remote=len(sys.argv)>1
base=sys.argv[1].rstrip('/')+'/' if remote else Path.cwd().as_uri()+'/'
out=Path('_local/verification')
out.mkdir(parents=True,exist_ok=True)
errors=[]
term='aat-300053242'
work='cma-313396'
def photograph(p,name):
    p.mouse.move(0,0)
    p.evaluate("""async()=>{await document.fonts.ready;await Promise.all([...document.images]
        .filter(i=>i.getClientRects().length && i.getBoundingClientRect().top<innerHeight)
        .map(i=>{i.loading='eager';return i.decode()}))}""")
    p.screenshot(path=out/('research-'+name+'.png'))

with sync_playwright() as pw:
    browser=pw.chromium.launch()
    try:
        def visit(route='',delay=False):
            p=browser.new_page(offline=not remote,viewport={'width':1440,'height':964},reduced_motion='reduce')
            p.set_default_timeout(18000 if remote else 5000)
            p.on('pageerror',lambda er:errors.append(str(er)))
            p.on('console',lambda msg:errors.append(msg.text[:140]) if msg.type=='error' else None)
            p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
            if delay:
                p.add_init_script("""{
                 const append=Node.prototype.appendChild;
                 window.waiting=[];
                 Node.prototype.appendChild=function(node){
                  if(node.tagName==='SCRIPT'&&node.src.includes('/terms.js')){
                   waiting.push(node);
                   return node;
                  }
                  return append.call(this,node)
                 }
                 window.resumeTerms=()=>append.call(document.head,waiting.shift())
                }""")
            p.goto(base+'index.html'+route)
            return p
        def action(p,name):
            return p.locator('[data-act="'+name+'"]:visible').first
        def open_index(p):
            p.locator('#bar a[href="#index"]').click()
        p=visit()
        p.wait_for_selector('#results .cover')
        assert p.evaluate("!('dictionary' in LIBRARY) && !dictionary.length")
        # Deferred cards must still point to the matching thumbnail, never a full sheet.
        p.wait_for_function("""()=>[...document.querySelectorAll('#results .cover img')].every(i=>{
            const r=i.getBoundingClientRect()
            return r.top>=innerHeight || (i.complete && i.naturalWidth>0)
        })""")
        assert p.locator('#results .cover img').evaluate_all("""images=>images.length>0 && images.every(i=>{
            const key=i.closest('.cover').dataset.id
            const path=i.getAttribute('src') || i.dataset.coverSrc
            return path==='assets/covers/'+key+'.webp'
        })""")
        assert not p.evaluate("performance.getEntriesByType('resource').some(r=>r.name.includes('/terms.js')||r.name.includes('/assets/plates/'))")
        photograph(p,'home')
        p.locator('#results .cover[data-id=natural]').click()
        p.wait_for_selector('dialog img.sheet')
        p.keyboard.press('Escape')
        action(p,'about').click()
        assert '6,030' in p.locator('dialog').inner_text()
        p.keyboard.press('Escape')
        assert p.evaluate('dictionary.length')==0
        p.fill('#query','aquatint')
        assert p.locator('.wordHint').get_attribute('data-id')==term
        assert p.evaluate('dictionary.length')==0
        p.fill('#query','tenebrism')
        action(p,'lookup').click()
        p.wait_for_selector('#indexRows .term')
        assert p.locator('#query').input_value()=='tenebrism'
        assert p.locator('#indexRows .name').first.inner_text().lower()=='tenebrism'
        assert p.evaluate('dictionary.length==6030&&dictionary.filter(t=>t.example).length==234')
        action(p,'reset').click()
        p.wait_for_selector('.term')
        photograph(p,'index')
        p.locator('.wordPick').first.focus()
        p.keyboard.press('Enter')
        p.wait_for_selector('dialog .wordSource')
        p.keyboard.press('Escape')
        p.wait_for_selector('.wordPick:focus')
        p.set_viewport_size({'width':390,'height':844})
        photograph(p,'shelf-phone')
        p.set_viewport_size({'width':1440,'height':964})
        p.check('#illustrated')
        p.wait_for_selector('.wordCard')
        assert not p.locator('.wordPick').count()
        assert p.evaluate('research.matches().length')==234
        assert p.url.endswith('#index/pictures')
        photograph(p,'pictures')
        p.fill('#query','Tomb with Sphinxes')
        assert p.locator('.wordCard .name').first.get_attribute('data-id')==term
        p.select_option('#refGroup','Color')
        assert not p.locator('.wordCard').count() and action(p,'randomTerm').is_disabled()
        p.select_option('#refGroup','Image making')
        assert p.locator('.wordCard').count()==1
        p.select_option('#refGroup','')
        p.fill('#query','')
        assert action(p,'randomTerm').is_enabled()
        action(p,'more').click()
        assert p.locator('.wordCard').count()==72
        assert p.evaluate('document.activeElement.dataset.id===queue[32].key')
        # Verify every highlighted excerpt against the actual source field, including plurals.
        assert p.evaluate("""()=>dictionary.filter(t=>t.example).every(t=>{
         const w=item(t.example.work), f={title:'name',culture:'place',technique:'technique'}[t.example.field]
         showDetail(t.key)
         const quote=document.querySelector('dialog .wordSource p')
         const correct=quote.textContent===w[f] && !!quote.querySelector('mark')?.textContent
         return correct && document.querySelector('dialog .studyFull').dataset.id===w.key
        })""")
        p.keyboard.press('Escape')
        for field,n in [('technique',93),('title',90),('culture',51)]:
            p.locator('[data-act=wordField][data-id="'+field+'"]').click()
            assert p.evaluate('research.matches().length')==n
            assert p.evaluate('f=>queue.every(g=>g.example.field===f)',field)
            assert p.url.endswith('/'+field)
            p.locator('.wordCard [data-act=detail]').first.click()
            assert 'undefined' not in p.locator('dialog').inner_text()
            assert p.locator('dialog .wordSource').inner_text().strip()
            p.keyboard.press('Escape')
        p.locator('[data-act=wordField][data-id=technique]').click()
        p.fill('#query','aquatint')
        p.locator('.wordCard [data-id="'+term+'"]').first.click()
        p.wait_for_selector('dialog .studyFull')
        assert 'aquatint' in p.locator('dialog .wordSource').inner_text().lower()
        photograph(p,'object')
        p.locator('dialog [data-act=save]').click()
        p.keyboard.press('Escape')
        p.locator('#bar [href="#saved"]').click()
        p.reload()
        p.wait_for_selector('.term')
        with p.expect_download() as file:
            action(p,'backup').click()
        exported=json.loads(file.value.path().read_text('utf8'))
        assert exported['saved'][0]['key']==term and exported['saved'][0]['example']['work']==work
        p.close()
        p=visit('#style/'+work)
        assert not p.evaluate('dictionary.length')
        p.locator('dialog .wordLink').click()
        p.wait_for_selector('dialog .studyFull')
        assert p.evaluate('current')==term
        p.locator('.studyFull').click()
        assert p.evaluate('current')==work
        p.keyboard.press('Escape')
        open_index(p)
        assert p.locator('script[src*="terms.js"]').count()==1
        p.close()
        p=visit('#style/'+term)
        p.wait_for_selector('dialog[open] .studyFull')
        note=p.evaluate('research.note(item(current))')
        assert p.evaluate('item(current).url') in note and p.evaluate('item("'+work+'").url') in note
        assert 'aquatint with etching' in note
        p.locator('dialog [data-act=useTerm]').click()
        assert p.evaluate('page')=='mixer'
        action(p,'brief').click()
        assert note in p.locator('#brief').input_value()
        p.keyboard.press('Escape')
        p.go_back()
        p.wait_for_selector('.term')
        p.goto(base+'index.html#style/'+term)
        p.wait_for_selector('dialog[open] .studyFull')
        assert p.evaluate('current')==term
        p.keyboard.press('Escape')
        p.close()
        p=visit('#index/pictures/title')
        p.wait_for_selector('.wordCard')
        for width in [320,390,540,620,768,820,1024,1280,1536]:
            p.set_viewport_size({'width':width,'height':854})
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
            if width==390:
                photograph(p,'phone')
                p.locator('.wordCard button').first.click()
                assert p.locator('dialog').evaluate('d=>d.scrollWidth<=d.clientWidth+1')
                photograph(p,'detail-phone')
                p.keyboard.press('Escape')
        p.close()
        # Delay the real local script without depending on a server or a network intercept.
        p=visit('#index',True)
        assert p.locator('.wordPick:visible').count()==6
        p.fill('#query','woodcut')
        p.check('#illustrated')
        assert p.evaluate('waiting.length')==1
        p.evaluate('waiting.shift().dispatchEvent(new Event("error"))')
        action(p,'retryTerms').click()
        assert p.evaluate('waiting.length')==1
        p.evaluate('void resumeTerms()')
        p.wait_for_selector('.wordCard')
        assert p.locator('#query').input_value()=='woodcut'
        assert p.locator('#illustrated').is_checked()
        assert 'woodcut' in p.locator('.wordCard').first.inner_text().lower()
        p.close()
        p=visit('#style/'+term,True)
        p.evaluate('window.FORMA_TERMS={edition:"stale",entries:[]};waiting.shift().dispatchEvent(new Event("load"))')
        assert p.evaluate('dictionary.length')==0
        p.locator('dialog [data-act=retryTerms]').click()
        p.evaluate('void resumeTerms()')
        p.wait_for_selector('dialog[open] .wordSource')
        p.close()
        p=visit('#style/'+term,True)
        p.wait_for_selector('dialog[open]')
        p.keyboard.press('Escape')
        p.locator('nav [data-act=discover]').click()
        p.locator('.discoverPaths [href="#atlas"]').click()
        p.evaluate('void resumeTerms()')
        p.wait_for_selector('.atTile')
        p.wait_for_load_state()
        p.locator('script[src*="terms.js"]').evaluate("""s=>window.FORMA_TERMS?true:new Promise(resolve=>s.addEventListener('load',resolve))""")
        assert p.evaluate('dictionary.length')==6030 and not p.locator('dialog[open]').count()
        assert p.evaluate('page')=='atlas'
        # Museum numbers are identifiers. Keep parent and part records distinct.
        p.close()
        p=visit()
        assert p.evaluate('works.every(w=>{const rows=queryCollection(works,w.accession);return rows.length===1&&rows[0]===w})')
        for view in ('index','directory','wall','catalog'):
            p.goto(base+view+'.html'+('#explore' if view=='index' else '#view?set=works'))
            if view=='index':
                p.locator('[data-act=section][data-id=works]').first.press('Enter')
            field=p.locator('#query' if view=='index' else '#libSearch')
            for query,keys in (
                ('1983.7',{'cma-151518'}),
                ('2012.121.B',{'cma-169877'}),
                ('2012.121.z',set()),
                ('2013.342',{'cma-170868'}),
                ('2013.342.b',{'cma-170870'}),
                ('2022.150',{'cma-520250','cma-519678'}),
                ('Ko-Kutani',{'cma-154655'}),
            ):
                field.fill(query)
                assert set(p.evaluate('queue.map(w=>w.key)'))==keys, (view,query)
        assert not errors,errors[:5]
        print('PASS • deferred index, first covers, 234 connections, field filters, links, saved export, failure, retry and navigation races')
    finally:
        browser.close()
