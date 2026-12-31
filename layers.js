/* A link carries a public drawing key and three visibility bits. Nothing is written to the project. */
const layers=(()=>{
 const series=guides.filter(g=>g.layers)
 const bits=()=>currentStudy.mask.join('')
 let currentStudy

 function fragment(){return '#layers/'+currentStudy.guide.key+'/'+bits()}
 function describe(g,mask){
  if(mask.every(Boolean))return g.art.alt
  const visible=g.layers.filter((_,i)=>mask[i]).map(([name])=>name.toLowerCase())
  return g.name+' study. '+(visible.length?'The base drawing shows '+visible.join(', ')+'.':'Base drawing with all optional layers removed.')
 }
 // Parse only the reviewed, bundled drawing. The visible image always renders in an img.
 function drawing(study,mask){
  if(mask.every(Boolean))return study.original
  const doc=study.doc.cloneNode(true)
  mask.forEach((on,i)=>{if(!on)doc.querySelector('#study-'+(i+1)).remove()})
  doc.querySelector('desc').textContent=describe(study.guide,mask)
  return new XMLSerializer().serializeToString(doc)
 }
 function uri(text){return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(text)}
 function isolate(i){return [0,1,2].map(n=>Number(n===i))}
 function wipe(){
  const slider=$('#partsSlider')
  const width=slider.value
  $('#partsArt').style.setProperty('--split',width+'%')
  slider.setAttribute('aria-valuetext',width+'% original, '+(100-width)+'% edited')
 }
 function compare(on){
  const button=$('[data-act=compareLayers]')
  button.setAttribute('aria-pressed',String(on))
  $('#partsArt').classList.toggle('comparing',on)
  $('#partsSlider').hidden=!on
  $('#partsSlider').value=50
  wipe()
 }
 function update(push=true){
  const study=currentStudy
  const {mask,guide:g}=study
  const all=mask.every(Boolean)
  $('.partsImage').src=uri(drawing(study,mask))
  $('.partsImage').alt=describe(g,mask)
  $$('.partsToggle').forEach((button,i)=>{
   button.setAttribute('aria-pressed',String(Boolean(mask[i])))
   button.querySelector('.partCheck').innerHTML=mask[i]?icon('check'):''
   button.closest('.partRow').classList.toggle('away',!mask[i])
  })
  const count=mask.reduce((a,b)=>a+b,0)
  $('.partsCount').textContent=count+' / 3 visible'
  $('[data-act=compareLayers]').disabled=all
  $('[data-act=resetLayers]').disabled=all
  if(all)compare(false)
  if(push)history.replaceState({},'',fragment())
 }
 function row(study,i){
  const [name,observation]=study.guide.layers[i]
  const thumb='<img alt="" src="'+uri(drawing(study,isolate(i)))+'">'
  return `<div class="partRow">
   ${btn('toggleLayer',thumb+'<span>'+e(name)+'</span><span class="partCheck"></span>','partsToggle',i,'Toggle '+name,'aria-pressed="true"')}
   ${btn('soloLayer','Solo','partsSolo',i,'Show only '+name)}
   <p>${e(observation)}</p></div>`
 }
 function pageMarkup(study){
  const g=study.guide
  return `<section class="partsPage">
   <div class="partsOver"><span>Open layers &nbsp; / &nbsp; ${pad(series.indexOf(g))} of ${pad(series.length-1)}</span>
    ${btn('detail','Read guide '+icon('arrow'),'text',g.key)}</div>
   <h1>${e(g.name)}</h1>
   <div class="partsLayout">
    <div class="partsWork">
     <div id="partsArt">
      <img class="partsImage" alt="${e(g.art.alt)}" src="${g.art.vector}">
      <img class="partsBefore" alt="" src="${g.art.vector}">
      <div class="partsDivider" aria-hidden="true"><span>↔</span></div>
      <input id="partsSlider" hidden type="range" min="0" max="100" value="50" aria-label="Reveal original from the left">
      <div class="partsLabels" aria-hidden="true"><span>Original</span><span>Edited</span></div>
     </div>
     <div class="partsControls">${btn('compareLayers','Compare original','outline','','','aria-pressed="false" disabled')}
      ${btn('shareLayers',icon('copy')+' Copy link','text')}
      ${btn('saveLayers',icon('download')+' Save SVG','black','','','disabled')}</div>
     <small class="partCredit">Original interpretation by Forma contributors · MIT. Your SVG includes the base and visible layers.</small>
    </div>
    <div class="partsPanel">
     <div class="between"><strong>Hide a layer or try it solo</strong>${btn('resetLayers','Reset','text','','','disabled')}</div>
     <div id="partRows"><p role="status">Loading drawing…</p></div>
     <div class="between"><small role="status" class="partsCount"></small>${route('pair/'+g.key,'Look twice '+icon('arrow'),'partsPair')}</div>
    </div>
   </div>
   <nav class="partsRail" aria-label="More layer studies">${html(series,entry=>
    '<a href="#layers/'+entry.key+'" '+(entry===g?'aria-current="page"':'')+'><img src="assets/covers/'+entry.key+'.webp" alt=""><span>'+e(entry.name)+'</span></a>')}</nav>
   <div class="partsSource"><div><h2>Try this</h2><p>${e(g.exercise)}</p></div>
    <div><h2>Source notes</h2>${html(g.refs,r=>'<p>'+external(r.url,r.name)+'<br>'+e(r.note)+'</p>')}</div>
   </div>
  </section>`
 }
 async function load(study){
  try{
   const kit=await fetchKit()
   if(study!==currentStudy||page!=='layers')return
   study.original=kit.vectors[study.guide.key]
   study.doc=new DOMParser().parseFromString(study.original,'image/svg+xml')
   if(study.doc.querySelector('parsererror')||![1,2,3].every(i=>study.doc.querySelector('#study-'+i)))throw Error()
   $('#partRows').innerHTML=html(study.guide.layers,(_,i)=>row(study,i))
   $('#partsSlider').oninput=wipe
   $('[data-act=saveLayers]').disabled=false
   update(false)
   $('.partsPage').classList.add('partsReady')
  }catch{
   if(study===currentStudy&&page==='layers'){
    $('#partRows').innerHTML='<p>Drawing controls unavailable. Check the offline kit and reopen this study. The original artwork is still available in the guide.</p>'
   }
  }
 }
 function open(key,mask,navigate=false){
  const guide=series.find(g=>g.key===key)
  if(!guide)return false
  currentStudy={guide,mask:Array.from(/^[01]{3}$/.test(mask)?mask:'111',Number)}
  hide()
  page='layers'
  queue=series
  document.body.dataset.view=''
  document.title=guide.name+' · Open layers · '+siteName
  const url='#layers/'+key+(mask?'/'+bits():'')
  if(navigate&&location.hash!==url)history.pushState({},'',url)
  header()
  content.innerHTML=pageMarkup(currentStudy)
  content.focus({preventScroll:true})
  window.scrollTo(0,0)
  load(currentStudy)
  return true
 }
 const actions={
  toggleLayer:i=>{currentStudy.mask[i]^=1;update()},
  soloLayer:i=>{currentStudy.mask=isolate(+i);update()},
  resetLayers:()=>{currentStudy.mask=[1,1,1];update()},
  compareLayers:(_,button)=>{
   const on=button.getAttribute('aria-pressed')!=='true'
   compare(on)
   if(on)$('#partsSlider').focus({preventScroll:true})
  },
  shareLayers:()=>copy(publicLink(fragment())),
  saveLayers:()=>download('design-style-library-'+currentStudy.guide.key+'-'+bits()+'.svg',drawing(currentStudy,currentStudy.mask),'image/svg+xml')
 }
 return {open,actions}
})()
