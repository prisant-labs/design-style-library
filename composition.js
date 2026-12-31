/* Poster Bench. Three original drawings, each composed around one variable.
   Use a separate SVG document per proof so paint servers and masks are local. */
const posterBench=(()=>{
 const keys=['swiss-style','art-nouveau','wood']
 const study=k=>item(k).poster
 const initial=()=>keys.map(k=>study(k).initial)
 const meter=document.createElement('canvas').getContext('2d')
 const fallback='Hidden Flora'
 const clean=s=>Array.from(String(s).replace(/[\u0000-\u001f\ufffe\uffff]/g,' '),c=>
  c.length===1&&/[\ud800-\udfff]/.test(c)?'�':c).join('').trim().replace(/\s+/g,' ')
 // Shared word() escapes the lettering before it enters the SVG.
 let draft=null,order=keys,steps=initial(),mono=false,trace=false,enlarged='',mistake=false
 const amount=k=>steps[keys.indexOf(k)]
 const label=(key,n)=>key==='swiss-style'?'Col. '+(n+1):key==='wood'?(44+n)+'%':n+'%'
 const uri=s=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s)
 function lettering(){
  // Split at the most balanced space. Keep a long unbroken word intact.
  const title=clean(draft.title)||fallback,caption=clean(draft.line)
  const words=title.split(' ')
  const breaks=words.slice(1).map((_,i)=>[
   words.slice(0,i+1).join(' '),words.slice(i+1).join(' ')
  ])
  let small=false
  function fit(text,x,y,w,height,limit,color,family,weight,center,track){
   meter.font=weight+' 100px '+family
   const width=s=>meter.measureText(s).width+Array.from(s).length*track
   const longest=a=>Math.max(...a.map(width))
   const candidates=text==='title'?(breaks.length?breaks:[[title]]):[[caption]]
   const lines=candidates.reduce((a,b)=>longest(a)<=longest(b)?a:b)
   const metrics=lines.map(l=>meter.measureText(l))
   const up=Math.max(72,...metrics.map(m=>m.actualBoundingBoxAscent))
   const down=Math.max(3,...metrics.map(m=>m.actualBoundingBoxDescent))
   const lead=up+down+9
   const total=up+down+(lines.length-1)*lead
   const scale=Math.min(limit/100,w*.96/Math.max(1,longest(lines)),height/total)
   if(lines[0]&&scale<(text==='title' ? .32 : .16))small=true
   return html(lines,(l,i)=>l?word(l,x,y+(up-total/2+i*lead)*scale,100*scale,color,family,weight,center?'middle':'start',track*scale):'')
  }
  return {title,caption,fit,small:()=>small}
 }
 function traceLine(d){
  return `<g data-trace="true">${path(d,'none','#fff',7)}<path d="${d}" fill="none" stroke="#1243b7" stroke-width="3" stroke-dasharray="9 5"/></g>`
 }
 const traceAxis=d=>`<g data-trace="true">${path(d,'none','#fff',9)}${path(d,'none','#1243b7',5)}</g>`
 function swiss(n,letters,carbon,marks,error){
  const [paper,black,red]=carbon?['#f6efdc','#171a18','#51534c']:['#f3f0e6','#131414','#f33218']
  const x=44+64*n,w=556-x,base=error?x+32:x
  const blades=times(5,i=>{
   const y=287+78*i
   const right=w*(1.18-.12*i),left=(x+36)*(.56+.15*i)
   return path(`M${x} ${y+76}v-15Q${x+right*.27} ${y-32} ${x+right} ${y-12}Q${x+right*.65} ${y+76} ${x} ${y+76}Z`,red)+
    path(`M${x} ${y+76}Q${x-left*.7} ${y+76} ${x-left} ${y-12}Q${x-left*.1} ${y-10} ${x} ${y+76}Z`,black)
  })
  const ticks=times(9,i=>line(44+i*64,686,44+i*64,i===n?708:695,black,i===n?5:2))
  return box(0,0,600,780,paper)+blades+
   line(44,29,556,29,black,5)+line(44,686,556,686,black,3)+ticks+
   letters.fit('title',x,152,w,205,142,black,fonts.grotesk,700,false,-5)+
   letters.fit('caption',base,731,556-base,38,24,black,fonts.grotesk,700,false,-1)+
   (marks?traceLine(times(9,i=>`M${44+i*64} 21V762`))+traceAxis(`M${x} 21V762`):'')
 }
 function nouveau(n,letters,carbon,marks,error){
  const [green,paper,gold,leaf,dust,rose,light]=carbon?
   ['#191b18','#fff8e1','#d7d2c0','#434641','#8c8b80','#9a988b','#f4edd7']:
   ['#0c3434','#fff0c8','#ecbc68','#215958','#81a68a','#cb5640','#ffab71']
  const gap=72+n*.95,bend=error?246:gap
  const mirror=s=>s+group(s,'translate(600 0) scale(-1 1)')
  const flower=(x,y,r,angle)=>{
   const petal=path('M0 0C-7-17-47-14-37-50Q-32-76-8-68Q8-79 20-64Q51-64 38-36Q30-11 0 0Z',rose,green,3)+
    path('M-34-48Q-32-65-9-64Q7-75 16-60Q38-61 36-47','none',light,4)+
    times(5,i=>spin(path('M0-17Q4-33 0-52','none',green,1.5,.55),i*14-28,0,0))
   return group(times(5,i=>spin(petal,i*72,0,0))+circ(0,0,19,green,gold,2)+
    times(12,i=>spin(circ(0,12,2.6,gold),i*30,0,0))+circ(0,0,6,dust),`translate(${x} ${y}) rotate(${angle}) scale(${r})`)
  }
  const arch=path('M34 746V284A266 250 0 0 1 566 284V746Z',leaf,gold,4)+
   times(3,i=>circ(300,268,211+i*10,'none',gold,i===0?5:2))+
   circ(300,268,205,gold)+times(62,i=>spin(line(300,67,300,160,green,2,.8),i*360/62,300,268))+
   circ(300,268,177,green,gold,3)+circ(300,268,165,'none',gold,2)+
   times(28,i=>spin(circ(300,96,2.6,gold),i*360/28,300,268))
  const stem=`M300 741C204 736 16 694 58 563C76 507 ${bend} 456 ${bend} 375C${bend} 279 29 291 61 190Q77 142 126 159`
  const inside=`M302 742H48L58 563C76 507 ${bend} 456 ${bend} 375C${bend} 279 29 291 61 190Q81 124 170 172Q256 210 300 139Z`
  const curl=`M300 715C170 693 32 601 150 550C231 515 210 637 156 612C121 595 157 555 168 580`
  function vine(curve,width){
   return path(curve,'none',green,width+5)+path(curve,'none',gold,width)+path(curve,'none',green,width*.54)
  }
  const leaves=times(7,i=>group(
   path('M0 0Q-2-64 75-103Q35-77 41-45Q45-17 0 0Z',i%2?leaf:dust,green,3)+
   path('M0 0Q24-19 39-68','none',gold,2),
   `translate(${65+i*3} ${719-i*9}) rotate(${-43+i*19}) scale(${1.28-i*.04})`))
  const ornament=mirror(path(inside,green)) + mirror(
   path(`M43 354Q53 307 ${bend-16} 373Q${bend-16} 419 43 495Q66 405 43 354Z`,dust,gold,2)+
   path(`M44 492Q${bend+2} 359 45 347`,'none',green,3)+
   vine(stem,13)+leaves+vine(curl,9)+
   path('M40 750Q296 759 208 635Q280 674 291 748Z',leaf,gold,3)+
   vine('M291 232C179 238 174 98 273 123C322 138 260 206 239 165Q235 151 256 148',8)+
   flower(109,190,.96,-15)+flower(202,127,.49,25)+flower(116,621,.81,27))
  const divider=mirror(path('M296 488Q227 474 169 488Q224 502 296 488',gold)+
   circ(157,488,4,gold))+path('M300 475L311 488L300 501L289 488Z',gold,green,3)
  return box(0,0,600,780,green)+arch+ornament+box(17,17,566,746,'none',0,gold,3)+
   box(32,742,536,8,green)+line(32,746,568,746,gold,4)+
   path('M300 173Q285 197 300 225Q315 197 300 173Z',gold)+divider+
   flower(300,638,1.04,0)+
   letters.fit('title',300,360,570-2*gap,187,114,paper,fonts.book,400,true,-3)+
   letters.fit('caption',300,525,275,34,23,paper,fonts.book,400,true,.2)+
   (marks?traceAxis(stem)+group(traceAxis(stem),'translate(600 0) scale(-1 1)')+traceLine(`M${bend+15} 258H${585-bend}V460H${bend+15}Z`):'')
 }
 function wood(n,letters,carbon,marks,error){
  const [paper,ink,sky,water,red,mist,ridge,shoal]=carbon?
   ['#f8efd8','#141712','#bcbab0','#777971','#6f726e','#bdbdae','#8b8e85','#40413d']:
   ['#faedcd','#0d2d40','#93bfc4','#438090','#d95033','#adc3b6','#578294','#204c63']
  const bands=`<defs>
   <linearGradient id="sky" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset=".52" stop-color="${paper}"/></linearGradient>
   <linearGradient id="sea" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset=".25" stop-color="${water}"/><stop offset="1" stop-color="${ink}"/></linearGradient>
   <clipPath id="window"><rect x="20" y="20" width="560" height="740"/></clipPath>
  </defs>`
  const air=box(20,20,560,430,'url(#sky)')+circ(476,201,79,red)+
   times(3,i=>box(358+i*35,221+i*11,260,3+i,paper,2))+
   times(4,i=>group(path('M-19-6Q-3-5 0 0Q8-12 21-11Q12-9 1 5Q-9-4-19-6Z',ink),
    `translate(${255+i*36} ${319-(i%2)*16-i*9}) scale(${1-i*.13})`))
  const hills=path('M0 269L62 275L81 289L103 284L186 337L237 342L270 350L310 351L400 314L415 316L462 300L531 316L582 295L600 287V440H0Z',mist)+
   path('M0 291Q71 297 140 351L202 358L296 396L374 372L409 370L429 361L476 353L506 335L520 339L564 321L600 322V441H0Z',ridge)+
   path('M22 311L144 369L211 379L303 414L365 402L425 402L483 381L558 372L600 350V434H0Z',shoal)+
   times(60,i=>{
    const x=434+i*3,y=405-(x-434)*.28+3*Math.cos(i*.35)
    return group(path('M-4 2L-2-5L-4-5L-1-10H-2L0-15L2-10H1L4-5L2-5L4 2Z',shoal),`translate(${x} ${y}) scale(${1+Math.cos(i*5)*.5})`)
   })+box(20,427,560,350,'url(#sea)')+line(20,427,580,427,ink,3)
  const ripples=times(124,i=>{
   const y=431+(i*43)%328,x=(i*229)%622-34
   return group(path(`M0 0q${11+i%13} -4 ${30+i%57} -1q-24 2 -45 2Z`,i%4?paper:ink,'none',0,.28+.36*(i%3)/2),`translate(${x} ${y})`)
  })
  const boat=path('M336 511Q366 520 422 507L403 521H351Z',ink)+
   line(375,442,375,517,ink,3)+path('M378 449Q407 476 405 502L377 505Z',paper,ink,2)+
   times(5,i=>line(379,466+i*7,391+i*2.8,464+i*7,ink,1,.6))+
   line(373,450,346,515,ink,1.5)+
   times(7,i=>line(347+i*4,526+i*7,415-i*5,526+i*7,i%2?ink:paper,2.5,.72))
  const reed='M10 771Q17 382 179 196'
  const spikes=times(16,i=>{
   const x=i*4,y=754-i%4*27
   const tip=42+Math.sin(i*7)*98+i*8,end=218+(i*79)%433
   return path(`M${x} ${y+36}Q${x+12} ${end-36} ${tip} ${end}Q${x+38} ${end+74} ${x+13} ${y+54}Z`,ink,sky,1)
  })
  const plumes=times(3,i=>group(
   path(reed,'none',ink,4)+path('M159 221Q173 160 240 125Q194 197 159 221Z',ink)+
   times(25,j=>group(path('M0 0Q-12 4-27 1M0 0Q-3 9-15 21','none',ink,2),`translate(${235-j*3} ${129+j*3.7}) rotate(-23)`)),
   `rotate(${i*12} 12 771) translate(${i*4} 0) scale(1 ${1-i*.15}) translate(0 ${i*120})`))
  const scale=(44+n)/100
  const near=`translate(${-15-n*.65} 781) scale(${scale*.65} ${scale*.5}) translate(0 -770)`
  const blade=path('M144 786Q250 442 487 467Q247 502 173 786Z',ink)
  const front=group(spikes+plumes,near)+
   group(blade,`translate(${error?0:-80} ${error?0:225})`)+
   path('M611 510Q536 659 525 760Q512 666 611 510M612 560Q586 693 556 770H620Z',ink)+
   path('M600 665Q443 569 311 637Q456 591 581 758L600 771Z',ink,sky,2)+
   times(5,i=>path(`M604 ${681+i*11}Q462 ${585+i*4} ${321+i*14} ${635-i}`,'none',sky,1.5))
  const guides=traceAxis(`M20 427H580`)+group(traceAxis(reed),near)+traceLine('M441 491a62 62 0 1 0 0 1Z')
  const title=letters.fit('title',54,137,327,174,104,ink,fonts.book,700,false,-3)
  const caption=letters.fit('caption',54,258,310,30,19,ink,fonts.book,400,false,.4)
  return bands+box(0,0,600,780,paper)+`<g clip-path="url(#window)">${air+hills+ripples+boat+front+title+caption+(marks?guides:'')}</g>`+
   box(20,20,560,740,'none',0,ink,3)
 }
 const draw={'swiss-style':swiss,'art-nouveau':nouveau,wood}
 function proof(key,n=amount(key),marks=false,error=false){
  const p=study(key),letters=lettering(),title=item(key).name+' · '+letters.title
  const art=draw[key](n,letters,mono,marks,error)
  const alt=[title,letters.caption,p.control+' '+label(key,n),p.description,mono?'One ink':'',marks?p.trace:'',error?p.mistake:''].filter(Boolean).join(' · ')
  const refs=p.sources.map(([name,url])=>name+' '+url).join('\n')
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="780" viewBox="0 0 600 780">
  <title>${e(title)}</title><desc>${e(alt+'\n'+p.test+'\n'+refs)}</desc>
  <metadata>${e(LIBRARY.diagramLicense)}</metadata>${art}</svg>`
  return {svg,alt,src:uri(svg),small:letters.small()}
 }
 const state=()=>`#compose/${order[0]}/${steps.join('-')}/${mono?'mono':'color'}${trace?'/trace':''}`
 function setRoute(){
  if(location.hash!==state())history.replaceState({},'',state())
 }
 function seed(){
  const {title,subtitle}=project()
  if(title.length>36||subtitle.length>56)return {title:fallback,line:'A pocket guide to the river path',sample:true}
  return {title,line:subtitle}
 }
 const views=()=>btn('cpMono',icon('mix')+' One ink','outline','','','aria-pressed="'+mono+'"')+
  btn('cpTrace',icon('grid')+' Trace','outline','','','aria-pressed="'+trace+'"')
 function control(k){
  const p=study(k)
  return `<label class="cpRange">
   <span>${e(p.control)}<b>${label(k,amount(k))}</b></span>
   <input type="range" aria-label="${e(p.control)}" min="0" max="${p.maximum}" value="${amount(k)}" data-knob="${k}">
   <small><span>${e(p.ends[0])}</span>${e(p.ends[1])}</small>
  </label>`
 }
 function tile(k){
  const name=e(item(k).name)
  return `<article class="cpCard" data-key="${k}">
   ${btn('cpLook','<img width="600" height="780" alt=""><span>'+icon('expand')+'</span>','cpArt',k,'Study '+item(k).name)}
   <div class="between"><h2>${name}</h2>${btn('cpLook','Study & save '+icon('arrow'),'text',k)}</div>
   ${control(k)}
   <p class="cpReading" hidden>${e(study(k).trace)}</p>
  </article>`
 }
 function frame(){
  return `<section class="cpBench">
   <div class="between cpHead"><div><h1>Poster Bench</h1><p>One title, three compositions. Open a print to take it apart.</p></div>
    <div class="line">${btn('cpShare',icon('copy')+' Copy settings link','text')}${btn('cpWall',icon('expand')+' Platform test','outline')}${btn('cpBook',icon('download')+' Save folio','black')}</div>
   </div>
   <div class="cpTools">
    <label>Title<input type="text" id="cpTitle" autocomplete="off" maxlength="36" placeholder="Hidden Flora" value="${e(draft.title)}"></label>
    <label>Caption<input type="text" id="cpLine" autocomplete="off" maxlength="56" placeholder="Optional" value="${e(draft.line)}"></label>
    <div class="line">${btn('cpProject','Use project','text')}${btn('cpExample',icon('dice')+' Try a phrase','text')}</div>
    <div class="line">${views()}${btn('cpReset','Reset layout','text')}</div>
   </div>
   <div id="cpAdvice" role="status"></div>
   <div class="cpJump">${html(order,k=>btn('cpJump','<img alt="">'+e(item(k).name),'',k))}</div>
   <div class="cpGrid">${html(order,tile)}</div>
   <div class="cpNotes"><p>These are original interpretations. The four-page HTML folio includes a contact sheet and three studies you can print. Open any poster for an editable SVG or a large PNG.</p>
   <p>Words stay in this tab. Downloads contain your lettering. The link shares only the layout and display choices. Trace marks and deliberate mistakes stay on screen.</p></div>
  </section>`
 }
 function paint(changed=''){
  if(page!=='compose')return
  const zoom=modal.open&&modal.classList.contains('cpDialog')
  for(const k of keys){
   if(changed&&k!==changed)continue
   const picture=proof(k,amount(k),trace)
   const card=$('.cpCard[data-key="'+k+'"]')
   card.dataset.small=picture.small
   $('.cpReading',card).hidden=!trace
   const img=$('img',card)
   img.src=picture.src
   img.alt=picture.alt
   $('.cpJump [data-id="'+k+'"] img').src=picture.src
   for(const range of $$('[data-knob="'+k+'"]')){
    const value=label(k,amount(k))
    range.value=amount(k)
    range.setAttribute('aria-valuetext',value)
    $('b',range.closest('label')).textContent=value
   }
   if(zoom&&k===enlarged){
    const big=$('.cpLarge img',modal)
    const active=mistake?proof(k,amount(k),trace,true):picture
    big.src=active.src
    big.alt=active.alt
    const p=study(k)
    $('.cpHint',modal).textContent=mistake?p.mistake+' '+p.repair:trace?p.trace:p.test
    const toggle=$('[data-act=cpError]',modal)
    toggle.textContent=mistake?'Repair':'Try a mistake'
    toggle.setAttribute('aria-pressed',mistake)
    $('.cpLarge input').disabled=mistake
    for(const b of $$('[data-act=cpSVG],[data-act=cpPNG]',modal))b.disabled=mistake
    $('.cpWarning',modal).textContent=picture.small?'Small lettering. Try a shorter line.':''
   }
  }
  for(const b of $$('[data-act=cpMono],[data-act=cpTrace]'))b.setAttribute('aria-pressed',b.dataset.act==='cpTrace'?trace:mono)
  $('#cpAdvice').textContent=draft.sample?'Sample words shown. For a long project, enter a title up to 36 characters and a caption up to 56 here.':
   $('.cpCard[data-small=true]')?'Small lettering in one or more prints. Try a shorter line.':''
 }
 function open(dest,navigate=false){
  const [,first,values,tone,overlay,view]=dest.split('/')
  const valid=keys.includes(first)
  order=valid?[first,...keys.filter(k=>k!==first)]:keys
  const parsed=/^\d{1,3}-\d{1,3}-\d{1,3}$/.test(values)?values.split('-').map(Number):null
  const custom=valid&&parsed&&parsed.every((n,i)=>n<=study(keys[i]).maximum)
  steps=custom?parsed:initial()
  mono=!!custom&&tone==='mono'
  trace=!!custom&&overlay==='trace'
  draft??=seed()
  hide()
  page='compose'
  queue=order.map(item)
  if(navigate&&location.hash!=='#'+dest)history.pushState({},'','#'+dest)
  document.title='Poster Bench · '+siteName
  document.body.dataset.view=''
  header()
  content.innerHTML=frame()
  paint()
  content.focus({preventScroll:true})
  window.scrollTo(0,0)
  if(first==='platform'||(custom&&['platform','night'].includes(overlay)))testWall(overlay==='night',view)
 }
 function look(k){
  const p=study(k)
  enlarged=k
  mistake=false
  current=null
  show(item(k).name+' · Poster Bench',`<div class="cpLarge">
   <img width="600" height="780" alt="">
   <div>
    <h2>${e(p.title)}</h2>${control(k)}
    <div class="line">${views()}${btn('cpError','Try a mistake','outline')}</div>
    <p class="cpHint" role="status"></p>
    <div class="line">${btn('cpSVG',icon('download')+' Editable SVG','black')}${btn('cpPNG',icon('download')+' Large PNG','outline')}</div>
    <p class="cpWarning"></p>
    <small>2400 × 3120 PNG · Exports omit the trace.</small>
    <div class="cpSource"><h3>Use it elsewhere</h3><p>${e(p.application)}</p>
     ${html(p.sources,([name,url,note])=>external(url,name)+'<p>'+e(note)+'</p>')}
     ${btn('detail','Read the '+e(item(k).name)+' guide '+icon('arrow'),'text',k)}
    </div>
   </div></div>`,'wide cpDialog',ib('cpPrev','back','Previous poster')+ib('cpNext','arrow','Next poster'))
  paint(k)
 }
 function step(d){
  look(order[(order.indexOf(enlarged)+d+order.length)%order.length])
  $('[data-act="'+(d>0?'cpNext':'cpPrev')+'"]',modal).focus({preventScroll:true})
 }
 document.addEventListener('keydown',ev=>{
  if(!modal.open||!modal.classList.contains('cpDialog')||ev.target.matches('input')||ev.metaKey||ev.ctrlKey||ev.altKey)return
  if(['ArrowRight','ArrowLeft'].includes(ev.key)){
   ev.preventDefault()
   step(ev.key==='ArrowRight'?1:-1)
  }
 })
 document.addEventListener('input',ev=>{
  const k=ev.target.dataset.knob
  if(page!=='compose')return
  if(keys.includes(k)){
   steps[keys.indexOf(k)]=ev.target.valueAsNumber
   paint(k)
  }else if(ev.target.matches('#cpTitle,#cpLine')){
   draft={title:$('#cpTitle').value,line:$('#cpLine').value}
   paint()
  }
 })
 document.addEventListener('change',ev=>{
  if(page==='compose'&&keys.includes(ev.target.dataset.knob))setRoute()
 })
 function setWords(next){
  draft=next
  $('#cpTitle').value=draft.title
  $('#cpLine').value=draft.line
  paint()
 }
 function saveBook(){
  // A contact sheet followed by three rows of controlled comparisons. Choose
  // alternate values away from both endpoints when the reader is at an extreme.
  const plate=(k,n,caption)=>{
   const pic=proof(k,n)
   return `<figure><img width="600" height="780" alt="${e(pic.alt)}" src="${pic.src}">
    <figcaption>${e(caption)} · ${label(k,n)}${pic.small?' · Small type':''}</figcaption></figure>`
  }
  const sheets=html(order,(k,i)=>{
   const p=study(k),n=amount(k)
   const lo=n===0?p.initial:0,hi=n===p.maximum?p.initial:p.maximum
   const title=v=>v===0?p.ends[0]:v===p.maximum?p.ends[1]:'Starting point'
   const row=[{n:lo,title:title(lo)},{n,title:'Your print'},{n:hi,title:title(hi)}].sort((a,b)=>a.n-b.n)
   return `<section><h2>${i+2} / 4　${e(item(k).name)} · ${e(p.title)}</h2>
    <div>${html(row,v=>plate(k,v.n,v.title))}</div>
    <p>${e(p.test)} ${e(p.application)}</p><small>${html(p.sources,([name,url])=>'<a href="'+e(url)+'">'+e(name)+'</a> ')}</small></section>`
  })
  const page=`<!doctype html><html lang="en"><head><meta charset="utf-8">
   <meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer">
   <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'">
   <title>Poster Bench · Design Style Library</title>
   <style>*{box-sizing:border-box}body{font:16px/1.4 Arial,sans-serif;color:#1a1a18;background:#f8f7f2;margin:auto;width:94%;max-width:1280px}
   h1,h2{font-size:1.55em;line-height:1.1;letter-spacing:-.04em;overflow-wrap:anywhere;margin:0 0 .65em}
   section{padding:2em 0;border-bottom:1px solid #aaa}div{display:grid;grid-template-columns:repeat(3,1fr);gap:1em}
   figure{margin:0}img{display:block;width:100%;height:auto}figcaption{margin:.6em 0;font-weight:bold}
   a{color:inherit;margin-right:1em}p{margin:.5em 0}pre{white-space:pre-wrap}small,details{font-size:.86em}
   @media screen and (max-width:680px){div{grid-template-columns:1fr}}
   @page{size:A4 landscape;margin:12mm}
   @media print{body{font-size:10pt;width:auto;background:white}h1,h2{font-size:15pt}section{break-before:page;padding:0;border:0}
   section:first-child{break-before:auto}div{gap:8mm}details{display:none}}
   </style></head>
   <body><section><h1>1 / 4　${e(clean(draft.title)||fallback)} · ${mono?'One ink':'Color'}</h1>
   <div>${html(order,k=>plate(k,amount(k),item(k).name))}</div>
   <p>Design Style Library / Poster Bench · Original interpretations by Forma contributors. Print on A4 landscape. The next three sheets change a single setting at a time.</p>
   <small><a href="${publicLink(state())}">Reopen settings without the lettering</a> · Illustrations under the MIT License</small>
   <details><summary>Illustration license</summary><pre>${e(LIBRARY.diagramLicense)}</pre></details></section>${sheets}</body></html>`
  download('design-style-library-poster-folio.html',page,'text/html')
 }
 // A drawn environment for comparing the same scale and lighting across all three.
 // Every nested drawing appears once, so the landscape's paint servers stay unique.
 let dim=false,position=-1
 function platform(){
  const black='#16232b',bone='#f9eed1',steel='#6a807e',gold='#ffbf44'
  const gradient=(id,a,b)=>`<linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`
  const light=dim?'#ecaf69':'#fffde0'
  const defs=`<defs>${gradient('wall','#214954','#122831')+gradient('paving','#607370','#20313b')+gradient('metal','#bac2ac','#445557')}
   <radialGradient id="beam" cx=".5" cy="0" r=".5" gradientTransform="scale(1 1.8)"><stop stop-color="${light}" stop-opacity=".53"/><stop offset="1" stop-color="${light}" stop-opacity="0"/></radialGradient>
   <pattern id="tile" width="80" height="40" patternUnits="userSpaceOnUse">
   ${box(0,0,80,40,'none',0,'#101e22',3,.55)}${line(2,2,78,2,'#adc8bc',1,.4)}${line(2,2,2,38,'#adc8bc',1,.28)}</pattern>
   <pattern id="stud" width="14" height="9" patternUnits="userSpaceOnUse">
    ${circ(7,5,2.5,black,'none',0,.65)+circ(7,4,2.5,'#f8b545')}</pattern>
  </defs>`
  const wall=box(0,0,1500,640,'url(#wall)')+box(0,280,1500,40,'#c17e38')+
   box(0,320,1500,40,'#e2d2a6')+box(0,40,1500,600,'url(#tile)')+
   box(0,0,1500,62,black)+times(151,i=>line(i*10,0,i*10,60,'#09171f',4))+
   box(0,60,1500,24,'#101d25')+line(0,60,1500,60,steel,3)+
   box(0,602,1500,38,black)+line(0,604,1500,604,'#6a8985',3)
  const floor=box(0,640,1500,180,'url(#paving)')+
   times(20,i=>line(35+i*80,640,(35+i*80-750)*1.56+750,820,black,2,.6))+
   html([654,680,717,777],y=>line(0,y,1500,y,black,2,.55))+
   box(0,753,1500,36,'#c08331')+box(0,753,1500,36,'url(#stud)')+
   box(0,793,1500,6,bone)+box(0,810,1500,10,black)
  const signage=box(-10,166,206,78,black,4,'#859898',3)+
   circ(51,205,26,gold)+word('2',51,218,35,black,fonts.grotesk,700,'middle')+
   path('M161 205H104L123 186M104 205L123 224','none',bone,6)+
   box(1304,166,216,78,black,4,'#859898',3)+word('Exit',1320,218,36,bone,fonts.grotesk,700)+
   path('M1416 205H1473L1454 186M1473 205L1454 224','none',gold,6)
  const seat=box(4,650,200,9,black,4,'none',0,.45)+
   box(0,506,203,67,black,6)+times(4,i=>box(-12,507+i*13,207,10,'#a46638',3,'#ca9151'))+
   box(154,550,18,103,'url(#metal)',3,black,4)+box(-9,566,220,24,black,7)+
   box(-4,566,212,10,'#ae723f',3,'#c99867')+box(135,648,56,6,'#101e22',3)
  const seats=seat+group(seat,'translate(1500 0) scale(-1 1)')
  const station=wall+floor+signage+seats+(dim?box(0,0,1500,820,'#000a15',0,'none',0,.65):'')
  const panels=html(order,(k,i)=>{
   const x=240+360*i
   const pane=box(-14,3,332,418,'#08121a',6,'none',0,.45)+box(-11,-11,322,412,black,5,'url(#metal)',5)+
    group(proof(k).svg,'scale(.5)')+
    path('M0 0H182L59 390H0Z','#fff','none',0,.06)+path('M195 0H227L104 390H72Z','#fff','none',0,.04)+
    box(0,0,300,390,dim?'#6c3d0b':'#142c3e',0,'none',0,dim ? .31 : .04)
   const lamp=box(-18,-115,336,31,'#08161b',3)+box(-5,-104,310,10,light,5)+
    box(-85,-94,470,510,'url(#beam)',0,'none',0,dim ? .48 : .84)
   return group(lamp+pane,`translate(${x} 145)`)
  })
  const viewport=position<0?'0 0 1500 820':(165+position*360)+' 69 450 540'
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${position<0?1500:450}" height="${position<0?820:540}" viewBox="${viewport}">${defs+station+panels}</svg>`
 }
 function place(){
  const img=$('#cpPlatform')
  img.src=uri(platform())
  img.classList.toggle('near',position>=0)
  const posters=position<0?order:[order[position]]
  img.alt=(dim?'Dim':'Lit')+' station wall. '+posters.map(k=>proof(k).alt).join('. ')
  for(const b of $$('[data-act=cpPlace]',modal))b.setAttribute('aria-pressed',Number(b.dataset.id)===position)
  $('[data-act=cpDim]',modal).setAttribute('aria-pressed',dim)
 }
 function testWall(night=false,view=''){
  position=order.indexOf(view)
  dim=night
  current=null
  show('Platform test',`<div class="cpStreet">
   <img id="cpPlatform" alt="">
   <div class="between">
    <div class="line">${btn('cpPlace','All three','outline',-1)}${html(order,(k,i)=>btn('cpPlace',e(item(k).name),'outline',i))}</div>
    <div class="line">${btn('cpDim','Low light','outline')}${btn('cpStationLink',icon('copy')+' Link','outline','','Copy this view without the lettering')}${btn('cpScene',icon('download')+' Save scene','black')}</div>
   </div>
   <p>Which title can you still read from the far side? Walk up to one poster, then turn down the lights. This illustrated setting tests relative scale. Check the final lettering at print size.</p>
  </div>`,'wide cpStation')
  place()
 }
 async function png(scene=false){
  if(!scene&&mistake)return
  const k=enlarged,image=new Image()
  try{
   const wide=position<0
   const name=scene?'design-style-library-platform.png':'design-style-library-'+k+'-poster.png'
   image.src=scene?uri(platform()):proof(k).src
   await image.decode()
   const canvas=document.createElement('canvas')
   canvas.width=scene?(wide?3000:2250):2400
   canvas.height=scene?(wide?1640:2700):3120
   canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height)
   canvas.toBlob(b=>b?download(name,b,'image/png'):toast('PNG unavailable. Try SVG.'))
  }catch{toast('PNG unavailable. Try SVG.')}
 }
 const examples=[['River Light','East bank · 21 June'],['Night Shift','An exhibition after dark'],['Level Ground','Public garden · Free entry'],['Équinoxe','Série de printemps']]
 let example=0
 const actions={
  cpProject:()=>{
   const next=seed()
   if(next.sample){toast('Project too long. Try a shorter title or caption.');return}
   setWords(next)
  },
  cpExample:()=>{
   const [title,line]=examples[example++%examples.length]
   setWords({title,line})
  },
  cpMono:()=>{mono=!mono;paint();setRoute()},
  cpTrace:()=>{trace=!trace;paint();setRoute()},
  cpReset:()=>{steps=initial();mono=false;trace=false;paint();setRoute()},
  cpJump:k=>{
   const button=$('.cpCard[data-key="'+k+'"] .cpArt')
   button.focus({preventScroll:true})
   button.scrollIntoView({block:'center'})
  },
  cpLook:look,cpPrev:()=>step(-1),cpNext:()=>step(1),
  cpError:()=>{mistake=!mistake;paint(enlarged)},
  cpSVG:()=>{if(!mistake)download('design-style-library-'+enlarged+'-poster.svg',proof(enlarged).svg,'image/svg+xml')},
  cpStationLink:()=>{
   const scene=state().replace(/\/trace$/,'')+(dim?'/night':'/platform')
   copy(publicLink(scene+(position>=0?'/'+order[position]:'')))
  },
  cpWall:()=>testWall(),cpDim:()=>{dim=!dim;place()},cpPlace:n=>{position=Number(n);place()},cpScene:()=>png(true),
  cpPNG:()=>png(),cpBook:saveBook,cpShare:()=>copy(publicLink(state()))
 }
 return {open,actions}
})()
