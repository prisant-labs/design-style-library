"use strict"
// These two handlers travel with the standalone proof. No catalog globals.
function syncDrawer(root,focus=false){
 const rack=root.querySelector('.drawerRack')
 if(!rack)return
 const lead=root.querySelector('.lead'),i=Number(lead.dataset.slot),page=Math.floor(i/6)
 const rows=rack.querySelector('.rows')
 if(+rack.dataset.page!==page){
  rows.replaceChildren(rack.querySelectorAll('template')[page].content.cloneNode(true))
  rack.dataset.page=page
 }
 const buttons=Array.from(rows.querySelectorAll('.entry'))
 for(const b of buttons){
  const here=Number(b.dataset.id)===i
  b.classList.toggle('selected',here)
  b.setAttribute('aria-pressed',String(here))
  b.tabIndex=here?0:-1
 }
 const active=rows.querySelector('.entry.selected')
 const count=+rack.dataset.count
 rack.querySelector('.drawerChoice').value=page
 for(const [cls,to] of [['.drawerPrev',page*6-6],['.drawerNext',page*6+6]]){
  const el=rack.querySelector(cls)
  el.disabled=to<0||to>=count
  el.dataset.id=el.disabled?0:to
 }
 const pinned=rack.dataset.pinned
 const action=rack.querySelector('.drawerPin')
 action.disabled=!active
 action.setAttribute('aria-pressed',String(pinned===String(i)))
 action.textContent=pinned===String(i)?'Unpin':'Pin this'
 const back=rack.querySelector('.drawerReturn')
 back.hidden=pinned==null
 back.disabled=pinned===String(i)
 if(active&&focus)active.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
}
function drawerEvent(event){
 const t=event.target,rack=t.closest('.drawerRack')
 if(event.type==='click'&&t.matches('.drawerRead,.drawerBack')){
  const detail=t.matches('.drawerRead')
  const dest=t.closest('.drawerProof').querySelector(detail?'.caption':'.entry.selected')
  if(dest){
   if(detail)dest.tabIndex=-1
   dest.focus({preventScroll:true})
   dest.scrollIntoView({block:'center',behavior:'instant'})
  }
  return true
 }
 if(!rack)return false
 const one=s=>rack.querySelector(s)
 const proxy=one('.drawerJump')
 function jump(n){proxy.dataset.id=n;proxy.click()}
 if(event.type==='change'&&t.matches('.drawerChoice')){jump(+t.value*6);return true}
 if(event.type==='click'&&t.matches('.drawerPin')){
  const row=one('.entry.selected')
  if(!row)return true
  if(rack.dataset.pinned===row.dataset.id)delete rack.dataset.pinned
  else rack.dataset.pinned=row.dataset.id
  const back=one('.drawerReturn')
  back.dataset.id=row.dataset.id
  back.textContent='Return to '+row.dataset.address
  syncDrawer(rack.closest('.proof'))
  return true
 }
 if(event.type==='click'&&t.matches('[data-more-matches]')){
  const list=one('.drawerFind')
  list.dataset.offset=t.dataset.moreMatches
  list.dispatchEvent(new Event('input',{bubbles:true}))
  one('.drawerResults button')?.focus()
  return true
 }
 if(!t.matches('.drawerFind'))return false
 const results=one('.drawerResults'),query=t.value.trim().toLowerCase()
 if(event.type==='keydown'){
  if(event.key==='Enter'||event.key==='ArrowDown'){
   event.preventDefault()
   const first=results.querySelector('button')
   if(event.key==='Enter')first?.click()
   else first?.focus()
  }else if(event.key==='Escape'&&t.value){
   event.preventDefault()
   t.value=''
   results.replaceChildren()
  }
  return true
 }
 if(event.type!=='input')return false
 results.replaceChildren()
 if(!query)return true
 const addr=query.match(/^0*(\d+)[\s·.\-/]*([ab][1-3])$/)
 const offset=Number(t.dataset.offset)||0
 delete t.dataset.offset
 const phrase=query.replace(/\s+/g,' ')
 const matches=[]
 for(const sheet of rack.querySelectorAll('template')){
  for(const row of sheet.content.querySelectorAll('.entry')){
   const mountAddress=row.dataset.address
   const haystack=[mountAddress,row.querySelector('.rName').textContent,row.querySelector('.rMeta').textContent,row.dataset.note].join(' ').toLowerCase()
   if(addr?mountAddress===addr[1].padStart(2,'0')+' · '+addr[2].toUpperCase():haystack.replace(/\s+/g,' ').includes(phrase))matches.push(row)
  }
 }
 const tally=document.createElement('span')
 tally.textContent=matches.length?matches.length+(matches.length===1?' match':' matches')+(matches.length>6?' · '+(offset+1)+'–'+Math.min(offset+6,matches.length):''):'No match. Try a name or an address like 01 A1.'
 results.append(tally)
 for(const row of matches.slice(offset,offset+6)){
  const b=document.createElement('button')
  b.dataset.act='entry';b.dataset.id=row.dataset.id
  b.textContent=row.dataset.address+'   '+row.querySelector('.rName').textContent+' · '+row.querySelector('.rMeta').textContent
  results.append(b)
 }
 if(matches.length>6){
  const next=document.createElement('button')
  next.dataset.moreMatches=offset+6<matches.length?offset+6:0
  next.textContent=next.dataset.moreMatches==='0'?'First matches':'More matches →'
  results.append(next)
 }
 return true
}
for(const event of ['input','change','click','keydown'])document.addEventListener(event,drawerEvent)

const nightRegister=(()=>{
 const slugs=['velvet','archive','daylight'],labels=['Velvet','Archive','Daylight']
 const tag=s=>'cabinet~'+slugs[s.preset]+'~'+s.amount
 const address=s=>'lesson/'+tag(s).replaceAll('~','/')
 const code=i=>pad(Math.floor(i/6))+' · '+lessonPlates.address(i%6)
 const variants=new Map()
 function structure(key){
  if(typeof key!=='string'||!key.startsWith('cabinet~'))return
  if(variants.has(key))return variants.get(key)
  const [,slug,n]=key.split('~'),preset=slugs.indexOf(slug),amount=Number(n)
  const drawer={preset,amount}
  if(preset<0||!Number.isInteger(amount)||amount<12||amount>100||tag(drawer)!==key)return
  const base=item('cabinet'),lining=labels[preset]
  const name=base.name+' · '+lining+' '+amount+'%'
  const rule='Keep six positions per drawer. Mark each record with its drawer number, row A or B and column 1 to 3. Use the '+lining+' lining. Dim only neighboring images to '+amount+'%. Keep addresses, labels, selection and focus fully visible.'
  const result={...base,drawer:{...drawer,lining},name,rule}
  variants.set(key,result)
  return result
 }
 function fromPath(path){
  if(!path.startsWith('lesson/cabinet/')||path.includes('~'))return null
  const [,,lining,n,key,...extra]=path.split('/')
  const drawer=structure('cabinet~'+lining+'~'+n)?.drawer
  if(!drawer||extra.length||(key!==undefined&&!item(key)?.image))return null
  return {...drawer,work:key}
 }
 function rack(records,selected,mix,scenario){
  const count=records.length,pages=Math.max(1,Math.ceil(count/6)),at=Math.floor(selected/6)
  const pagesList=Array.from({length:pages},(_,j)=>[j,'Drawer '+pad(j)+' / '+String(pages).padStart(2,'0')])
  const mounts=html(pagesList,([j])=>'<template>'+mount(j,false)+'</template>')
  function mount(j,live){
   return Array.from({length:6},(_,offset)=>{
    const i=j*6+offset,record=records[i]
    if(!record)return '<div class="drawerVacant"><span>'+e(lessonPlates.address(offset))+'</span>Empty</div>'
    const [name,meta,note,obj]=record,active=live&&i===selected
    const art=specimenArt(i,mix,obj,'mini',[name,meta].filter(Boolean).join(' · '),scenario)
    const plate=`<span class="drawerSlip"><span class="num">${lessonPlates.address(offset)}</span><span class="rName">${e(name)}</span><span class="rMeta">${e(meta||'Details pending')}</span></span>`
    return btn('entry',art+plate,'entry'+(active?' selected':''),i,code(i)+' · '+name+' · '+(meta||'Details pending'),
     `aria-pressed="${active}" tabindex="${active?0:-1}" data-address="${code(i)}" data-note="${e([note,obj?.family,obj?.place].filter(Boolean).join(' '))}"`)
   }).join('')
  }
  const nav=(label,cls,step,symbol)=>{
   const dest=at*6+step
   return btn('entry',symbol,cls,dest<0||dest>=count?0:dest,label,dest<0||dest>=count?'disabled':'')
  }
  return `<section class="drawerRack" aria-label="Drawers" data-page="${at}" data-count="${count}">
   <div class="drawerTools">
    <div class="drawerNav">${nav('Previous drawer','drawerPrev',-6,'←')}<select class="drawerChoice" aria-label="Go to drawer" ${pages<2?'disabled':''}>${options(pagesList,at)}</select>${nav('Next drawer','drawerNext',6,'→')}</div>
    <input class="drawerFind" type="search" placeholder="Find a name or 01 A1" aria-label="Search by name, detail or address" autocomplete="off" ${count?'':'disabled'}>
   </div>
   <div class="drawerResults" aria-live="polite"></div>
   <div class="drawerFrame"><div class="rows" role="group" aria-label="Six positions. Use arrow keys to select.">${mount(at,true)}</div><span class="drawerPull"></span></div>
   <div class="drawerMemory"><button class="drawerPin" aria-pressed="false" ${count?'':'disabled'}>Pin this</button>
    <button class="drawerReturn" data-act="entry" hidden></button>
    ${count?'<button class="drawerRead">Details ↓</button>':''}<span>${count} record${count===1?'':'s'}</span></div>
   <button data-act="entry" class="drawerJump" hidden></button>${mounts}
  </section>`
 }
 // The study samples have independent selections. The second preview uses the working project.
 let state,medium,source,last
 const archive={title:'Night Archive',subtitle:'Cleveland Museum of Art · CC0',records:works.map(w=>[
  w.name,w.date+' · '+w.accession,[w.artist||w.place,w.technique,w.credit].filter(Boolean).join(' · '),w
 ])}
 const collection=()=>source==='Museum register'?archive:cases[source]
 const focusBySource=new Map()
 const demoMix=()=>['cabinet','cabinet',tag(state)]
 const current=()=>focusBySource.get(source)||0
 function mix(){
  const m=S.mix.slice()
  m[2]=tag(state)
  return m
 }
 const chip=(key,text,cls='')=>'<button class="'+cls+'" data-cabinet="'+key+'">'+text+'</button>'
 function setup(m,l,control){
  source='Museum register';medium=m;last=''
  focusBySource.clear()
  return `<section class="nightRoom inkEdition">
   <div class="inkHead"><div><small>Museum After Hours · Working collection</small><h2 id="nightTitle" tabindex="-1">Open the night register</h2></div>
    <div class="line">${chip('link',icon('copy')+' Copy design link','outline')}${chip('save','Download color index','black')}</div>
   </div>
   <div class="nightControls">
    <div class="inkLayers" role="group" aria-label="Sample collection">${chip('museum',works.length+' museum works')}${chip('survey','200 field records')}</div>
    <div class="inkLayers" role="group" aria-label="Drawer lining">${html(slugs,(k,i)=>chip(k,labels[i]))}</div>
    <label for="nightLight">Nearby light <input type="range" id="nightLight" min="12" max="100"><output for="nightLight" id="nightAmount"></output></label>
   </div>
   <div id="nightDesk"></div>
   <div id="nightPaths"></div>
   <div class="nightNotes"><p id="nightSource"></p><p>Pin one entry to find it again. Use the arrow keys to move between mounts and Page Up or Page Down to change drawers.</p></div>
  </section>
  <section class="inkPractice">
   <div class="inkHead"><div><small>Transfer the structure</small><h2>Light your own collection</h2></div>
    <div class="studyMedia">${html(Object.keys(mediumNames),k=>control('apply',mediumNames[k],'data-medium="'+k+'" aria-pressed="'+(medium===k)+'"'))}</div></div>
   <div class="inkBoard"><div class="stage" id="cabinetProject"></div>
   <div class="inkConsole"><h3 id="drawerName"></h3><p id="studyUse">${e(l.apply[medium])}</p>
   ${btn('edit',icon('edit')+' Edit content','outline','','','id="cabinetEdit"')}
   <p>The lining and light apply to the mounts. Type, project colors and materials stay independent. The print register keeps full notes and addresses.</p>
   <p class="studyReplace" id="drawerReplace"></p>
   <div class="line">${control('ingredient','Use in Mixer '+icon('arrow'),'','black')}${btn('brief','Get brief','outline','register')}</div>
   </div></div></section>`
 }
 // The portable index contains colors and object links. The web images stay in the collection.
 function colorIndex(){
  const sheets=Array.from({length:Math.ceil(works.length/24)},(_,page)=>{
   const first=page*24,last=Math.min(works.length,first+24)-1
   const cards=html(works.slice(first,last+1),(w,j)=>{
    const label=code(first+j),url=publicLink('#'+address(state)+'/'+w.key)
    const caption=[w.name,w.date,w.artist||w.place,w.technique,w.credit].filter(Boolean).join(' · ')
    return `<article><a class="record" href="${e(url)}" title="${e(caption)}">
     <b>${label} ↗</b><span>${html(w.colors,c=>'<i title="'+c+'" style="background:'+c+'"></i>')}</span>
     <strong>${e(w.name)}</strong></a><a class="src" href="${e(w.url)}">${e(w.accession)} ↗</a>
     <details><summary>Credits &amp; colors</summary>${e(caption)}<p>${w.colors.join(' ')}</p></details></article>`
   })
   return `<section><header><h2>Night Archive</h2><b>${code(first)} — ${code(last)}</b></header>
    <main>${cards}</main><footer>Cleveland Museum of Art · CC0 &nbsp; / &nbsp; Colors sampled from digital images · Design Style Library &nbsp; / &nbsp; Sheet ${pad(page)}</footer></section>`
  }).join('')
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
   <title>Night Archive · Color index</title>
   <style>
   *{box-sizing:border-box}body{background:#faf6ec;color:#222019;font:15px/1.4 Georgia,serif;margin:0 auto;max-width:1460px;padding:3vw}
   aside{max-width:74ch;font:16px/1.5 system-ui}h1{font-size:2.4em;font-weight:400;margin:0 0 .4em}
   header,footer{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding:12px 0;border-block:1px solid #696355}
   section{margin:32px auto}header,footer,article b,.src,details{font:13px/1.36 monospace}
   h2{font:400 26px Georgia;margin:0}main{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:14px;padding:12px 0}
   article{min-width:0;overflow-wrap:anywhere;border-top:1px solid #968979;padding:7px 0}
   a{display:block;color:inherit;text-decoration:none}a:hover strong,.src:hover{text-decoration:underline}
   span{display:flex;height:75px;margin:7px 0;print-color-adjust:exact}i{flex:1}strong{font-weight:500}
   .src,details{margin-top:7px}summary{cursor:pointer}
   @media screen and (max-width:1010px){main{grid-template-columns:repeat(3,minmax(0,1fr))}}
   @media screen and (max-width:530px){main{grid-template-columns:repeat(2,minmax(0,1fr))}}
   @page{size:A4 landscape;margin:9mm}
   @media print{body{background:white;padding:0;margin:0;font-size:9pt}aside,h1,details{display:none}
   section{break-after:page;margin:0}section:last-child{break-after:auto}h2{font-size:15pt}
   header,footer,article b,.src{font-size:8pt}header,footer{padding:1.5mm 0}
   main{gap:1.8mm 3mm;padding:2mm 0;grid-auto-rows:39mm}article{padding:1mm 0;overflow:hidden}
   span{height:13mm;margin:1mm 0}strong{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;line-height:1.12}
   .src{margin-top:1mm}}
   </style><body><h1>${works.length} works in color</h1><aside>Find a work by name with your browser’s search. Select a palette to reopen the drawer in the library, or an accession number for the museum record. Open credits for the full title and hex values. Colors include backgrounds. Addresses reflect this edition’s order. Print A4 landscape with backgrounds for a compact index.</aside>${sheets}</body></html>`
 }
 // Each stripe holds one high-chroma swatch from each of the six works in a drawer.
 function colorRail(){
  const total=Math.ceil(works.length/6)
  const drawers=Array.from({length:total},(_,n)=>works.slice(n*6,n*6+6))
  function bright(w){
   const scores=w.colors.map(c=>Math.hypot(...colorSpace(c).slice(1)))
   return w.colors[scores.indexOf(Math.max(...scores))]
  }
  const stripe=objects=>'<span>'+html(objects,w=>'<i style="background:'+bright(w)+'"></i>')+'</span>'
  $('#nightDesk .pBody').insertAdjacentHTML('beforebegin',`<div class="colorRail">
   <div><label for="railScan">Scan ${total} drawers by color</label><output id="railCode" for="railScan"></output>${chip('random',icon('dice')+' Surprise me')}</div>
   <div class="railTrack"><div class="railChips" aria-hidden="true">${html(drawers,stripe)}</div><input id="railScan" type="range" min="1" max="${total}" aria-label="Scan drawers by color" aria-describedby="nightSource"></div>
  </div>`)
  const scan=$('#railScan')
  scan.addEventListener('input',()=>moveRail(scan.valueAsNumber))
  scan.addEventListener('change',()=>choose((scan.valueAsNumber-1)*6,true,false))
 }
 function moveRail(n){
  const slider=$('#railScan')
  slider.value=n
  const text='Drawer '+pad(n-1)
  slider.setAttribute('aria-valuetext',text)
  $('#railCode').textContent=text
  $('.railTrack').style.setProperty('--position',((n-.5)/+slider.max)*100+'%')
 }
 function museumTools(){
  const slot=$('#nightPaths')
  slot.hidden=source!=='Museum register'
  if(slot.hidden)return
  const i=current(),w=works[i]
  moveRail(1+Math.floor(i/6))
  const seen=new Set([Math.floor(i/6)])
  const neighbors=nearestColors(w.colors,works).filter(other=>{
   const drawer=Math.floor(works.indexOf(other)/6)
   if(seen.has(drawer))return false
   seen.add(drawer);return true
  }).slice(0,4)
  slot.innerHTML=`<div class="nightSeed"><div class="nightStripe">${palette(w.colors)}</div>
   <div class="line">${btn('detail','Explore this work '+icon('out'),'outline',w.key)}${saveButton(w.key)}${chip('work','Copy work link','outline')}</div></div>
   <h3>Follow this palette</h3><div class="nightTrail">${html(neighbors,r=>
    `<button data-cabinet="visit" data-work="${r.key}" title="${e(r.name)}">${artView(r)}<span><b>${code(works.indexOf(r))}</b>${e(r.name)}</span></button>`
   )}</div>`
 }
 function sample(){
  $('#nightDesk').innerHTML=proof(demoMix(),'w',current(),collection(),source)
  if(source==='Museum register')colorRail()
  museumTools()
  $('[data-cabinet=save]').textContent=source==='Museum register'?'Download color index':'Save working HTML'
  $('#nightSource').textContent=source==='Museum register'?'Each stripe shows one vivid swatch per work in drawer order. The color index links all the palettes to their works. Samples include backgrounds.':'Fictional survey · 20 stations, 10 visits each. Try finding 34 A2 or Visit 10.'
  for(const key of ['survey','museum'])$('[data-cabinet='+key+']').setAttribute('aria-pressed',String(key===(source==='Museum register'?'museum':'survey')))
 }
 function renderProject(){
  const recipe=mix(),bad=parts.missing(recipe)
  $('#cabinetProject').innerHTML=bad?route('mixer','Repair missing parts in Mixer','outline'):proof(recipe,medium)
  $('#drawerReplace').textContent=bad?'Repair your mix first.':'Replace '+parts.sourceName(S.mix[2],2)+' and lock the structure. The sample collection stays here.'
  $('[data-study=ingredient]').disabled=bad
  $('[data-act=brief][data-id=register]').disabled=bad
 }
 function refresh(next,force=false){
  state=next
  const signature=tag(next)
  if(!force&&last===signature)return
  if(last&&last!==signature)history.replaceState({},'',signature==='cabinet~velvet~43'?'#lesson/cabinet':'#'+address(next))
  $('#nightLight').value=state.amount
  $('#nightAmount').textContent=state.amount+'%'
  $('#drawerName').textContent=structure(signature).name
  for(const [i,k] of slugs.entries())$('[data-cabinet='+k+']').setAttribute('aria-pressed',String(i===state.preset))
  if(!last){
   if(next.work)focusBySource.set(source,works.indexOf(item(next.work)))
   sample()
  }
  if(!last||force)renderProject()
  for(const el of $$('.lesson .drawerProof')){
   el.dataset.lining=slugs[state.preset]
   el.style.setProperty('--nearby',state.amount/100)
  }
  last=signature
 }
 function choose(i,isDemo,focus=true){
  if(isDemo)focusBySource.set(source,i)
  else {S.selected=i;persist()}
  const parent=$(isDemo?'#nightDesk':'#cabinetProject')
  selectMount(parent,i,isDemo?demoMix():mix(),isDemo?'w':medium,isDemo?collection():project(),isDemo?source:S.case,focus)
  if(isDemo)museumTools()
 }
 function selectMount(parent,i,recipe,m,p,scenario,focus=true){
  const lead=$('.lead',parent)
  if(!lead||!p.records[i])return
  lead.outerHTML=proofLead(recipe,m,i,p.records,scenario)
  $('.pHead b',parent).textContent=pad(i)+' / '+p.records.length
  const next=$('.pNext',parent)
  if(next)next.dataset.id=(i+1)%p.records.length
  const search=$('.drawerFind',parent)
  search.value=''
  $('.drawerResults',parent).replaceChildren()
  revealRecord(parent,focus)
  if(focus)$('.entry.selected',parent)?.focus({preventScroll:true})
 }
 function jump(){
  $('#nightTitle').focus({preventScroll:true})
  $('.nightRoom').scrollIntoView({block:'start'})
 }
 async function action(button,paint){
  const key=button.dataset.cabinet,preset=slugs.indexOf(key)
  if(preset>=0){state.preset=preset;paint()}
  if(key==='survey'||key==='museum'){source=key==='museum'?'Museum register':'Field survey · 200';sample()}
  if(key==='jump')jump()
  if(key==='link')copy(publicLink('#'+address(state)))
  if(key==='work')copy(publicLink('#'+address(state)+'/'+works[current()].key))
  if(key==='random'){
   const pool=works.filter((_,i)=>Math.floor(i/6)!==Math.floor(current()/6))
   choose(works.indexOf(pool[Math.floor(Math.random()*pool.length)]),true,false)
  }
  if(key==='visit')choose(works.indexOf(item(button.dataset.work)),true)
  if(key==='save'){
   if(source==='Museum register')return download('design-style-library-night-index.html',colorIndex(),'text/html')
   try{
    button.disabled=true
    await exportPrototype(demoMix(),'w',{scenario:source,p:cases[source],selected:current()})
    toast('Register exported')
   }catch(err){toast(err.message)}finally{button.disabled=false}
  }
 }
 function apply(m){medium=m;renderProject();$('#cabinetProject').scrollTop=0}
 return {setup,refresh,jump,apply,choose,selectMount,mix,action,medium:()=>medium,tag,structure,address,fromPath,code,rack}
})()
