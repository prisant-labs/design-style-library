/* Print Room. Only bundled SVG documents are parsed. Draft words go into text nodes,
   never into the hash, browser storage or the active project. */
const printRoom=(()=>{
 const series=guides.filter(g=>g.printRoom)
 const inks=[
  ['Original',null],
  ['Cobalt',['#142353','#fff9df','#d73e27','#679dce']],
  ['Fig',['#35233f','#fff0e1','#ac2757','#b6cc88']],
  ['Clay',['#332821','#fff0ca','#a72c19','#d99857']],
  ['Carbon',['#181818','#f9f8f2','#555555','#adada9']]
 ]
 const examples=[['Moonrise','Winter edition'],['Marea','Estudio de diseño'],['Orbit','Open Sundays'],['Poppy','Botanical society']]
 const draft={title:'',caption:'',ink:0}
 const measure=document.createElement('canvas').getContext('2d')
 const uri=svg=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
 const papers=new Map()
 let visit=0,edition=0,focused='',sequence=[],example=0
 function textOnly(value){
  const clean=String(value).replace(/[\u0000-\u001f\ufffe\uffff]/g,' ').trim()
  return clean.toWellFormed?clean.toWellFormed():Array.from(clean,c=>c.length===1&&/[\ud800-\udfff]/.test(c)?'�':c).join('')
 }
 function fit(node,words){
  const size=+node.getAttribute('font-size')
  const track=+node.getAttribute('letter-spacing')||0
  const style=node.getAttribute('font-style')||'normal'
  measure.font=style+' '+node.getAttribute('font-weight')+' '+size+'px '+node.getAttribute('font-family')
  const metrics=measure.measureText(words)
  const width=metrics.width+Array.from(words).length*track
  const height=metrics.actualBoundingBoxAscent+metrics.actualBoundingBoxDescent
  const scale=Math.min(1,Number(node.dataset.width)/Math.max(1,width*1.045),size*.83/Math.max(1,height))
  node.setAttribute('font-size',size*scale)
  node.setAttribute('letter-spacing',track*scale)
  const center=Number(node.getAttribute('y'))-size*.35
  node.setAttribute('y',center+scale*(metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)/2)
  if(node.hasAttribute('stroke-width'))node.setAttribute('stroke-width',+node.getAttribute('stroke-width')*scale)
  node.textContent=words
  return size*scale
 }
 function compose(g){
  const paper=papers.get(g.key)
  const doc=paper.source.cloneNode(true)
  const palette=inks[draft.ink][1]
  const title=textOnly(draft.title),caption=textOnly(draft.caption)
  let small=false
  if(palette){
   for(const node of doc.querySelectorAll('[fill],[stroke]')){
    for(const attr of ['fill','stroke']){
     const index=g.printRoom.inks.indexOf(node.getAttribute(attr))
     if(index!==-1)node.setAttribute(attr,palette[index])
    }
   }
  }
  for(const node of doc.querySelectorAll('text[data-print]')){
   // The poster's fourth ink is a dark ground in the original and a light tint in the sets.
   if(palette&&g.key==='sachplakat'){
    node.setAttribute('fill',palette[0])
    if(node.hasAttribute('stroke'))node.setAttribute('stroke',palette[0])
   }
   const words=node.dataset.print==='title'?title:caption
   if(words&&fit(node,words)<16)small=true
  }
  const read=name=>doc.querySelector('[data-print="'+name+'"]').textContent
  const words=read('title')+' · '+read('caption')
  const alt=g.printRoom.description+' Lettering: '+words+'.'
  doc.querySelector('title').textContent=g.name+' · '+words
  doc.querySelector('desc').textContent=alt
  const svg=new XMLSerializer().serializeToString(doc)
  return {svg,alt,src:uri(svg),small}
 }
 function paint(){
  const room=$('.printRoom')
  if(page!=='print-room'||!room||!room.classList.contains('ready'))return
  let small=0
  for(const g of sequence){
   const proof=compose(g)
   papers.get(g.key).proof=proof
   const image=$('.printCard[data-key="'+g.key+'"] img',room)
   image.alt=proof.alt
   image.src=proof.src
   if(modal.open&&g.key===focused&&modal.classList.contains('printDialog')){
    const large=$('.printLarge img',modal)
    large.alt=proof.alt
    large.src=proof.src
   }
   if(proof.small)small++
  }
  $('#printAdvice').textContent=small?'Small lettering on '+small+(small===1?' print.':' prints.')+' Try fewer words.':'Blank lines keep the original lettering.'
  for(const b of $$('[data-act=printInk]',room))b.setAttribute('aria-pressed',String(+b.dataset.id===draft.ink))
 }
 function words(title,caption){
  draft.title=$('#printTitle').value=title
  draft.caption=$('#printCaption').value=caption
  paint()
 }
 function fields(prefix){
  return `<div class="printFields">
   <label>Title<input autocomplete="off" spellcheck="false" maxlength="32" id="${prefix}Title" value="${e(draft.title)}" placeholder="Short title"></label>
   <label>Second line<input autocomplete="off" spellcheck="false" maxlength="42" id="${prefix}Caption" value="${e(draft.caption)}" placeholder="A caption"></label>
  </div>`
 }
 function edit(event){
  const inputs=event.target.closest('.printFields')
  if(!inputs)return
  const [title,caption]=$$('input',inputs)
  draft.title=title.value
  draft.caption=caption.value
  if(modal.open){
   $('#printTitle').value=draft.title
   $('#printCaption').value=draft.caption
  }
  cancelAnimationFrame(edition)
  edition=requestAnimationFrame(paint)
 }
 function palette(){
  return html(inks,([name,colors],i)=>{
   const sample=colors||['#cf3025','#ffbc31','#163a33','#6da69a']
   return btn('printInk','<span aria-hidden="true">'+html(sample,c=>'<i style="background:'+c+'"></i>')+'</span>'+name,
    'printInks',i,'', 'aria-pressed="'+(i===draft.ink)+'"')
  })
 }
 function card(g){
  return `<article class="printCard" data-key="${g.key}">
   ${btn('printFocus','<img src="'+g.art.vector+'" alt="'+e(g.art.alt)+'"><span>'+icon('expand')+'</span>','printPicture',g.key,'Enlarge '+g.name)}
   <div class="printFoot">${btn('detail',e(g.name)+icon('out'),'printGuide',g.key)}
    ${btn('printSVG',icon('download')+' SVG','printLink',g.key,'Save '+g.name+' as SVG')}
   </div>
  </article>`
 }
 function frame(){
  return `<section class="printRoom">
   <div class="printTop"><div><h1>Print Room</h1><p>Set the same words in six different illustrations.</p></div>
    ${btn('printSheet',icon('download')+' Save all six','black','','Save a printable HTML sheet of all six designs','disabled')}
   </div>
   <fieldset class="printBar" disabled><legend class="printHidden">Edit all six designs</legend>
    ${fields('print')}
    <div class="printOptions">
     <strong>Inks</strong><div class="inkList">${palette()}</div>
    </div>
    <div class="printTools">
     ${btn('printExample',icon('dice')+' Try a phrase','text')}
     ${btn('printProject','Use project title','text')}
     ${btn('printReset','Reset','text')}
     <small id="printAdvice" role="status">Loading drawings…</small>
    </div>
   </fieldset>
   <div class="printGrid">${html(sequence,card)}</div>
   <div class="printNote"><p>Open a picture for a closer look or a PNG. The sheet is an offline HTML file you can print. SVGs keep the text editable.</p>
    <p>These are original studies by Forma contributors, shared under the MIT license. Your words stay in this tab until you reset or reload. Downloads include your edits.</p></div>
  </section>`
 }
 async function load(id){
  try{
   const kit=await fetchKit()
   if(id!==visit||page!=='print-room')return
   for(const g of series){
    if(papers.has(g.key))continue
    const source=new DOMParser().parseFromString(kit.vectors[g.key],'image/svg+xml')
    if(source.querySelector('parsererror')||!['title','caption'].every(k=>source.querySelector('[data-print="'+k+'"]')))throw Error()
    papers.set(g.key,{source})
   }
   $('.printRoom').classList.add('ready')
   paint()
   $('.printBar').disabled=false
   $('[data-act=printSheet]').disabled=false
  }catch{
   if(id!==visit||page!=='print-room')return
   $('.printRoom').classList.remove('ready')
   $('#printAdvice').textContent='Could not load the drawing kit. Keep the offline files together, then reload.'
  }
 }
 function open(key,navigate=false){
  const first=series.find(g=>g.key===key)
  sequence=first?[first,...series.filter(g=>g!==first)]:series
  hide()
  queue=sequence
  page='print-room'
  document.title='Print Room · '+siteName
  document.body.dataset.view=''
  const fragment='#print-room'+(first?'/'+first.key:'')
  if(navigate&&location.hash!==fragment)history.pushState({},'',fragment)
  header()
  content.innerHTML=frame()
  content.focus({preventScroll:true})
  window.scrollTo(0,0)
  const room=$('.printRoom')
  room.addEventListener('input',edit)
  load(++visit)
 }
 function focus(key){
  if(!papers.get(key)?.proof)return
  paint()
  focused=key
  const g=item(key),proof=papers.get(key).proof
  current=null
  show(g.name,`<div class="printLarge">
    <img src="${proof.src}" alt="${e(proof.alt)}">
    <div><small>${e(inks[draft.ink][0])} inks · Edits apply to all six</small>
     ${fields('proof')}
     <p>${e(g.printRoom.tip)}</p>
     <div class="line">${btn('printSVG',icon('download')+' Save SVG','black',key)}
     ${btn('printPNG',icon('download')+' Save PNG','outline',key)}</div>
     <small>Editable SVG or 2700 × 1800 PNG</small>
     <div class="line">${btn('detail','Read guide '+icon('arrow'),'text',key)} ${saveButton(key)}</div>
    </div></div>`,'wide printDialog',ib('printPrev','back','Previous illustration')+ib('printNext','arrow','Next illustration'))
  $('.printFields',modal).addEventListener('input',edit)
 }
 function step(delta){
  const i=sequence.findIndex(g=>g.key===focused)
  focus(sequence[(i+delta+sequence.length)%sequence.length].key)
  $('[data-act="'+(delta>0?'printNext':'printPrev')+'"]',modal).focus({preventScroll:true})
 }
 document.addEventListener('keydown',event=>{
  if(!modal.open||!modal.classList.contains('printDialog')||event.target.matches('input')||event.altKey||event.ctrlKey||event.metaKey)return
  if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
   event.preventDefault()
   step(event.key==='ArrowLeft'?-1:1)
  }
 })
 function saveSheet(){
  paint()
  const cards=html(sequence,g=>{
   const proof=papers.get(g.key).proof
   return '<figure><img alt="'+e(proof.alt)+'" src="'+proof.src+'"><figcaption>'+e(g.name)+'</figcaption></figure>'
  })
  const documentText=`<!doctype html><html lang="en"><head><meta charset="utf-8">
   <meta name="viewport" content="width=device-width,initial-scale=1">
   <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'">
   <title>Print Room · Design Style Library</title>
   <style>*{box-sizing:border-box}body{margin:3vw auto;width:94%;max-width:1300px;background:#faf9f6;color:#151515;font:15px Arial,sans-serif}
   h1{font-size:28px;letter-spacing:-1px}main{display:grid;grid-template-columns:repeat(2,1fr);gap:1.5em}
   figure{margin:0;break-inside:avoid}img{display:block;width:100%}figcaption{margin-top:.45em;font-weight:bold}
   footer{margin-top:2em;font-size:12px}pre{white-space:pre-wrap} @media screen and (max-width:620px){main{grid-template-columns:1fr}}
   @page{size:A4 portrait;margin:12mm}@media print{body{margin:0;width:100%;background:white;font-size:10pt}main{gap:6mm}h1{font-size:16pt}details{display:none}footer{font-size:8pt}}</style></head>
   <body><h1>Design Style Library / Print Room · ${inks[draft.ink][0]} inks</h1><main>${cards}</main>
   <footer>Original illustrations by Forma contributors · MIT. Lettering and colors may have been changed. The maps are fictional.
   <details><summary>Illustration license</summary><pre>${e(LIBRARY.diagramLicense)}</pre></details></footer></body></html>`
  download('design-style-library-print-room.html',documentText,'text/html')
 }
 async function savePNG(key){
  paint()
  const image=$('.printLarge img',modal)
  if(!image)return
  try{
   await image.decode()
   const canvas=document.createElement('canvas')
   canvas.width=2700
   canvas.height=1800
   canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height)
   const link=document.createElement('a')
   link.download='design-style-library-'+key+'.png'
   link.href=canvas.toDataURL('image/png')
   link.click()
  }catch{toast('PNG unavailable. Try the editable SVG.')}
 }
 const actions={
  printExample:()=>words(...examples[example++%examples.length]),
  printProject:()=>{
   const p=project()
   if(p.title.length>32||p.subtitle.length>42){toast('Project text is too long. Enter a shorter title and caption.');return}
   words(p.title,p.subtitle)
  },
  printReset:()=>{draft.ink=0;words('','')},
  printInk:i=>{draft.ink=Number(i);paint()},
  printSVG:key=>{
   paint()
   if(papers.get(key)?.proof)download('design-style-library-'+key+'-print.svg',papers.get(key).proof.svg,'image/svg+xml')
  },
  printSheet:saveSheet,printPNG:savePNG,printFocus:focus,printPrev:()=>step(-1),printNext:()=>step(1)
 }
 return {open,actions}
})()
