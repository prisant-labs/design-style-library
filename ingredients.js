/* One working recipe. The original three keys keep their order. An optional
   fourth key supplies color independently of the material. */
const parts=(()=>{
 const roles=['typography','material','structure','palette']
 const rolesFor=mix=>roles.slice(0,mix.length)
 const label=(i,mix=S.mix)=>i===3?'Palette':i===1&&mix.length===4?'Material':roleNames[i]
 const normalize=raw=>{
  const keys=Array.isArray(raw)?raw:[]
  return roles.slice(0,keys.length>3?4:3).map((_,i)=>typeof keys[i]==='string'?keys[i]:'')
 }
 function valid(key,i){
  const g=mixItem(key)
  return !!g&&!g.group&&(!g.edition||i===1)&&(!(g.program||g.drawer)||i===2)&&(!g.image||i===1||i===3)
 }
 const missing=mix=>mix.some((key,i)=>!valid(key,i))
 const sourceName=(key,i)=>valid(key,i)?allName(key):'Missing '+label(i).toLowerCase()
 const compactName=g=>g.image&&g.name.length>48?g.family+' · '+g.accession:g.name
 function previewTitle(g){
  if(compactName(g)===g.name)return '<h2>'+e(g.name)+'</h2>'
  return '<h2>'+e(compactName(g))+'</h2><details><summary>Full title</summary><p>'+e(g.name)+'</p></details>'
 }
 const paletteKey=mix=>mix[3]||mix[1]
 const partKey=(mix,i)=>i===3?paletteKey(mix):mix[i]
 const fonts={DM:'DM Sans',Space:'Space Grotesk',DMMono:'DM Mono',Bodoni:'Bodoni Moda',Georgia:'Georgia',Caveat:'Caveat',Barlow:'Barlow Condensed',Grenze:'Grenze Gotisch'}
 function family(id){
  const serif=['Georgia','Grenze','Bodoni'].includes(id)
  const fallback=serif?'serif':id==='Caveat'?'cursive':id==='DMMono'?'monospace':'sans-serif'
  return '"'+fonts[id]+'", '+fallback
 }
 // Keep unknown source keys available for explicit repair, never render them as art.
 S.mix=normalize(S.mix)
 S.mixes=Array.isArray(S.mixes)?S.mixes.map(normalize):[]
 S.mixLocks=S.mixes.map((mix,i)=>mix.map((_,j)=>S.mixLocks?.[i]?.[j]===true))
 S.locks=S.mix.map((_,i)=>S.locks?.[i]===true)
 let proposal=null
 const past=[],future=[]
 const capture=()=>({mix:S.mix.slice(),locks:S.locks.slice()})
 function update(mix,locks=mix.map(()=>false)){
  if(S.mix.length===mix.length&&mix.every((k,i)=>k===S.mix[i]&&locks[i]===S.locks[i]))return
  past.push(capture())
  if(past.length>30)past.shift()
  future.length=0
  S.mix=mix.slice()
  S.locks=mix.map((_,i)=>!!locks[i])
 }
 function assign(i,key,held){
  const {mix,locks}=capture()
  mix[i]=key;locks[i]=held
  update(mix,locks)
 }
 function restore(undo){
  const from=undo?past:future,to=undo?future:past
  if(!from.length)return
  to.push(capture())
  Object.assign(S,from.pop())
  persist();draw()
  const name=undo?'undo':'redo'
  const b=$('[data-act='+name+']',content)
  ;(b&&!b.disabled?b:$('[data-act='+(undo?'redo':'undo')+']',content))?.focus({preventScroll:true})
  toast(undo?'Previous ingredients restored':'Ingredients reapplied')
 }
 function history(){
  return `<div class="partHistory">${btn('undo',icon('back')+' Undo','text','','Undo ingredient change',past.length?'':'disabled')}${btn('redo','Redo '+icon('arrow'),'text','','Redo ingredient change',future.length?'':'disabled')}</div>`
 }
 // Show the four applied colors after the same ink correction as the proof.
 // Museum objects also retain their original samples on their own record.
 const swatches=new Map()
 function applied(g){
  if(!swatches.has(g)){
   const t=tokens(['news',g.edition?inkPress.tag(g.edition):g.key,'map'])
   swatches.set(g,{...t,ratio:contrast(t.paper,t.ink),colors:[t.paper,t.ink,t.accent,t.secondary]})
  }
  return swatches.get(g)
 }
 const bands=g=>'<span class="partBands">'+html(applied(g).colors,c=>'<i style="background:'+c+'"></i>')+'</span>'
 function colorSample(g){
  const t=applied(g)
  const type=valid(S.mix[0],0)?fontName(item(S.mix[0])):'DM'
  return `<span class="partColorSample">
   <span style="background:${t.paper};color:${t.ink};font-family:${type}">Aa</span>
   <span style="background:${t.accent};color:${t.marked}"><b>01</b></span>
   ${bands(g)}</span>`
 }
 function paletteFilter(){
  const fields=[['all','All palettes'],['light','Light paper'],['dark','Dark paper'],['strong','Text contrast ≥ 7'],['near','Like current palette']]
  return `<select id="paletteFilter" aria-label="Palette filter">${options(fields.filter(([k])=>k!=='near'||!missing(S.mix)),catalog.filter)}</select>`
 }
 function paletteList(all){
  const filter=catalog.filter
  if(filter==='near'){
   const points=all.map(applied)
   const scores=paletteDistances(applied(mixItem(paletteKey(S.mix))).colors,points)
   return all.sort((a,b)=>scores.get(applied(a))-scores.get(applied(b)))
  }
  if(filter==='strong')return all.filter(g=>applied(g).ratio>=7)
  if(filter==='dark'||filter==='light')return all.filter(g=>(lum(applied(g).paper)<.18)===(filter==='dark'))
  return all
 }
 function colorGroup(g){
  const {paper,accent}=applied(g)
  return [lum(paper)<.18,...rgb(accent).map(v=>Math.floor(v/64))].join()
 }
 document.addEventListener('change',ev=>{
  if(ev.target.id!=='paletteFilter')return
  catalog.filter=ev.target.value
  choices(catalog.query)
 })
 const picture=g=>g.edition?'<span class="partPhoto">'+inkPress.imprint(g.edition,0)+'</span>':'<img class="partPhoto" alt="" src="'+e(g.image||'assets/covers/'+g.key+'.webp')+'">'
 const descriptions=['Type','Surface','Layout','Colors']
 const layoutIcon={
  panorama:'M3 4h26v11H3zM3 19h7v2H3zM13 19h7v2h-7zM23 19h6v2h-6z',
  folio:'M3 3h7v18H3zM14 3h15v14H14zM14 20h9v1h-9z',
  strips:'M2 6h8v12H2zM12 6h8v12h-8zM22 6h8v12h-8z',
  seal:'M16 2a8 8 0 1 1-.01 0zM9 20h14v2H9z',
  drawer:'M3 3h12v8H3zM17 3h12v8H17zM3 13h12v8H3zM17 13h12v8H17z',
  poster:'M3 2h18v20H3zM23 2h6v6h-6zM23 10h6v12h-6z',
  route:'M4 3h5v5H4zM4 10h5v5H4zM4 17h5v5H4zM6 6h1v13H6zM13 3h16v19H13z',
  columns:'M3 2h26v5H3zM3 9h7v13H3zM12 9h8v13h-8zM22 9h7v13h-7z',
  frame:'M2 2h28v20H2zM4 4v16h24V4zM7 7h18v10H7z',
  blocks:'M2 3h18v10H2zM22 3h8v10h-8zM2 15h7v6H2zM11 15h19v6H11z',
  plate:'M10 4h12v16H10zM2 7h6v2H2zM24 15h6v2h-6z',
  gallery:'M2 6h5v12H2zM9 3h14v18H9zM25 6h5v12h-5z',
  stage:'M3 2h26v4H3zM3 8h26v14H3z',
  shell:'M3 4h20v2H3zM3 9h16v2H3zM3 14h25v2H3zM3 19h6v2H3z',
  console:'M3 3h8v18H3zM13 3h16v8H13zM13 13h7v8h-7zM22 13h7v8h-7z'
 }
 function swatch(g,i){
  if(i===0)return '<span class="partType" style="font-family:'+fontName(g)+'">Aa</span>'
  if(i===1)return picture(g)
  if(i===3)return bands(g)
  return `<svg class="partLayout" viewBox="0 0 32 24" aria-hidden="true"><path fill="currentColor" d="${layoutIcon[g.layout]}"/></svg>`
 }
 // Two already-supported palette keys keep the choice portable through undo and export.
 // This reading is specific to the silk velvet in the Warp Ikat study.
 const textileKey='cma-164667',guideKey='ikat'
 function textile(key){
  if(key!==textileKey&&key!==guideKey)return null
  const work=item(textileKey),guide=item(guideKey)
  if(!work?.image||work.license!=='CC0'||guide?.art?.work!==textileKey)return null
  if(![work.colors,guide.palette].every(colors=>Array.isArray(colors)&&colors.length>=4&&colors.every(c=>/^#[0-9a-f]{6}$/i.test(c))))return null
  return {work,guide,name:key===textileKey?'Dark ground':'Light ground'}
 }
 function colorReading(key){
  const reading=textile(key)
  return reading?reading.name+' · Warp Ikat. Colors arranged from the digital image for this design. They do not identify the original dyes.':''
 }
 function visitTextile(key){
  if(!textile(key))return
  if(current===textileKey&&location.hash!=='#style/'+textileKey&&!paging.linkWork(textileKey)){
   window.history.pushState(workVisit(textileKey),'','#style/'+textileKey)
  }
  if(location.hash!=='#style/'+key)window.history.pushState(page==='mixer'?{textileReturn:true}:{},'','#style/'+key)
  showDetail(key)
 }
 function paletteStudy(g){
  const {work,guide}=textile(g.key)
  const source='#style/'+g.key+profiles.fragment(g.key)
  const locked=S.locks[3]||S.mix.length===3&&S.locks[1]
  const options=html([work,guide],choice=>{
   const t=tokens([...S.mix.slice(0,3),choice.key])
   const sample=`<span aria-hidden="true" style="background:${t.paper};color:${t.ink}">Aa<i style="background:${t.accent};color:${t.marked}">01</i></span>`
   return btn('textileTone',sample+'<b>'+textile(choice.key).name+'</b>','textileChoice',choice.key,textile(choice.key).name,'aria-pressed="false"')
  })
  proposal={origin:g.key,fromBorrow:document.activeElement?.dataset.act==='borrow',source,scroll:modal.scrollTop,i:3,held:true,mix:S.mix.slice(0,3)}
  current=null
  show('Try a palette',`<div class="partLab textileLab">
   <section class="partPlan">
    <div class="partFrom">${picture(work)}<div><small>${e(guide.name)} · ${e(work.date)}</small><h2>${e(work.name)}</h2></div></div>
    <p>Compare two backgrounds sampled from this photo. Actual dyes may differ.</p>
    <div class="textileTones" role="group" aria-label="Choose a palette">${options}</div>
    <div class="textileValues" aria-live="polite" aria-atomic="true"></div>
    <p class="partWarning" hidden>The accent is close to the paper color. Keep a border or label on selected items.</p>
    <p>Only the palette changes. Images and fixed details keep their colors.</p>
    <div class="line">${btn('usePart',icon('lock')+'Apply palette','black grow')}${btn('backPart',g.image?'Back to work':'Back to guide','outline')}</div>
    <small>${locked?'Replaces locked colors in Mixer.':'Opens Mixer.'} You can undo this change.</small>
    <small>${external(work.url,'Cleveland Museum of Art · '+work.accession)} · ${e(work.credit)} · CC0</small>
   </section>
   <section class="partStage"><div class="between"><strong id="partCaption" aria-live="polite"></strong>${btn('contrastPart','','outline')}</div><div id="partProof"></div></section>
  </div>`,'wide partWindow')
  const image=$('.textileLab .partPhoto',modal)
  const unavailable=()=>{
   const notice=document.createElement('small')
   notice.setAttribute('role','status')
   notice.textContent='Photo unavailable. Preview uses the saved colors.'
   image.replaceWith(notice)
  }
  if(image.complete&&!image.naturalWidth)unavailable()
  else image.addEventListener('error',unavailable,{once:true})
  textileTone(g.key)
 }
 function textileTone(key){
  if(!textile(key)||!proposal?.origin||!$('.textileLab',modal))return
  proposal.g=item(key)
  proposal.mix[3]=key
  const t=tokens(proposal.mix)
  $('[data-act=usePart]',modal).innerHTML=icon('lock')+'Lock '+textile(key).name
  for(const button of $$('.textileChoice',modal))button.setAttribute('aria-pressed',String(button.dataset.id===key))
  $('.textileValues',modal).innerHTML=html([['Paper',t.paper],['Ink',t.ink],['Accent',t.accent],['Detail',t.secondary]],([name,color])=>
   `<span><i style="background:${color}"></i>${name}<b>${e(color)}</b></span>`)
  $('.partWarning',modal).hidden=contrast(t.paper,t.accent)>=1.4
  preview()
 }
 $('#modal').addEventListener('cancel',ev=>{
  if(!modal.open||!$('.textileLab',modal))return
  ev.preventDefault()
  back()
 })
 function tray(g){
  if(missing(S.mix))return '<div class="partTray">'+route('mixer','Repair your mix to borrow an ingredient '+icon('arrow'),'text')+'</div>'
  const choices=g.image?[3]:[0,1,3,2]
  return `<section class="partTray"><strong>Borrow one part</strong><small>Preview on your project</small>
   <div class="partChoices">${html(choices,i=>btn('audition',swatch(g,i)+'<span>'+(i===3&&textile(g.key)?'Palettes':g.image?'Colors only':i===1&&S.mix.length===3?'Surface + color':descriptions[i])+'</span>','partTile',g.key+'|'+i,(i===3&&textile(g.key)?'Try two palettes':'Preview '+label(i))+' from '+g.name))}</div>
   ${textile(g.key)?'<p class="textileHint">Try two palettes from this silk velvet on your own project. Only the colors change.</p>':''}</section>`
 }
 // Browse what will actually change. The first page of an unfiltered search
 // leads with different type pairs, layouts or surfaces.
 let catalog
 function descriptor(g,i){
  if(i===0)return fonts[fontName(g)]+' · '+g.family
  if(i===2)return layoutNames[g.layout]+' · '+cap(den[g.density])
  if(i===3)return (lum(applied(g).paper)<.18?'Dark':'Light')+' paper · '+applied(g).ratio.toFixed(1)+':1 text'
  if(g.image)return [g.family,g.date].join(' · ')
  return g.materials.join(' · ')
 }
 function distinct(list,i){
  const seen=new Set(),first=[],rest=[]
  for(const g of list){
   const group=i===0?fontName(g):i===1?skin(g):i===2?g.layout:colorGroup(g)
   ;(seen.has(group)?rest:first).push(g)
   seen.add(group)
  }
  return [...first,...rest]
 }
 function choose(i,restore=false){
  current=null
  mixPick=+i
  if(!restore)catalog={i:+i,scope:'guides',filter:'all',query:'',limit:40}
  show('Choose '+label(+i).toLowerCase(),`<div class="partSearch">${search('Search styles and ingredients…')}${+i===3?paletteFilter():''}<div id="partScopes" class="line"></div></div><div id="choices"></div>`,'wide partChooser')
  const input=$('#query',modal)
  input.value=catalog.query
  choices(input.value,restore)
  input.focus({preventScroll:true})
 }
 function choices(query,keep=false){
  const {i,scope}=catalog
  if(!keep)catalog.limit=40
  catalog.query=query
  const color=i===3||i===1
  const scopes=[['guides','Guides'],...(color?[['museum','Museum works']]:[]),['saved','Saved']]
  $('#partScopes').innerHTML=html(scopes,([k,t])=>btn('partScope',t,'text',k,'','aria-pressed="'+(k===scope)+'"'))
  const q=fmt(query)
  const also=g=>q&&fmt(descriptor(g,i)+' '+(i===3?applied(g).colors:inks(g)).join(' ')).includes(q)
  const styles=scope==='museum'?[]:uniq([...rank(query).map(x=>x.g),...guides.filter(also)])
  const art=!color||scope==='guides'?[]:uniq([...queryCollection(works,query),...works.filter(also)])
  const found=[...styles,...art].filter(g=>scope!=='saved'||saved(g.key))
  const all=i===3?paletteList(found):found
  catalog.list=!q&&catalog.filter!=='near'&&(scope==='guides'||i===3)?distinct(all,i):all
  const samples=catalog.list.slice(0,catalog.limit)
  const title=project().title||'Your title'
  const note=missing(S.mix)?'Choose a replacement for the missing part.':i===3?'Paper, ink, accent and secondary color. The ratio compares ink to paper before textures.':i===0?'Your title in each display face. Open a sample to see the full design.':'Open a sample to preview it with your other ingredients.'
  const count=scope==='saved'?'No saved items match this role. Try Guides.':'No matches. Try a broader search.'
  const option=g=>{
    const sample=i===0?`<span class="partSpecimen" style="font-family:${fontName(g)}"><span>${e(title)}</span></span>`:i===3?colorSample(g):swatch(g,i)
    const badge=partKey(S.mix,i)===g.key?'<span class="partInUse">Current</span>':''
    const byline=i===1?'':picture(g)
    return btn('ingredient',sample+'<span class="partByline">'+byline+'<span><strong>'+e(g.name)+'</strong><small>'+e(descriptor(g,i))+'</small></span></span>'+badge,'partOption',g.key,'','title="'+e(g.name)+'"')
  }
  const host=$('#choices',modal)
  host.innerHTML='<div class="between partNote"><p>'+e(all.length?note:count)+'</p><small role="status">'+samples.length+' of '+all.length+'</small></div>'+
   '<div class="partShelf">'+html(samples,option)+'</div>'
  const shelf=$('.partShelf',host)
  paging.mount(host,shelf,catalog.list.length,samples.length,40,btn('partMore','Show more','outline'),(from,to)=>{
   catalog.limit=to
   $('.partNote small',host).textContent=to+' of '+all.length
   shelf.insertAdjacentHTML('beforeend',html(catalog.list.slice(from,to),option))
   return shelf.children[from]
  })
 }
 function cycle(delta){
  const {g,i}=proposal
  const list=catalog.list,position=list.indexOf(g)
  const next=list[(position+delta+list.length)%list.length]
  catalog.limit=Math.max(catalog.limit,list.indexOf(next)+1)
  const scroll=proposal.scroll
  audition(next.key+'|'+i,true)
  proposal.scroll=scroll
  $('[data-act='+(delta<0?'prevPart':'nextPart')+']',modal).focus({preventScroll:true})
 }
 function dock(){
  const thumbs=html(S.mix,(key,i)=>swatch(mixItem(key),i))
  return `<div class="partDock">${btn('jumpParts','<span>'+thumbs+'</span> Edit parts '+icon('down'),'text')}${btn('quickExport','Export '+icon('download'),'outline','mix')}</div>`
 }
 function jump(selector){
  const node=$(selector,content)
  node.tabIndex=-1
  node.focus({preventScroll:true})
  node.scrollIntoView({block:'start',behavior:'instant'})
 }
 // A public recipe travels as validated keys and optional ink settings. Opening a link never
 // loads a stranger's content or modifies the reader's working mix.
 let shared=null
 const fragment=mix=>'#recipe/'+mix.join(',')
 function openCard(raw,navigate=false,inspect=''){
  cutaway.begin(inspect)
  const keys=raw.split(',',5)
  shared=(keys.length===3||keys.length===4)&&!missing(keys)?keys:null
  hide()
  if(navigate&&shared&&location.hash!==fragment(shared))window.history.pushState({},'',fragment(shared))
  queue=shared?uniq(shared.map(k=>item(mixItem(k).key))):[]
  page='recipe';draw();window.scrollTo(0,0)
  $('.sharedRecipe h1,.recipeError h1').focus({preventScroll:true})
 }
 function card(){
  document.title='Recipe card · '+siteName
  if(!shared)return `<section class="recipeError"><h1 tabindex="-1">This recipe is incomplete.</h1><p>Check the link for missing ingredients. Your mix is unchanged.</p>${route('mixer','Open your Mixer','black')}</section>`
  const rules=mixDescription(shared)
  const sources=html(shared,(key,i)=>{
   const g=mixItem(key)
   const info=i===3?'Independent color':descriptor(g,i)
   return `<article>${btn('detail',swatch(g,i)+'<span><small>'+e(label(i,shared))+'</small><strong>'+e(compactName(g))+'</strong><small>'+e(info)+'</small></span>'+icon('out'),'recipePart',g.key,'Open '+g.name)}<p>${e(rules[i])}</p></article>`
  })
  const media=html(Object.keys(mediumNames),m=>btn('medium',icon(mediumIcons[m])+mediumNames[m],S.medium===m?'on':'',m,'','aria-pressed="'+(S.medium===m)+'"'))
  if(cutaway.supports(shared))return cutaway.card(shared,media)
  return `<section class="sharedRecipe">
   <div class="title"><h1 tabindex="-1">Recipe card</h1><div class="line">
    ${btn('copyRecipe',icon('copy')+' Copy recipe link','outline')}
    ${btn('brief','Get brief','outline','recipe')}${btn('useRecipe','Open in Mixer '+icon('arrow'),'black')}</div></div>
   <p>The link shares the ingredients. This preview uses your own project. Opening in Mixer replaces the current ingredients and clears their locks.</p>
   <div class="recipeBench">
    <div class="recipeParts">${sources}</div>
    <div class="recipeDemo"><div class="between"><div class="seg media">${media}</div>
     ${ib('expand','expand','Enlarge this recipe','recipe')}</div>
     <div class="stage" data-proof="recipe">${proof(shared)}</div>
    </div>
   </div></section>`
 }
 function saveRecipe(){
  const index=S.mixes.findIndex(m=>m.length===S.mix.length&&m.every((key,i)=>key===S.mix[i]))
  if(index<0){
   S.mixes.unshift(S.mix.slice())
   S.mixLocks.unshift(S.locks.slice())
  }else S.mixLocks[index]=S.locks.slice()
  persist();header();saveFeedback('Mix and locks saved','Mix and locks added')
 }
 function preview(before=false){
  const {g,i,mix}=proposal
  const shown=before?S.mix:mix
  const mount=$('#partProof')
  mount.innerHTML=proof(shown)
  $('.viewport',mount).inert=true
  revealRecord(mount)
  const b=$('[data-act=contrastPart]',modal)
  b.setAttribute('aria-pressed',String(before))
  b.innerHTML=icon('compare')+(before?'Show change':'Show current')
  $('#partCaption').textContent=before?'Current mix':proposal.origin?textile(g.key).name:'With '+compactName(g)
 }
 function audition(arg,fromPicker=false){
  const [key,slot]=arg.split('|'),g=mixItem(key),i=Number(slot)
  if(!valid(key,i)||!roles[i]||missing(S.mix))return
  if(i===3&&!fromPicker&&textile(key))return paletteStudy(g)
  const mix=S.mix.slice()
  mix[i]=g.key
  const locked=S.locks[i]||(i===3&&S.mix.length===3&&S.locks[1])
  const unchanged=mix[i]===S.mix[i]
  const old=mixItem(partKey(S.mix,i))
  const z=tokens(mix),warning=contrast(z.paper,z.accent)<1.4
  const explain=[
   'Use the display and reading faces. Keep the current layout and surfaces.',
   mix.length===4?'Borrow the surface treatment. Your separate palette stays in place.':'Bring in the material and its colors together. Choose Colors for just the palette.',
   'Use the layout and its spacing. Type and surface stay in place.',
   'Keep the material and use a separate palette. Photographs and fixed details keep their original colors.'
  ]
  const held=!fromPicker||!!locked
  proposal={g,i,mix,fromPicker,held,scroll:modal.scrollTop}
  current=null
  show('Borrow one part',`<div class="partLab">
   <section class="partPlan">
    <div class="partFrom">${picture(g)}<div><small>From</small>${previewTitle(g)}</div></div>
    <div class="partChange"><small>${label(i,mix)}${locked?' · currently locked':''}</small>
     <div>${e(compactName(old))} ${icon('arrow')} <strong>${e(compactName(g))}</strong></div></div>
    <p>${explain[i]}</p>
    <div class="partList">${html(mix,(id,j)=>`<div class="${j===i?'partSelected':''}">${swatch(mixItem(id),j)}<span><small>${label(j,mix)}</small>${e(compactName(mixItem(id)))}</span>${(j===i?held:S.locks[j])?icon('lock'):''}</div>`)}</div>
    ${warning?'<p class="partWarning">The accent sits close to the paper color. Add a clear border or label to selected items.</p>':''}
    <div class="line">${btn('usePart',held?icon('lock')+(unchanged?'Lock in Mixer':locked?'Replace & lock':'Use & lock'):'Apply in Mixer','black grow')}${btn('backPart',fromPicker?'Back to choices':'Back to guide','outline')}</div>
    <small>Opens Mixer. You can undo this change.</small>
   </section>
   <section class="partStage"><div class="between"><strong id="partCaption" aria-live="polite"></strong>${btn('contrastPart','','outline')}</div>
   <div id="partProof"></div></section>
  </div>`,'wide partWindow',fromPicker&&catalog.list.length>1?ib('prevPart','back','Previous ingredient')+ib('nextPart','arrow','Next ingredient'):'')
  preview()
 }
 function use(){
  const {g,i,held,source}=proposal
  if(source&&location.hash!==source&&!window.history.state?.flowDetail)window.history.pushState(proposal.origin===textileKey?workVisit(textileKey):{},'',source)
  assign(i,g.key,held)
  persist();go('mixer')
  toast((source?textile(g.key).name:label(i))+(held?' locked · ':' · ')+compactName(g))
 }
 function back(){
  const {g,i,fromPicker,scroll,origin,fromBorrow}=proposal
  if(fromPicker)choose(i,true)
  else showDetail(origin||g.key)
  modal.scrollTop=scroll
  const target=fromBorrow?'[data-act=borrow]':fromPicker?'[data-act=ingredient][data-id="'+g.key+'"]':'[data-act=audition][data-id="'+(origin||g.key)+'|'+i+'"]'
  const b=$(target,modal)
  b?.focus({preventScroll:true})
  if(fromPicker)b?.scrollIntoView({block:'nearest'})
 }
 function saved(mix,i){
  const issues=missing(mix)
  const rows=html(mix,(key,j)=>`<span>${valid(key,j)?picture(mixItem(key)):icon('plus')}<span><small>${label(j,mix)}</small>${e(valid(key,j)?compactName(mixItem(key)):'Choose replacement')}</span></span>`)
  return '<div class="savedMix partSaved">'+btn('savedMix',rows+'<b>'+(issues?'Repair':'Open')+icon('arrow')+'</b>','',i)+ib('removeMix','close','Remove saved mix',i)+'</div>'
 }
 function recovery(){
  const rows=html(S.mix,(key,i)=>{
   const ok=valid(key,i)
   return `<div>${ok?picture(mixItem(key)):icon('plus')}<span><small>${label(i)}</small>
   <strong>${ok?e(allName(key)):'Missing or incompatible source'}</strong></span>
   ${ok?icon('check'):btn('pick','Replace','outline',i)}${i===3?btn('rejoin','Use material colors','text'):''}</div>`
  })
  return `<div class="title"><h1>Repair your mix</h1>${history()}</div>
   <section class="mixRepair"><h2>Some ingredients are unavailable.</h2><p>Pick replacements for the missing parts. Your usable choices and project text stay in place. Saved originals are unchanged.</p>
   ${rows}<div class="line">${btn('fillParts','Fill missing parts with defaults','black')}${route('saved','Back to saved mixes','text')}</div></section>`
 }
 function editor(){
  const rows=html(S.mix,(key,i)=>{
   const g=mixItem(key),locked=S.locks[i]
   const change=btn('pick',swatch(g,i)+'<span><small>'+label(i)+'</small><strong>'+e(compactName(g))+'</strong></span>'+icon('down'),'picker',i,'Choose '+label(i))
   return `<div class="ingredient">${change}${ib('detail','out','Open '+g.name,g.key)}${ib('lock',locked?'lock':'unlock',(locked?'Unlock ':'Lock ')+label(i),i,locked?'held':'')}</div>`
  })
  const separate=S.mix.length===4
  const color=separate?btn('rejoin','Use material colors','text','','Remove the separate palette and its lock'):btn('pick',icon('plus')+' Separate colors','text',3,'Choose a palette without changing material')
  const z=tokens(S.mix)
  return `<div class="between"><h2>Ingredients</h2>${btn('roll',icon('shuffle')+' Shuffle unlocked','text','','',S.locks.every(Boolean)?'disabled':'')}</div>
   ${rows}${mixItem(S.mix[2]).drawer?route(nightRegister.address(mixItem(S.mix[2]).drawer),'Edit cabinet '+icon('arrow'),'inkEdit text'):''}
   ${mixItem(S.mix[2]).program?route(playbill.address(mixItem(S.mix[2]).program),'Edit program '+icon('arrow'),'inkEdit text'):''}
   ${mixItem(S.mix[1]).edition?route(inkPress.address(mixItem(S.mix[1]).edition),'Edit ink settings '+icon('arrow'),'inkEdit text'):''}<div class="between partColor"><small>${separate?'Independent palette':'Linked to material'}</small>${color}</div>
   ${palette(Object.values(z).slice(0,4))}
   ${separate&&textile(S.mix[3])?'<div class="textileNote">'+btn('visitTextile',textile(S.mix[3]).name+' · view the silk velvet '+icon('arrow'),'text',textileKey)+'</div>':''}
   ${btn('jumpProof','See preview '+icon('arrow'),'text partReturn')}
   ${contrast(z.paper,z.accent)<1.4?'<p class="partWarning">The accent may blend into the paper. Use a label or border to show selection.</p>':''}`
 }
 function record(mix){
  return rolesFor(mix).map((role,i)=>{
   const key=mix[i],g=mixItem(key)
   const work=g.image?g:g.art.work?item(g.art.work):null
   const reading=i===3&&colorReading(key)
   const credit=work?[work.name,work.artist||work.place,work.date,'Cleveland Museum of Art',work.accession,work.credit,'CC0',reading].filter(Boolean).join(' · '):siteName+' · design interpretation'
   return {version:1,role,key,label:label(i,mix),name:g.name,credit,...(g.edition?{edition:g.edition}:{}),...(g.program?{program:g.program}:{}),...(g.drawer?{drawer:g.drawer}:{}),url:work?.url||publicLink(g.drawer?'#'+nightRegister.address(g.drawer):g.program?'#'+playbill.address(g.program):g.edition?'#'+inkPress.address(g.edition):'#style/'+key)}
  })
 }
 function credits(mix){
  return '<div class="controls projectCredits">'+html(record(mix),r=>`<div><b>${e(r.label)}</b> · ${e(r.name)}<br><small>${e(r.credit)} · <a href="${e(r.url)}">Source</a></small></div>`)+'</div>'
 }
 function css(mix){
  const z=tokens(mix)
  const sources=record(mix).map(r=>r.label+' · '+r.name+' · '+r.credit+' · '+r.url)
  const vars=Object.entries(z).map(([key,value])=>'  --forma-'+key+': '+(['display','reading'].includes(key)?family(value):value)+';')
  const ed=mixItem(mix[1]).edition,program=mixItem(mix[2]).program
  const drawer=mixItem(mix[2]).drawer
  if(drawer)vars.push('  --forma-neighbor-light: '+drawer.amount/100+';','  --forma-lining: '+drawer.lining.toLowerCase()+';')
  if(program)vars.push('  --forma-crown-steps: '+program.amount+';','  --forma-crown-accent: var(--forma-'+(program.mono?'ink':'accent')+');')
  if(ed)vars.push('  /* Illustration inks and offsets in the 960 × 640 study grid */',
   '  --forma-ink-first: '+ed.firstInk+';','  --forma-ink-second: '+ed.secondInk+';',
   '  --forma-plate-x: '+ed.amount+';','  --forma-plate-y: '+ed.vertical+';')
  return ['/* '+siteName+' · recipe v1',...sources.map(s=>'   '+s.replaceAll('*/','* /')),'   Font names use local fallbacks. No fonts or images are embedded.','   Use a query container for the fluid spacing value.','*/',':root {',...vars,'}',''].join('\n')
 }
 function pick(key,i){
  if(!valid(key,i))return
  if(!missing(S.mix))return audition(key+'|'+i,true)
  assign(i,key,S.locks[i]);persist();hide();draw()
 }
 function refresh(mix,locks){
  update(mix,locks)
  persist();draw()
 }
 const actions={
  audition:arg=>audition(arg),usePart:use,backPart:back,textileTone,visitTextile,
  prevPart:()=>cycle(-1),nextPart:()=>cycle(1),
  partScope:key=>{
   catalog.scope=key
   choices(catalog.query)
   $('[data-act=partScope][aria-pressed=true]',modal).focus()
  },

  quickExport:()=>showBrief('mix'),jumpParts:()=>jump('.desk aside h2'),jumpProof:()=>jump('#working'),
  saveMix:saveRecipe,
  recipeCard:()=>openCard(S.mix.join(','),true),
  copyRecipe:()=>copy(publicLink(fragment(shared))),
  useRecipe:()=>setMix(shared),
  removeMix:i=>{S.mixes.splice(+i,1);S.mixLocks.splice(+i,1);persist();draw()},
  savedMix:i=>{update(S.mixes[+i],S.mixLocks[+i]);persist();go('mixer')},
  contrastPart:(_,b)=>preview(b.getAttribute('aria-pressed')!=='true'),
  undo:()=>restore(true),redo:()=>restore(false),
  css:()=>download('design-style-library-tokens.css',css(mixForExport),'text/css'),
  rejoin:()=>refresh(S.mix.slice(0,3),S.locks.slice(0,3)),
  fillParts:()=>{
   const mix=S.mix.slice(0,3).map((k,i)=>valid(k,i)?k:defaultMix[i])
   if(valid(S.mix[3],3))mix.push(S.mix[3])
   refresh(mix,S.locks)
  },
  lock:i=>{
   const locks=S.locks.slice()
   locks[i]=!locks[i]
   refresh(S.mix,locks)
   $$('[data-act=lock]',content)[i]?.focus({preventScroll:true})
  },
  roll:()=>{
   refresh(S.mix.map((k,i)=>S.locks[i]?k:sample(guides.filter(g=>g.key!==k)).key),S.locks)
   $('[data-act=roll]',content)?.focus({preventScroll:true})
  },
  borrow:key=>{
   // Preserve the legacy shortcut, all unrelated choices and their locks.
   if(missing(S.mix))return go('mixer')
   if(textile(key)||S.mix.length===4||S.locks[1])return audition(key+'|3')
   assign(1,key,false);persist();go('mixer')
  }
 }

 // Pins follow a guide's current interpretation, independent of bookmarks or the working mix.
 // This shelf accepts guides only. No museum object IDs, custom editions or user content.
 const shelf=(()=>{
  const slots=['palette','typography','structure']
  const names={palette:'Palette',typography:'Type pair',structure:'Shape'}
  const samples={palette:'riso',typography:'news',structure:'map'}
  const guide=key=>item(key)?.art?item(key):null
  const validPins=x=>!!x&&typeof x==='object'&&!Array.isArray(x)&&Object.entries(x).every(([role,key])=>
   slots.includes(role)&&typeof key==='string'&&/^[a-z0-9][a-z0-9-]{0,127}$/.test(key))
  const readable=()=>!Object.hasOwn(S,'shelf')||validPins(S.shelf)
  const pins=()=>validPins(S.shelf)?S.shelf:{}
  const entries=()=>Object.entries(pins())
  let lastPin
  const count=()=>entries().filter(([,k])=>guide(k)).length
  const surface='news'
  const mix=()=>{
   const p=pins()
   return count()===3&&guide(surface)?[p.typography,surface,p.structure,p.palette]:null
  }
  const warning='<p class="pinWarning">This shelf uses an unfamiliar format. Open it in the edition that saved it. Other saved items remain available.</p>'
  function describe(g,role){
   if(role==='structure')return layoutNames[g.layout]+' · '+cap(den[g.density])
   if(role==='palette')return applied(g).colors.map(s=>s.toUpperCase()).join(' ')
   const t=tokens(getMix(g.key))
   return t.display===t.reading?fonts[t.display]+' for both':fonts[t.display]+' / '+fonts[t.reading]
  }
  function sample(g,role){
   let detail=''
   if(role==='typography'){
    const t=tokens(getMix(g.key))
    detail=`<span class="pinPair" style="font-family:${t.display}">Orchard <span style="font-family:${t.reading}">Field notes</span></span>`
   }
   return '<span class="pinSample" aria-hidden="true">'+swatch(g,roles.indexOf(role))+detail+'</span>'
  }
  function source(g,role){
   const r=record([g.key,g.key,g.key,g.key])[roles.indexOf(role)]
   const work=g.art.work&&item(g.art.work)
   return work?`<details class="pinSource"><summary>Artwork credit · CC0</summary>
    <p>Our interpretation based on ${e(r.credit)}</p>${external(r.url,'Museum record')}</details>`:
    '<small class="pinCredit">'+e(r.credit)+'</small>'
  }
  function profile(g){
   return `<details class="pinProfile"><summary>Pin to ingredient shelf <span>${count()} / 3</span></summary>
    ${!readable()?warning:`<p>Keep one of each in Saved. Your Mixer stays as it is.</p>
    ${html(slots,role=>{
     const old=pins()[role],prev=guide(old),same=old===g.key,action=same?'Unpin':old?'Replace':'Pin'
     const hint=same?'On your shelf':old?'Replaces '+(prev?.name||'unavailable guide'):''
     return `<div class="pinLine">${sample(g,role)}
      <div><b>${names[role]}</b><small>${e(describe(g,role))}</small>
      ${hint?'<small class="pinHint">'+e(hint)+'</small>':''}</div>
      ${btn('pinGuide',action,same?'soft':'outline',role+'|'+g.key,
       action+' '+names[role].toLowerCase()+(old&&!same?' from '+(prev?.name||'unavailable guide')+' with '+g.name:' from '+g.name))}</div>`
    })}`}
    <div class="pinFoot">${btn('openShelf','Open shelf in Saved '+icon('arrow'),'text')}
    ${visitOnly?'<small>This visit only. Include shelf pins in your backup.</small>':''}</div></details>`
  }
  function tile(role){
   const k=pins()[role],g=guide(k),name=names[role],change=k?'Change':'Choose'
   return `<article class="pinTile" data-slot="${role}" aria-label="${name}">
    <div class="pinTop"><h3>${name}</h3>
    ${k?btn('dropPin','Remove','text',role,'Remove '+name.toLowerCase()+' from shelf'):''}</div>
    ${g?`<div class="pinPortrait">${sample(g,role)}<div>
     ${btn('detail',e(g.name),'text',k,'Open '+g.name+' guide')}<small>${e(describe(g,role))}</small></div></div>
     ${source(g,role)}`:`<p>${k?'Guide unavailable · '+e(k):({palette:'Choose paper, ink and two accents.',typography:'Choose display and reading faces.',structure:'Choose a layout and its spacing.'})[role]}</p>`}
    <div class="pinFoot">
     ${btn('choosePin',change,'outline',role,change+' '+name.toLowerCase(),'aria-haspopup="dialog"')}
     ${g&&!missing(S.mix)?btn('audition','Try alone','text',k+'|'+roles.indexOf(role),'Try alone · '+name.toLowerCase()+' on your current mix','aria-haspopup="dialog"'):''}
     ${lastPin?.role===role&&lastPin.after===S.shelf?btn('undoPin','Undo','text',role,'Undo · restore '+guide(lastPin.previous).name+' '+name.toLowerCase()):''}
    </div></article>`
  }
  function credits(){
   const m=mix()
   if(!m)return
   const lines=[siteName+' · Ingredient shelf',publicLink(fragment(m)),
    'Offline · open index.html'+fragment(m)+' in a copy of the library.','']
   for(const r of record(m)){
    const material=r.role==='material',g=guide(r.key)
    lines.push((material?'Fixed surface':names[r.role])+' · '+r.name)
    if(!material)lines.push(describe(g,r.role))
    lines.push((g.art.work?'Our interpretation · source artwork · ':'')+r.credit,r.url,'')
   }
   download('design-style-library-recipe.txt',lines.join('\n'))
  }
  function board(open=!!entries().length||!readable()){
   const ready=mix()
   return `<details id="pinShelf" ${open?'open':''}><summary>Ingredient shelf <span>${count()} / 3</span></summary>
    ${!readable()?warning:`${visitOnly?'<p class="pinWarning">This visit only. Include shelf pins in your backup.</p>':''}
     ${ready?`<div class="pinReady"><p>${btn('previewShelf','Preview recipe '+icon('arrow'),'black')}
       ${btn('copyShelf',icon('copy')+' Copy link','outline','','Copy link to recipe')}</p>
       <p>Fixed surface · ${e(guide(surface).name)}. Change it in Mixer.<br>The link shares ingredient keys only. Project text stays here.</p>
       ${btn('shelfCredits',icon('download')+' Recipe &amp; credits','text','','Recipe & credits · download text file')}</div>`:
       '<p>Combine guides here or pin inside a guide. Fill all three slots to preview or share a recipe.</p>'}
     <div class="pinGrid">${html(slots,tile)}</div>`}
   </details>`
  }
  function store(role,key,undo=false){
   if(!readable()||!slots.includes(role)||key&&!guide(key))return
   // Do not replace another tab's newer state while the shelf has been sitting open.
   if(!visitOnly){
    try{
     if(localStorage.getItem('forma.v1')!==storedCollection){
      toast('Saved changed elsewhere. Reload before editing the shelf.')
      return
     }
    }catch{storageUnreadable=visitOnly=true}
   }
   const previous=pins()[role]
   const next={...pins()}
   if(key)next[role]=key
   else delete next[role]
   if(Object.keys(next).length)S.shelf=next
   else delete S.shelf
   lastPin=!undo&&guide(previous)?{role,previous,after:S.shelf}:null
   persist()
   const boardNode=$('#pinShelf',content)
   if(boardNode){
    const place=restoring?.closest('[data-slot]')?.dataset.slot||role
    const active=restoring?.dataset.act
    boardNode.outerHTML=board(true)
    const tileNode=$('#pinShelf [data-slot="'+place+'"]',content)
    const target=$(active==='detail'?'[data-act=detail]':'[data-act=choosePin]',tileNode)||$('[data-act=choosePin]',tileNode)
    if(modal.open)restoring=target
    else target.focus()
   }
   const message=names[role]+(key?' pinned · '+guide(key).name:' removed from shelf')
   saveFeedback(message,message)
  }
  function pinGuide(id,b){
   const [role,key]=id.split('|')
   const node=b.closest('.pinProfile')
   if(!node||!guide(key)||!readable())return
   store(role,pins()[role]===key?null:key)
   node.outerHTML=profile(guide(key))
   const panel=$('.pinProfile',modal)
   panel.open=true
   $('[data-id="'+id+'"]',panel).focus()
  }
  function choose(role){
   if(!slots.includes(role)||!readable())return
   const previous=guide(pins()[role]),name=names[role].toLowerCase()
   const list=[...guides].sort((a,b)=>a.name.localeCompare(b.name))
   show('Choose '+name,`<div class="pinPicker">
    <label for="pinSelect">Choose a guide</label>
    <select id="pinSelect">${options(list.map(g=>[g.key,g.name]),previous?.key||samples[role])}</select>
    <div id="pinPreview" aria-live="polite"></div>
    <p>${previous?'On your shelf · '+e(previous.name)+'. ':''}Only the ${name} pin will change.</p>
    <div class="pinFoot">${btn('savePin','Pin '+name,'black',role)}${btn('close','Cancel','outline')}</div></div>`,'pinChoice')
   const select=$('#pinSelect',modal)
   select.onchange=()=>{
    const g=guide(select.value)
    $('#pinPreview',modal).innerHTML=`<div class="pinPortrait">${sample(g,role)}<div>
     <strong>${e(g.name)}</strong><small>${e(describe(g,role))}</small></div></div>${source(g,role)}`
    $('[data-act=savePin]',modal).disabled=g===previous
   }
   select.onchange()
   select.focus()
  }
  Object.assign(actions,{
   pinGuide,choosePin:choose,dropPin:role=>store(role,null),shelfCredits:credits,
   undoPin:role=>{if(lastPin?.role===role&&lastPin.after===S.shelf)store(role,lastPin.previous,true)},
   savePin:role=>{const key=$('#pinSelect',modal).value;hide();store(role,key)},
   openShelf:()=>{
    go('saved')
    const panel=$('#pinShelf',content)
    panel.open=true
    $('summary',panel).focus()
   },
   previewShelf:()=>{const m=mix();if(m)openCard(m.join(','),true)},
   copyShelf:()=>{const m=mix();if(m)copy(publicLink(fragment(m)))}
  })
  return {profile,board,names,validPins,readable,guide,pins}
 })()
 return {actions,textile,colorReading,assign,card,openCard,recipe:()=>shared.slice(),choose,choices,credits,dock,editor,history,label,missing,paletteKey,pick,record,recovery,saved,sourceName,tray,update,shelf}
})()
