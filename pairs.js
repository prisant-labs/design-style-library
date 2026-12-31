/* A comparison has two public keys and three choices. Shared links omit project content. */
const pairs=(()=>{
 const series=LIBRARY.pairs
 const find=key=>series.find(p=>p.key===key||p.other===key)
 let active,studies,choices,amount
 const address=()=>'#pair/'+active.key+'/'+choices.join('')+(amount?'/'+amount:'')
 const recipe=()=>choices.map(i=>studies[i].key)

 function invite(key){
  const pair=find(key)
  if(!pair)return ''
  const neighbor=item(pair.key===key?pair.other:pair.key)
  return route('pair/'+pair.key,artView(neighbor)+'<span><small>Look twice · '+e(neighbor.name)+'</small>'+e(pair.question)+'</span>'+icon('arrow'),'pairInvite')
 }

 function revealControls(g){
  return `<div class="diagramControl">
   ${btn('seePhoto','Photo','',g.key,'Show both photographs')}
   <input class="diagramRange" type="range" min="0" max="100" value="0" aria-label="Reveal both diagrams from ${e(g.name)}" aria-controls="pairArt">
   ${btn('seeDiagram','Diagram','',g.key,'Show both diagrams')}
  </div>`
 }
 function reveal(value,save=false){
  const percent=Number(value)
  amount=percent
  if(save)history.replaceState({},'',address())
  const stage=$('#pairArt')
  stage.style.setProperty('--reveal',percent+'%')
  stage.classList.toggle('partial',percent>0&&percent<100)
  for(const slider of $$('.diagramRange',stage)){
   slider.value=percent
   slider.setAttribute('aria-valuetext',percent===0?'Photographs':percent===100?'Diagrams':percent+'% diagram')
  }
  for(const b of $$('[data-act=seePhoto]',stage))b.setAttribute('aria-pressed',String(percent===0))
  for(const b of $$('[data-act=seeDiagram]',stage))b.setAttribute('aria-pressed',String(percent===100))
 }
 document.addEventListener('input',ev=>{
  if(ev.target.classList.contains('diagramRange'))reveal(ev.target.value)
 })

 function picture(g,index){
  const d=e(active.traces[index])
  const src=g.art.vector||'assets/covers/'+g.key+'.webp'
  const overlay='<svg class="trace" viewBox="0 0 300 200" aria-hidden="true"><path d="'+d+'"/><path d="'+d+'"/></svg>'
  const source=g.look?external(item(g.art.work).url,'Cleveland Museum of Art · CC0'):g.art.vector?
   '<a data-vector="'+g.key+'" href="'+src+'" download="design-style-library-'+g.key+'.svg">'+icon('download')+' Editable SVG</a>':'AI illustration'
  const art=active.diagram?'<span class="structure" aria-hidden="true">'+diagrams.draw(g)+'</span>':''
  const describe=active.diagram?' aria-describedby="pairReading'+index+'"':''
  return `<article>
   ${btn('inspect','<img src="'+src+'" alt="'+e(g.art.alt||g.look||g.name)+'">'+art+overlay+'<span class="inspectCue">'+icon('focus')+'</span>','pairPicture',g.key,'Inspect '+g.name+(active.diagram?' photograph':''),describe)}
   ${active.diagram?revealControls(g):''}
   <div class="pairName">${btn('detail',e(g.name)+icon('arrow'),'name',g.key)}${saveButton(g.key)}</div>
   <p id="pairReading${index}">${e(active.reads[index])}</p>
   <small>${source}${active.diagram?btn('saveDiagram',icon('download')+' Diagram SVG','text',g.key,'Download '+g.name+' diagram as editable SVG'):''}${g.bindery?route('bindery/'+g.key,'Wrap a notebook '+icon('arrow'),'layerLink'):''}${g.layers?route('layers/'+g.key,'Open layers '+icon('arrow'),'layerLink'):''}</small>
  </article>`
 }
 const rail=()=>'<div class="pairRail" role="navigation" aria-label="Visual pairs">'+html(series,p=>
  '<a href="#pair/'+p.key+'" '+(p===active?'aria-current="page"':'')+'><img src="assets/covers/'+p.key+'.webp" alt="">'+e(p.theme)+'</a>')+'</div>'

 function navigation(){
  const index=series.indexOf(active)
  const adjacent=(step,iconName,name)=>{
   const p=series[(index+series.length+step)%series.length]
   return '<a class="pairStep" href="#pair/'+p.key+'" aria-label="'+name+' · '+e(p.theme)+'">'+icon(iconName)+'</a>'
  }
  return '<div class="pairNav"><strong>Look twice <small>'+pad(index)+' / '+String(series.length).padStart(2,'0')+'</small></strong>'+
   '<div class="pairScroll">'+adjacent(-1,'back','Previous pair')+rail()+adjacent(1,'arrow','Next pair')+'</div></div>'
 }

 function controls(){
  return html(roleNames,(name,i)=>'<fieldset><legend>'+e(name)+'</legend><div>'+html(studies,(g,j)=>
   btn('pickPair',e(g.name),'',g.key,name+' from '+g.name,'data-role="'+i+'" aria-pressed="'+(choices[i]===j)+'"')
  )+'</div></fieldset>')
 }
 function open(key,bits,navigate=false,position=''){
  const pair=series.find(p=>p.key===key)
  if(!pair)return false
  const seq=/^[01]{3}$/.test(bits)?bits:pair.recipe
  active=pair
  choices=Array.from(seq,Number)
  studies=[item(active.key),item(active.other)]
  hide()
  page='pair'
  queue=studies
  document.body.dataset.view=''
  document.title=active.question+' · Look twice · '+siteName
  if(navigate&&location.hash!=='#pair/'+key)history.pushState({},'','#pair/'+key)
  header()
  content.innerHTML=`<section class="paired">
   ${navigation()}
   <div class="pairHead"><div><h1>${e(active.question)}</h1>
    ${active.diagram?'<p>Move either slider to reveal the structure of both pictures.</p>':''}</div>
    <div class="sgLaunch">${signals.launch(active.key)}${btn('traces','<span></span>Trace the lines','traceSwitch','','','aria-pressed="false" aria-controls="pairArt"')}</div>
   </div>
   <div class="pairStage" id="pairArt">${html(studies,picture)}</div>
   <div class="pairLab">
    <div class="pairMix"><small>Try it on your project</small><h2>Borrow from both</h2>
     <p>${e(active.task)}</p>${controls()}
     <div class="line">${btn('blendPair','Use in Mixer '+icon('arrow'),'black')}${btn('brief','Get brief','outline','pair')}</div>
     <small>Opening the Mixer replaces your ingredients and clears their locks. Your content stays in place.</small>
    </div>
    <div class="pairProof">
     <div class="between"><label>Preview <select id="pairMedium">${options(Object.entries(mediumNames),S.medium)}</select></label>
      ${btn('copyPair',icon('copy')+' Share combination','text')}</div>
     <div class="stage"><div data-proof="pair">${proof(recipe())}</div></div>
     <small>${active.diagram?'Change the material to swap borders. Get brief includes a Border SVG in your colors. ':''}Links carry the styles${active.diagram?', slider position':''} and ingredient choices. Each reader sees their own project.</small>
    </div>
   </div>
   <div class="pairEnd"><h2>Look again</h2>${rail()}</div>
  </section>`
  amount=0
  if(active.diagram)reveal(/^(?:100|[0-9]{1,2})$/.test(position)?position:0)
  const strip=$('.pairNav .pairRail')
  const current=$('[aria-current]',strip)
  strip.scrollLeft=current.offsetLeft-(strip.clientWidth-current.offsetWidth)/2
  revealRecord($('[data-proof="pair"]'))
  content.focus({preventScroll:true})
  window.scrollTo(0,0)
  if(position==='edit'&&signals.enabled(active.key)){
   $('[data-act=openSignal]',content).focus({preventScroll:true})
   signals.open(active.key)
   const before=location.hash
   modal.addEventListener('close',()=>{
    if(page==='pair'&&location.hash===before)history.replaceState({},'',address())
   },{once:true})
  }
  return true
 }

 // Chromium treats a sibling file as a separate origin when browsing offline.
 if(location.protocol==='file:')document.addEventListener('click',async event=>{
  const link=event.target.closest('a[download][data-vector]')
  if(!link)return
  event.preventDefault()
  try{
   const svg=(await fetchKit()).vectors[link.dataset.vector]
   if(!svg)throw Error()
   download(link.download,svg,'image/svg+xml')
  }catch{
   toast('Could not load the offline export kit. Check that the app files are together.')
  }
 })

 function preview(){
  const stage=$('[data-proof="pair"]')
  stage.innerHTML=proof(recipe())
  revealRecord(stage)
 }
 document.addEventListener('change',event=>{
  if(event.target.classList.contains('diagramRange'))history.replaceState({},'',address())
  if(event.target.id!=='pairMedium'||page!=='pair')return
  S.medium=event.target.value
  persist()
  preview()
 })
 const actions={
  seePhoto:()=>reveal(0,true),
  seeDiagram:()=>reveal(100,true),
  saveDiagram:key=>download('design-style-library-'+key+'-diagram.svg',diagrams.draw(item(key)),'image/svg+xml'),
  traces:(_,b)=>{
   const on=$('#pairArt').classList.toggle('traced')
   b.setAttribute('aria-pressed',String(on))
  },
  pickPair:(key,b)=>{
   const role=+b.dataset.role
   choices[role]=studies.indexOf(item(key))
   for(const option of $$('button',b.parentElement))option.setAttribute('aria-pressed',String(option===b))
   history.replaceState({},'',address())
   preview()
  },
  copyPair:()=>copy(publicLink(address())),
  blendPair:()=>setMix(recipe())
 }
 return {find,invite,open,actions,recipe}
})()
