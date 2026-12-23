/* A comparison has two public keys and three choices. Shared links omit project content. */
const pairs=(()=>{
 const series=LIBRARY.pairs
 const find=key=>series.find(p=>p.key===key||p.other===key)
 let active,studies,choices
 const recipe=()=>choices.map(i=>studies[i].key)

 function invite(key){
  const pair=find(key)
  if(!pair)return ''
  const neighbor=item(pair.key===key?pair.other:pair.key)
  return route('pair/'+pair.key,artView(neighbor)+'<span><small>Look twice · '+e(neighbor.name)+'</small>'+e(pair.question)+'</span>'+icon('arrow'),'pairInvite')
 }

 function picture(g,index){
  const d=e(active.traces[index])
  const src=g.art.vector||'assets/covers/'+g.key+'.webp'
  const overlay='<svg class="trace" viewBox="0 0 300 200" aria-hidden="true"><path d="'+d+'"/><path d="'+d+'"/></svg>'
  const source=g.look?external(item(g.art.work).url,'Cleveland Museum of Art · CC0'):g.art.vector?
   '<a data-vector="'+g.key+'" href="'+src+'" download="forma-'+g.key+'.svg">'+icon('download')+' Editable SVG</a>':'AI illustration'
  return `<article>
   ${btn('inspect','<img src="'+src+'" alt="'+e(g.art.alt||g.look||g.name)+'">'+overlay+'<span>'+icon('focus')+'</span>','pairPicture',g.key,'Inspect '+g.name)}
   <div class="pairName">${btn('detail',e(g.name)+icon('arrow'),'name',g.key)}${saveButton(g.key)}</div>
   <p>${e(active.reads[index])}</p><small>${source}${g.layers?route('layers/'+g.key,'Open layers '+icon('arrow'),'layerLink'):''}</small>
  </article>`
 }
 const rail=()=>'<div class="pairRail" role="navigation" aria-label="Visual pairs">'+html(series,p=>
  '<a href="#pair/'+p.key+'" '+(p===active?'aria-current="page"':'')+'><img src="assets/covers/'+p.key+'.webp" alt="">'+e(p.theme)+'</a>')+'</div>'

 function controls(){
  return html(roleNames,(name,i)=>'<fieldset><legend>'+e(name)+'</legend><div>'+html(studies,(g,j)=>
   btn('pickPair',e(g.name),'',g.key,name+' from '+g.name,'data-role="'+i+'" aria-pressed="'+(choices[i]===j)+'"')
  )+'</div></fieldset>')
 }
 function open(key,bits,navigate=false){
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
  document.title=active.question+' · Look twice · Forma'
  if(navigate&&location.hash!=='#pair/'+key)history.pushState({},'','#pair/'+key)
  header()
  content.innerHTML=`<section class="paired">
   <div class="pairNav"><strong>Look twice <small>${pad(series.indexOf(active))} / ${String(series.length).padStart(2,'0')}</small></strong>${rail()}</div>
   <div class="pairHead"><h1>${e(active.question)}</h1>
    ${btn('traces','<span></span>Trace the lines','traceSwitch','','','aria-pressed="false" aria-controls="pairArt"')}
   </div>
   <div class="pairStage" id="pairArt">${html(studies,picture)}</div>
   <div class="pairLab">
    <div class="pairMix"><small>Try it on your project</small><h2>Borrow from both</h2>
     <p>${e(active.task)}</p>${controls()}
     <div class="line">${btn('blendPair','Use in Mixer '+icon('arrow'),'black')}${btn('brief','Get brief','outline','pair')}</div>
     <small>Opening the Mixer replaces all three ingredients and clears their locks. Your content stays in place.</small>
    </div>
    <div class="pairProof">
     <div class="between"><label>Preview <select id="pairMedium">${options(Object.entries(mediumNames),S.medium)}</select></label>
      ${btn('copyPair',icon('copy')+' Share combination','text')}</div>
     <div class="stage"><div data-proof="pair">${proof(recipe())}</div></div>
     <small>Links carry the two styles and your ingredient choices. Each reader sees their own project.</small>
    </div>
   </div>
   <div class="pairEnd"><h2>Look again</h2>${rail()}</div>
  </section>`
  revealRecord($('[data-proof="pair"]'))
  content.focus({preventScroll:true})
  window.scrollTo(0,0)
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
  if(event.target.id!=='pairMedium'||page!=='pair')return
  S.medium=event.target.value
  persist()
  preview()
 })
 const actions={
  traces:(_,b)=>{
   const on=$('#pairArt').classList.toggle('traced')
   b.setAttribute('aria-pressed',String(on))
  },
  pickPair:(key,b)=>{
   const role=+b.dataset.role
   choices[role]=studies.indexOf(item(key))
   for(const option of $$('button',b.parentElement))option.setAttribute('aria-pressed',String(option===b))
   history.replaceState({},'','#pair/'+active.key+'/'+choices.join(''))
   preview()
  },
  copyPair:()=>copy(publicLink('#pair/'+active.key+'/'+choices.join(''))),
  blendPair:()=>setMix(recipe())
 }
 return {find,invite,open,actions,recipe}
})()
