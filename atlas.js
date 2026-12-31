/* The Atlas partitions a sheet of existing cover pictures. Distances on the
   sheet describe this arrangement, never chronology or influence. */
const atlas=(()=>{
 const {signal,art,columns:cols,rows}=ATLAS_DATA
 const source=new Map(guides.map((g,i)=>[g.key,i]))
 const modes={color:['Color','Warm','Cool','Dark','Light'],detail:['Detail','Low contrast','High contrast','Simple','Busy']}
 const fallback=source.has('chicha')?'chicha':guides[0].key
 const view=key=>'assets/covers/'+key+'.webp'
 const valid=key=>source.has(key)
 let mode,active,anchor,stops,soft,order,positions,matches,columns,root
 let pending,previewTimer,sharpenTimer
 // Split along the longer axis. Only the very last row can be incomplete.
 function arrange(keys,width,offset){
  const sorted=[]
  function fill(list,w,start){
   if(!list.length)return
   if(list.length===1){sorted[start]=list[0];return}
   const h=Math.ceil(list.length/w)
   const horizontal=w>=h
   const axis=offset+(horizontal?0:1)
   list.sort((a,b)=>signal[a][axis]-signal[b][axis])
   if(horizontal){
    const left=Math.floor(w/2)
    const n=left*(h-1)+Math.min(left,list.length-(h-1)*w)
    fill(list.slice(0,n),left,start)
    fill(list.slice(n),w-left,start+left)
   }else{
    const top=Math.floor(h/2)
    fill(list.slice(0,top*w),w,start)
    fill(list.slice(top*w),w,start+top*width)
   }
  }
  fill(keys.slice(),width,0)
  return sorted
 }
 function swatch(key){
  const n=source.get(key),x=100*(n%cols)/Math.max(1,cols-1),y=100*Math.floor(n/cols)/Math.max(1,rows-1)
  return '<i class="atCrop" style="background-position:'+x+'% '+y+'%" aria-hidden="true"></i>'
 }
 const cell=key=>$('.atTile[data-key="'+key+'"]',root)
 const pathKey=()=>stops.length?stops.join(','):''
 const fragment=()=>'#atlas/'+mode+'/'+active+(stops.length?'/'+pathKey():'')
 const spotlights=new Map()
 function facets(){
  const groups=[
   ['Features',g=>[g.art.work&&'Museum study',g.art.vector&&'Editable SVG',g.printRoom&&'Print Room',g.layers&&'Open layers',g.lesson&&'Interactive study',pairs.find(g.key)&&'Look twice'].filter(Boolean)],
   ['Medium',g=>g.best.map(k=>mediumNames[k])],
   ['Mood',g=>g.moods.map(cap)],
   ['Density',g=>[cap(den[g.density])]],
   ['Material',g=>g.materials.map(cap)],
   ['Family',g=>[g.family]],
   ['Era',g=>[g.era]]
  ]
  const list=html(groups,([label,values])=>{
   const sets=new Map()
   for(const g of guides)for(const v of values(g)){
    if(!sets.has(v))sets.set(v,new Set())
    sets.get(v).add(g.key)
    spotlights.set(label+'/'+v,sets.get(v))
   }
   const group=[...sets.keys()].sort().map(v=>[label+'/'+v,v])
   return '<optgroup label="'+label+'">'+options(group)+'</optgroup>'
  })
  return '<select id="atFacet" aria-label="Highlight matching guides"><option value="">All guides</option>'+list+'</select>'
 }
 // Keep transient search and display choices for Back, never in shared URLs or on disk.
 const visits=new Map()
 let visit
 function rememberView(){
  visits.set(visit,{active,soft,facet:$('#atFacet').value,query:$('#atlasFind').value})
  if(visits.size>16)visits.delete(visits.keys().next().value)
 }
 function remember(){
  rememberView()
  history.replaceState({atlasVisit:visit},'',fragment())
 }
 function refine(){
  if(stops.length){
   stops=[]
   visit=performance.now()
   history.pushState({atlasVisit:visit},'',fragment())
  }
  anchor=''
  filter()
  rememberView()
 }
 function shell(){
  return `<section class="atlas" style="--at-image:url(assets/atlas.webp?v=${art.slice(0,10)});--at-size:${cols*100}% ${rows*100}%">
   <div class="atHead"><div><h1>Atlas</h1><small id="atCount" role="status"></small></div>
    <div class="atControls"><div class="seg">${html(Object.entries(modes),([id,[label]])=>btn('atlasMode',label,'',id))}</div>
     ${btn('atlasSoft','<i aria-hidden="true"></i>Squint','outline','','Soften the pictures to see their colors','aria-pressed="false"')}
     ${facets()}
     <label class="atSearch">${icon('search')}<input type="search" id="atlasFind" aria-label="Find guides on the map" placeholder="Find styles" autocomplete="off" spellcheck="false"></label>
    </div></div>
   <div class="atStage">
    <div class="atBoard">
     <div class="atAxis"></div>
     <div class="atPlane"><div class="atGrid" role="group" aria-label="Map of illustrated guides" aria-describedby="atHelp"></div>
      <svg class="atLine" aria-hidden="true" preserveAspectRatio="none"></svg>
      <div class="atPins" aria-hidden="true"></div>
      <div class="atLoupe" hidden aria-hidden="true"></div>
      <div class="atEmpty" hidden><h2>No guides found</h2><p>Try a shorter name or a single material.</p>${btn('atlasClear','Clear filters','black')}</div>
     </div>
     <div class="atLegend"><small id="atHelp">Pick a picture or drag between two. Arrow keys move. Enter opens a guide.</small>
      <div>${btn('atlasClear','Clear filters','text')}${btn('atlasRandom',icon('dice')+'Surprise me','text')}</div>
     </div>
     <div class="atPath"></div>
    </div>
    <div class="atShelf"></div>
   </div>
   <details class="atInfo"><summary>How to read this map</summary>
    <p>Color runs from warm to cool, with darker pictures at the top. Strong colors carry more weight. Detail runs from low to high contrast. Pictures with more sharp edges gather at the bottom. Select Squint to soften the pictures and see the larger shapes.</p>
    <p>Each guide has a place. Nearby covers share visual qualities, even when they come from different centuries. Search highlights matches without moving them. The map adapts to the space available.</p>
    <p>Start a path and pick a second picture. The library looks for three different matches near the quarter, halfway and three-quarter points. Copy the path to keep those five stops on another screen. Mix path uses the first guide’s type, the middle guide’s material and the last guide’s structure.</p>
   </details>
  </section>`
 }
 function resize(){
  const board=$('.atBoard',root)
  if(!board||!root.isConnected||page!=='atlas')return
  const width=board.clientWidth
  const n=width<370?6:width<520?8:width<675?10:width<810?12:15
  if(n===columns)return
  const hadFocus=document.activeElement?.classList.contains('atTile')
  columns=n
  layout()
  if(hadFocus)cell(active)?.focus({preventScroll:true})
 }
 function layout(){
  const grid=$('.atGrid',root)
  order=arrange([...source.keys()],columns,mode==='color'?0:2)
  positions=new Map(order.map((key,i)=>[key,{x:i%columns,y:Math.floor(i/columns)}]))
  root.style.setProperty('--at-columns',columns)
  root.dataset.mode=mode
  grid.innerHTML=html(order,k=>'<button class="atTile" data-key="'+k+'" tabindex="-1" aria-label="'+e(item(k).name)+'">'+swatch(k)+'</button>')
  for(const b of $$('[data-act=atlasMode]',root)){
   b.classList.toggle('on',b.dataset.id===mode)
   b.setAttribute('aria-pressed',String(b.dataset.id===mode))
  }
  const [,left,right,top,bottom]=modes[mode]
  $('.atAxis',root).innerHTML='<span>'+left+'</span><i></i><span>'+right+'</span><span>'+top+' ↓ '+bottom+'</span>'
  filter()
 }
 function filter(){
  const text=$('#atlasFind').value.trim()
  const terms=words(text)
  const subset=spotlights.get($('#atFacet').value)
  const pool=subset?order.filter(k=>subset.has(k)):order
  const ranked=text?pool.filter(k=>terms.length&&terms.every(t=>vocab[k].includes(t)||
   (Object.hasOwn(aliases,t)&&vocab[k].includes(aliases[t])))):pool.slice()
  if(text)ranked.sort((a,b)=>Number(fmt(item(b).name).includes(fmt(text)))-Number(fmt(item(a).name).includes(fmt(text))))
  matches=new Set(ranked)
  if(!matches.has(active)&&ranked.length)active=ranked[0]
  if(anchor&&!matches.has(anchor))anchor=''
  for(const b of $$('.atTile',root)){
   b.disabled=!matches.has(b.dataset.key)
   b.setAttribute('aria-pressed',String(!b.disabled&&b.dataset.key===active))
   b.tabIndex=!b.disabled&&b.dataset.key===active?0:-1
  }
  $('.atEmpty',root).hidden=!!matches.size
  $('.atLegend [data-act=atlasClear]',root).hidden=!text&&!subset
  $('[data-act=atlasRandom]',root).disabled=matches.size<2
  $('#atCount').textContent=text||subset?matches.size+' of '+order.length+' guides':order.length+' guides'
  hideLoupe()
  update()
 }
 function preview(){
  const shelf=$('.atShelf',root)
  shelf.hidden=!matches.size
  if(!matches.size){shelf.innerHTML='';return}
  const g=item(active)
  const start=btn('atlasStart',icon('trail')+'Start a path','atStart outline',active,'Start a path from '+g.name,matches.size<5?'disabled':'')
  shelf.innerHTML=`<div class="atSelection">
    ${btn('detail','<img src="'+view(active)+'" alt=""><span>'+icon('expand')+'</span>','atArt',active,'Open '+g.name)}
    <div class="atCaption"><div class="atMeta"><small>${e(g.family)}</small><div>${cmpButton(active)}${saveButton(active)}</div></div>
     <h2>${btn('detail',e(g.name),'atName',active)}</h2>
     <div class="atPalette">${html(g.palette,c=>btn('color','<i style="background:'+c+'"></i>','',c,'Copy '+c))}</div>
     <p>${e(g.rule)}</p>
     <div class="atActions">${btn('detail','Read guide '+icon('arrow'),'black',active)}
      ${btn('atlasUse',icon('mix')+' Mixer','outline',active,'Use '+g.name+' in Mixer')}</div>
    </div></div>
    <div class="atUnder">${anchor?'<strong>Pick the last picture</strong>'+btn('atlasEnd','Cancel','text'):stops.length?'':start}
      ${!anchor&&!stops.length?btn('atlasCopy',icon('copy')+'Copy link','text'):''}</div>
    ${!anchor&&!stops.length&&matches.size<5?'<small>Show five or more guides to plot a path.</small>':''}`
 }
 function select(key,focus=false){
  if(!matches.has(key))return
  const from=cell(active),to=cell(key)
  from.tabIndex=-1;from.setAttribute('aria-pressed','false')
  active=key
  to.tabIndex=0;to.setAttribute('aria-pressed','true')
  if(focus)to.focus()
  hideLoupe()
  update()
  remember()
 }
 function plot(from,to){
  const a=positions.get(from),b=positions.get(to)
  const chosen=new Set([from,to])
  for(const fraction of [.25,.5,.75]){
   const x=a.x+(b.x-a.x)*fraction,y=a.y+(b.y-a.y)*fraction
   let best,score=Infinity
   for(const key of order){
    if(chosen.has(key)||!matches.has(key))continue
    const p=positions.get(key),d=(p.x-x)**2+(p.y-y)**2
    if(d<score){best=key;score=d}
   }
   chosen.add(best)
  }
  return [from,...[...chosen].slice(2),to]
 }
 function trace(keys){
  const line=$('.atLine',root),pins=$('.atPins',root)
  const h=Math.ceil(order.length/columns)
  line.setAttribute('viewBox','0 0 '+columns+' '+h)
  const points=keys.map(k=>positions.get(k)).map(p=>[p.x+.5,p.y+.5])
  const coords=points.map(pair=>pair.join(',')).join(' ')
  line.innerHTML=keys.length>1?'<polyline points="'+coords+'"/><polyline points="'+coords+'"/>':''
  pins.innerHTML=html(points,([x,y],i)=>'<b style="left:'+x/columns*100+'%;top:'+y/h*100+'%">'+(i+1)+'</b>')
 }
 function update(){
  preview()
  const path=$('.atPath',root)
  const end=btn('atlasEnd',icon('close')+'Clear path','text')
  root.classList.toggle('plotting',!!anchor)
  if(anchor){
   path.innerHTML='<div class="atHint">Start at '+e(item(anchor).name)+'. Choose a second picture to connect them with three more guides.</div>'
  }else if(stops.length){
   path.innerHTML=`<div class="atSteps"><div class="atStops">${html(stops,(k,i)=>btn('atlasStop',swatch(k)+'<b>'+(i+1)+'</b>',k===active?'chosen':'',k,(i+1)+' · '+item(k).name))}</div>
    <div class="atPathTools">${btn('atlasMix',icon('mix')+'Mix path','black','','Use type from 1, material from 3 and structure from 5')}
    ${btn('atlasSheet',icon('pdf')+'Field sheet','text')}${btn('atlasSave',icon('book')+'Save five','text')}${btn('atlasCopy',icon('copy')+'Copy path','text')}${end}</div></div>`
  }else path.innerHTML=''
  trace(anchor?[anchor]:stops)
  queue=(stops.includes(active)?stops:order.filter(k=>matches.has(k))).map(item)
 }
 function accept(key){
  if(anchor){
   if(key===anchor){toast('Choose a different picture for the end.');return}
   stops=plot(anchor,key)
   anchor=''
   if(matchMedia('(max-width:840px)').matches)requestAnimationFrame(()=>$('.atPath',root)?.scrollIntoView({block:'center'}))
  }
  select(key)
 }
 function keyboard(ev){
  const key=ev.target.dataset.key
  if(!key||ev.altKey||ev.ctrlKey||ev.metaKey)return
  const i=order.indexOf(key)
  let next
  if(ev.key==='Home'||ev.key==='End'){
   next=order.filter(k=>matches.has(k)).at(ev.key==='Home'?0:-1)
  }else if(ev.key==='Enter'){
   ev.preventDefault()
   if(anchor)accept(key)
   else showDetail(key)
   return
  }else{
   const delta={ArrowRight:1,ArrowLeft:-1,ArrowDown:columns,ArrowUp:-columns}[ev.key]
   if(!delta)return
   for(let j=i+delta;j>=0&&j<order.length;j+=delta){
    if(matches.has(order[j])){next=order[j];break}
   }
  }
  ev.preventDefault()
  if(next)select(next,true)
 }
 function hideLoupe(){
  clearTimeout(previewTimer)
  clearTimeout(sharpenTimer)
  $('.atLoupe',root).hidden=true
 }
 function hover(ev){
  const tile=ev.target.closest('.atTile')
  if(ev.buttons||!tile||tile.disabled||ev.pointerType!=='mouse'||!matchMedia('(hover:hover)').matches)return
  const key=tile.dataset.key
  if(anchor)trace(key===anchor?[anchor]:plot(anchor,key))
  clearTimeout(previewTimer)
  clearTimeout(sharpenTimer)
  const showPreview=()=>{
   if(page!=='atlas'||!tile.isConnected||modal.open)return
   const loupe=$('.atLoupe',root)
   const b=tile.getBoundingClientRect(),p=$('.atPlane',root).getBoundingClientRect()
   loupe.innerHTML=swatch(key)+'<strong>'+e(item(key).name)+'</strong>'
   loupe.hidden=false
   const crop=$('i',loupe)
   sharpenTimer=setTimeout(async()=>{
    const detail=new Image()
    detail.src=view(key)
    try{
     await detail.decode()
     if(crop.isConnected){
      crop.style.backgroundImage='url('+view(key)+')'
      crop.style.backgroundSize='cover'
     }
    }catch{/* The sheet still supplies the thumbnail. */}
   },210)
   const x=b.x+b.width/2-p.x-loupe.offsetWidth/2
   loupe.style.left=Math.max(0,Math.min(x,p.width-loupe.offsetWidth))+'px'
   loupe.style.top=(b.y-p.y+(b.top>loupe.offsetHeight+18?-loupe.offsetHeight-10:b.height+10))+'px'
  }
  if($('.atLoupe',root).hidden)previewTimer=setTimeout(showPreview,120)
  else showPreview()
 }
 window.addEventListener('resize',()=>{
  if(page!=='atlas')return
  cancelAnimationFrame(pending)
  pending=requestAnimationFrame(()=>{if(page==='atlas')resize()})
 })
 // A drag is an optional shortcut. On touch, leave the pan gesture to the browser.
 function dragPath(grid){
  let start='',last=''
  const at=ev=>{
   const tile=document.elementFromPoint(ev.clientX,ev.clientY)?.closest('.atTile')
   return tile&&!tile.disabled?tile.dataset.key:''
  }
  grid.addEventListener('pointerdown',ev=>{
   if(anchor||ev.button||ev.pointerType!=='mouse'||matches.size<5)return
   start=at(ev)
   if(!start)return
   last=start
   hideLoupe()
   grid.setPointerCapture(ev.pointerId)
  })
  grid.addEventListener('pointermove',ev=>{
   if(!start||!grid.hasPointerCapture(ev.pointerId))return
   const key=at(ev)
   if(key===last)return
   last=key
   trace(key&&key!==start?plot(start,key):stops)
  })
  grid.addEventListener('pointerup',ev=>{
   if(!start)return
   const end=at(ev),from=start
   start=''
   if(!end){trace(stops);return}
   if(from!==end)anchor=from
   accept(end)
  })
  grid.addEventListener('lostpointercapture',()=>{
   if(start){start='';trace(stops)}
  })
 }
 function paper(){
  current=null
  const link=(url,label)=>'<a href="'+e(url)+'" target="_blank" rel="noreferrer">'+e(label)+'</a>'
  const cards=html(stops,(k,i)=>{
   const g=item(k),work=g.art.work&&item(g.art.work)
   const credit=work?link(work.url,'Cleveland Museum of Art · '+work.accession+' · CC0'):g.art.vector?
    link('https://github.com/prisant-labs/design-style-library/blob/HEAD/LICENSE','Forma contributors · MIT'):'AI illustration'
   return `<article><div><img src="${view(k)}" alt="${e(g.art.alt||g.name)}"><small>${credit}</small></div>
    <div><small>0${i+1} &nbsp; / &nbsp; ${e(g.family)}</small>
     <h3>${link(publicLink('#style/'+k),g.name)}</h3>
     <p>${e(g.rule)}</p>
     <div class="atSamples">${html(g.palette,c=>'<code><i style="background:'+c+'"></i>'+c.toUpperCase()+'</code>')}</div>
    </div></article>`
  })
  const mix=stops.filter((_,i)=>i%2===0)
  const button=btn('print',icon('pdf')+'Print / PDF','black','','Print or save a PDF','disabled')
  show('Field sheet',`<div class="atPaper">
    <div class="atByline"><strong>Design Style Library / Atlas</strong>
     <a class="atResume" target="_blank" rel="noreferrer" href="${publicLink(fragment())}">Reopen this path ↗</a></div>
    <h2>${e(item(stops[0]).name)} <span>→</span> ${e(item(stops[4]).name)}</h2>
    ${cards}
    <div class="atFooter"><strong>${link(publicLink('#recipe/'+mix.join(',')),'Try the recipe ↗')}</strong>
    <p>Take the type from ${e(item(mix[0]).name)}, the material and colors from ${e(item(mix[1]).name)} and the structure from ${e(item(mix[2]).name)}.</p></div>
   </div>`,'atPrint',button)
  const control=$('[data-act=print]',modal)
  Promise.all([document.fonts.ready,...$$('.atPaper img',modal).map(img=>img.decode())])
   .then(()=>{control.disabled=false})
   .catch(()=>{if(control.isConnected)toast('A picture did not load. Reopen the sheet to try again.')})
 }
 function open(hash,navigate=false){
  const [,layout,key,path='']=hash.split('/')
  mode=Object.hasOwn(modes,layout)?layout:'color'
  const ids=path.split(',')
  stops=ids.length===5&&new Set(ids).size===5&&ids.every(valid)?ids:[]
  active=valid(key)?key:stops[0]||fallback
  columns=0;anchor='';soft=false
  hide()
  page='atlas'
  visit=(!navigate&&history.state?.atlasVisit)||performance.now()
  const previous=visits.get(visit)
  if(previous){active=previous.active;soft=previous.soft}
  if(navigate)history.pushState({atlasVisit:visit},'',fragment())
  else history.replaceState({atlasVisit:visit},'')
  document.body.dataset.view=''
  document.title='Atlas · '+siteName
  header()
  content.innerHTML=shell()
  root=$('.atlas',content)
  if(previous){
   $('#atlasFind').value=previous.query
   $('#atFacet').value=previous.facet
   root.classList.toggle('atSoft',soft)
   $('[data-act=atlasSoft]',root).setAttribute('aria-pressed',String(soft))
  }
  const grid=$('.atGrid',root)
  dragPath(grid)
  grid.addEventListener('click',ev=>{
   const tile=ev.target.closest('.atTile')
   if(tile&&!tile.disabled)accept(tile.dataset.key)
  })
  grid.addEventListener('keydown',keyboard)
  grid.addEventListener('pointerover',hover)
  grid.addEventListener('pointerleave',()=>{hideLoupe();if(anchor)trace([anchor])})
  $('#atlasFind').addEventListener('input',refine)
  $('#atFacet').addEventListener('change',refine)
  $('#atlasFind').addEventListener('keydown',ev=>{
   if((ev.key==='Enter'||ev.key==='ArrowDown')&&matches.size){ev.preventDefault();cell(active).focus()}
  })
  resize()
  content.focus({preventScroll:true})
  window.scrollTo(0,0)
 }
 const actions={
  atlasMode:id=>{mode=id;layout();remember()},
  atlasSoft:(id,b)=>{soft=!soft;b.setAttribute('aria-pressed',String(soft));root.classList.toggle('atSoft',soft);rememberView()},
  atlasClear:()=>{$('#atlasFind').value='';$('#atFacet').value='';filter();rememberView();$('#atlasFind').focus()},
  atlasStart:()=>{
   if(matches.size<5)return
   anchor=active;stops=[];update()
   cell(active).focus({preventScroll:true})
  },
  atlasEnd:()=>{anchor='';stops=[];update();remember();cell(active).focus({preventScroll:true})},
  atlasStop:key=>{select(key);$('[data-act=atlasStop][data-id="'+key+'"]',root).focus({preventScroll:true})},
  atlasRandom:()=>accept(sample([...matches].filter(k=>k!==(anchor||active)))),
  atlasCopy:()=>copy(publicLink(fragment())),
  atlasSave:()=>{
   S.saved=uniq([...stops,...S.saved]);persist();header();preview()
   saveFeedback('Five guides saved','Added five guides')
  },
  atlasSheet:paper,
  atlasUse:key=>setMix(getMix(key)),
  atlasMix:()=>setMix([stops[0],stops[2],stops[4]])
 }
 return {open,actions,arrange}
})()
