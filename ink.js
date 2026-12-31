"use strict"
// A recipe can carry a bounded ink setting. It never becomes a guide or an asset path.
const inkPress=(()=>{
 const names=['lagoon','dune','reef'],paper='#fbf1da',cache=new Map()
 const tag=({preset,amount})=>'riso~'+names[preset]+'~'+amount
 const address=ed=>'lesson/riso/'+names[ed.preset]+'/'+ed.amount
 const signed=n=>n>0?'+'+n:String(n)
 function material(key){
  if(typeof key!=='string'||!key.startsWith('riso~'))return
  if(cache.has(key))return cache.get(key)
  const [,slug,n]=key.split('~'),preset=names.indexOf(slug),amount=Number(n)
  const edition={preset,amount}
  if(preset<0||!Number.isInteger(amount)||Math.abs(amount)>20||tag(edition)!==key)return
  const base=item('riso'),[spot,ink]=lessonPlates.pairs[preset]
  const overlap='#'+rgb(spot).map((v,i)=>Math.round(v*rgb(ink)[i]/255).toString(16).padStart(2,'0')).join('')
  const name=base.lesson.presets[preset]
  Object.assign(edition,{pair:name,firstInk:spot,secondInk:ink,vertical:+(amount*.42).toFixed(2)})
  const result={...base,edition,name:'Risograph · '+name+' '+signed(amount),palette:[paper,ink,spot,overlap],
   materialNote:name+' · '+spot+' over '+ink+'. Move the color plate '+signed(amount)+' units horizontally and '+signed(edition.vertical)+' vertically on a 960 × 640 grid. Keep type on the stationary plate. This is a screen simulation.'}
  cache.set(key,result)
  return result
 }
 const fromPath=path=>{
  const [,key,slug,amount,...extra]=path.split('/')
  return key==='riso'&&!extra.length?material('riso~'+slug+'~'+amount)?.edition:null
 }
 let serial=0
 const path=(d,c)=>'<path d="'+d+'" fill="'+c+'"/>'
 const marks=[[24,24],[936,24],[24,616],[936,616]].map(([x,y])=>
  '<g transform="translate('+x+' '+y+')"><circle r="8"/><path d="M-13 0H13M0 -13V13"/></g>').join('')
 const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
 // The two plates share geometry in the editor, the standalone SVG and both proofs.
 const sunAt=i=>[655-(i*89)%360,309+(i*37)%58]
 function art(ed,index,mode,id,letters=''){
  const {preset,amount}=ed,[spot,ink]=lessonPlates.pairs[preset]
  const a=mode==='both'?spot:'#000',b=mode==='both'?ink:'#000'
  const [x,y]=sunAt(index)
  const screen=(name,c,angle,r)=>`<pattern id="${id+name}" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(${angle})"><circle cx="4" cy="4" r="${r}" fill="${c}"/></pattern>`
  const defs=`<defs>${screen('sun',a,33,2.5)}${screen('sea',b,-9,2.8)}
   <clipPath id="${id}edge"><path d="M48 176H912V502H48Z"/></clipPath></defs>`
  const disc=`<circle data-disc="" cx="${x}" cy="${y}" r="122" fill="${a}"/>`
  const horizon=path('M20 379Q139 231 276 312T523 333Q706 250 941 374V555H20Z','url(#'+id+'sun)')
  const ripples=repeat(14,i=>{
   const h=330+i*11
   return 'M0 '+h+' Q183 '+(h-108+i*3)+' 407 '+h+' T972 '+(h-67+i*6)+'v'+(2+i*.3)+' Q631 '+(h+65-i*2)+' 408 '+(h+5)+'T0 '+(h+5)+'Z'
  })
  const far=path('M20 317 C146 220 274 252 492 369 S797 265 932 258V510H20Z','url(#'+id+'sea)')
  const water=path('M20 389 Q185 292 409 387T933 306V525H20Z',b)
  const lines=repeat(11,i=>'M36 '+(390+i*10)+' Q209 '+(293+i*13)+' 408 '+(386+i*10)+' T943 '+(296+i*16))
  const sky=repeat(5,i=>`<path transform="translate(${176+i*22} ${220+(i*31)%49}) scale(${1-i*.13})" d="M-17 -4Q-6 -5 0 3Q9 -5 17 -3Q6 -3 0 8Q-8 -2 -17 -4" fill="${b}"/>`)
  const color=mode==='second'?'':`<g data-layer="color" transform="translate(${amount} ${+(amount*.42).toFixed(2)})">${disc+horizon+path(ripples,a)}</g>`
  const reading=mode==='first'?'':`<g data-layer="reading" style="mix-blend-mode:multiply">${far+water}
   <path d="${lines}" stroke="${mode==='both'?paper:'#fff'}" stroke-width="2" fill="none"/><g data-flight="" transform="translate(${x>520?0:583} 0)">${sky}</g></g>`
  return defs+`<g clip-path="url(#${id}edge)" style="isolation:isolate">${color+reading}</g>`+(mode==='first'?'':letters)
 }
 function imprint(ed,index){
  const id='i'+(++serial)
  return `<span class="art inkImprint" data-offset="${ed.amount}"><svg viewBox="48 176 864 326" role="img" aria-label="Two-ink coastal study · ${cap(names[ed.preset])} · offset ${ed.amount}" preserveAspectRatio="xMidYMid slice">
   <rect width="960" height="640" fill="${paper}"/>${art(ed,index,'both',id)}</svg></span>`
 }
 const clean=s=>String(s??'').replace(/[\u0000-\u001f\ufffe\uffff]/g,' ').trim()
 const meter=document.createElement('canvas').getContext('2d')
 function lettering(p,i,b){
  const record=p.records[i]||['Untitled edition','']
  let shortened=false
  function line(s,x,y,size,max,mono=false,anchor='start'){
   const font=mono?'monospace':'Arial,sans-serif',weight=mono?600:900
   const raw=clean(s)
   if(!raw)return ''
   meter.font=weight+' '+size+'px '+font
   const fit=v=>Math.round(meter.measureText(v).width)
   const letters=Array.from(raw).slice(0,260)
   let text=letters.join('')
   const ceiling=max*(mono?1.85:2.45)
   if(fit(text)>ceiling){
    let lo=0,hi=letters.length
    while(lo+1<hi){
     const m=(lo+hi)>>1
     if(fit(letters.slice(0,m).join('')+'…')<=ceiling)lo=m
     else hi=m
    }
    text=letters.slice(0,lo).join('').trimEnd()+'…'
   }
   if(text!==raw)shortened=true
   const ideal=Math.max(1,fit(text)),width=Math.min(max,ideal)
   size=Math.round(size*Math.min(1,1.28*max/ideal))
   return `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" font-weight="${weight}" font-family="${font}" textLength="${width}" lengthAdjust="spacingAndGlyphs">${e(text)}</text>`
  }
  const text=`<g fill="${b}">${path('M48 50H912V53H48ZM48 586H912V589H48Z',b)}
   ${line(p.title,44,145,103,611)}${line(p.subtitle,910,143,19,235,true,'end')}
   ${line('FIELD  /  '+pad(i),911,84,23,212,true,'end')}
   ${line(record[0],47,566,53,517)}${line(record[1],911,563,22,323,true,'end')}</g>`
  return {text,shortened}
 }
 function card(p,i,ed,mode,id){
  const b=mode==='both'?lessonPlates.pairs[ed.preset][1]:'#000'
  const {text,shortened}=lettering(p,i,b)
  const title=['Two-ink field card','Moving plate · sun','Fixed plate · type and waves'][['both','first','second'].indexOf(mode)]
  const r=p.records[i]||[],w=r[3]
  const caption=mode==='first'?'Moving sun and halftone.':[p.title,p.subtitle,r[0],r[1],w?'Cleveland Museum of Art · CC0 · '+w.url:''].filter(Boolean).map(clean).join(' · ')
  const desc=caption+' · '+material(tag(ed)).materialNote+' '+item('riso').lesson.sources.map(s=>s[1]).join(' ')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 640" width="960" height="640" role="img" aria-label="${title}" data-short="${shortened}">
   <title>${title}</title><desc>${e(desc)}</desc>
   <rect width="960" height="640" fill="${mode==='both'?paper:'#fff'}"/>
   ${art(ed,i,mode,id,text)}<g data-register="" stroke="${b}" fill="none" stroke-width="1.5">${marks}</g></svg>`
 }
 function sheet(p,i,ed){
  const [spot,ink]=lessonPlates.pairs[ed.preset]
  const labels=['Composite · '+cap(names[ed.preset]),'Plate 1 · '+spot+' · color','Plate 2 · '+ink+' · lettering']
  const group=$('#inkSeries').checked&&p.records.length>1
  const batches=group?Math.ceil(p.records.length/4):1
  const pages=repeat(batches,batch=>html(['both','first','second'],(m,n)=>{
   const first=group?4*batch:i,count=group?Math.min(4,p.records.length-first):1
   const cards=repeat(count,j=>card(p,first+j,ed,m,'set'+batch+'p'+n+'c'+j))
   return `<section data-mode="${m}">
    <header><b>Design Style Library / Ink editions</b><span>${labels[n]}</span><span>${pad(batch*3+n)} / ${pad(batches*3-1)}</span></header>
    <div class="${group?'four':'single'}">${cards}</div>
    <footer>Offset ${signed(ed.amount)} units · Same scale on all sheets · Study only · Confirm specifications with your print shop</footer>
   </section>`
  }))
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
   <title>Ink edition · Design Style Library</title><style>
   *{box-sizing:border-box}body{margin:0;background:#e5e3de;color:#161616;font:13px/1.4 monospace}
   section{background:white;max-width:1060px;margin:24px auto;padding:3%;break-after:page}section:last-child{break-after:auto}
   header{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:12px}
   .four{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;aspect-ratio:1.5}
   svg{width:100%;height:auto;display:block}footer{margin-top:14px}
   @page{size:A4 landscape;margin:10mm}
   @media print{body{background:white;font-size:9pt;print-color-adjust:exact}section{margin:auto;padding:0;width:238mm;break-inside:avoid}}
   </style>${pages}</html>`
 }
 let lens=false,point
 function position(x,y){
  const [cx,cy]=point=[Math.round(Math.min(960,Math.max(0,x))),Math.round(Math.min(640,Math.max(0,y)))]
  const glass=$('#inkLoupe')
  const l=Math.max(192,Math.min(768,cx)),t=Math.max(192,Math.min(448,cy))
  glass.style.left=l/9.6+'%'
  glass.style.top=t/6.4+'%'
  $('svg',glass).setAttribute('viewBox',[cx-48,cy-48,96,96].join(' '))
 }
 function lensArt(){
  if(!lens)return
  const glass=$('#inkLoupe')
  glass.innerHTML=card(project(),select(),state,mode,'loupe')
  position(...point)
 }
 function toggleLens(){
  lens=!lens
  const glass=$('#inkLoupe'),button=$('[data-ink=lens]'),panel=$('#inkCard')
  glass.hidden=$('#inkHelp').hidden=!lens
  button.setAttribute('aria-pressed',String(lens))
  panel.classList.toggle('examining',lens)
  if(lens){
   lensArt()
   panel.tabIndex=0
   panel.setAttribute('aria-describedby','inkHelp')
   panel.focus({preventScroll:true})
  }else{
   panel.removeAttribute('tabindex')
   panel.removeAttribute('aria-describedby')
   glass.replaceChildren()
   button.focus({preventScroll:true})
  }
 }
 function explore(event){
  if(!lens||!event.target.closest?.('#inkCard'))return
  const r=$('#inkCard').getBoundingClientRect()
  position((event.clientX-r.x)/r.width*960,(event.clientY-r.y)/r.height*640)
 }
 document.addEventListener('pointermove',explore)
 document.addEventListener('pointerdown',explore)
 document.addEventListener('keydown',event=>{
  if(!lens||!$('#inkCard')||modal.open)return
  if(event.key==='Escape'){toggleLens();return}
  if(event.target.id!=='inkCard')return
  const shift={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,-12],ArrowDown:[0,12]}[event.key]
  if(!shift)return
  event.preventDefault()
  position(point[0]+shift[0],point[1]+shift[1])
 })
 let state,mode,medium
 const chip=(id,label,cls='',extra='')=>'<button data-ink="'+id+'" class="'+cls+'" '+extra+'>'+label+'</button>'
 const select=()=>project().records.length>S.selected&&S.selected>=0?S.selected:0
 function mix(){
  const next=S.mix.slice()
  next[1]=tag(state)
  return next
 }
 function setup(m){
  medium=m;mode='both';lens=false;point=[390,345]
  const inks=html(names,(name,i)=>chip('pair','<span style="--a:'+lessonPlates.pairs[i][0]+';--b:'+lessonPlates.pairs[i][1]+'"></span>'+cap(name),'','data-pair="'+i+'"'))
  return `<section class="inkEdition" aria-labelledby="editionTitle">
   <div class="inkHead"><div><small>Ink editions · 01</small><h2 id="editionTitle" tabindex="-1">Make a field card</h2></div>
    <div class="line">${btn('edit',icon('edit')+' Edit content','outline')}${chip('link',icon('copy')+' Copy ink settings','outline')}</div></div>
   <div class="inkBoard">
    <div>
     <div class="inkMount"><div class="inkFrame"><div id="inkCard"></div><div id="inkLoupe" aria-hidden="true" hidden></div></div></div>
     <div class="inkStep"><div class="line">${chip('prev',icon('back'),'ib','aria-label="Previous record"')}<span id="inkNumber" role="status"></span>${chip('next',icon('arrow'),'ib','aria-label="Next record"')}</div><span id="inkRecord"></span>${chip('lens',icon('focus')+' 4× loupe','outline','aria-pressed="false" aria-controls="inkLoupe"')}</div>
     <p id="inkHelp" hidden>Move across the card or use the arrow keys. Press Escape to close the loupe.</p>
    </div>
    <div class="inkConsole">
     <h3>Choose two inks</h3><div class="inkPairs" role="group" aria-label="Print colors">${inks}</div>
     <label for="inkShift">First plate offset <output id="inkOffset" for="inkShift"></output></label>
     <input type="range" id="inkShift" min="-20" max="20">
     <h3>Check the separations</h3>
     <div class="inkLayers" role="group" aria-label="View field card layers">${chip('both','Together')}${chip('first','Plate 1')}${chip('second','Plate 2')}</div>
     <p id="inkNote" aria-live="polite"></p>
     <p id="inkTrim" hidden>Long lines are shortened on the card. Your project keeps the full text.</p>
     <label class="inkRun"><input id="inkSeries" type="checkbox"><span></span></label>
     <div class="line">${chip('svg',icon('download')+' Save view as SVG','outline')}${chip('sheet','Get print sheets','black')}</div>
     <p>Open the HTML file to print the composite and two black plates at matching scale. These are digital studies. Check stock, ink and registration with your printer.</p>
    </div>
   </div>
  </section>`
 }
 function practice(l,control){
  return `<section class="inkPractice"><div class="inkHead"><div><small>Ink editions · 02</small><h2>Try it on your project</h2></div>
    <div class="studyMedia">${html(Object.keys(mediumNames),m=>control('apply',mediumNames[m],'data-medium="'+m+'" aria-pressed="'+(medium===m)+'"'))}</div></div>
   <div class="inkBoard"><div class="stage" id="inkProject"></div>
   <div class="inkConsole"><h3 id="inkTitle"></h3><p id="studyUse">${e(l.apply[medium])}</p>
   <p>The project keeps both inks. The color plate moves while the text holds still. Photographs and survey maps keep their original artwork.</p>
   <p class="studyReplace" id="inkReplace"></p>
   <div class="line">${control('ingredient','Use in Mixer '+icon('arrow'),'','black')}${btn('brief','Get brief','outline','edition')}</div>
   </div></div></section>`
 }
 function renderProject(){
  const combo=mix(),bad=parts.missing(combo),a=material(tag(state))
  $('#inkTitle').textContent=a.name
  const stage=$('#inkProject')
  stage.innerHTML=bad?route('mixer','Repair missing parts in Mixer','outline'):proof(combo,medium)
  if(!bad)revealRecord(stage)
  $('#inkReplace').textContent=bad?'Repair your mix first.':'Replace '+parts.sourceName(S.mix[1],1)+' and lock the material. Keep type and structure.'+(combo[3]?' Your separate palette still controls the interface. Use material colors in Mixer to change it.':'')
  $('[data-study=ingredient]').disabled=bad
  $('[data-act=brief][data-id=edition]').disabled=bad
 }
 function renderCard(){
  const p=project(),i=select(),n=p.records.length
  $('#inkCard').innerHTML=card(p,i,state,mode,'field')
  $('#inkNumber').textContent=n?pad(i)+' / '+String(n).padStart(2,'0'):'No records'
  $('#inkRecord').textContent=p.records[i]?.[0]||''
  const box=$('#inkSeries')
  box.parentElement.hidden=n<2
  if(n<2)box.checked=false
  box.nextElementSibling.textContent='Print all '+n+' cards · '+Math.ceil(n/4)*3+' sheets, four per page'
  lensArt()
  for(const key of ['prev','next'])$('[data-ink='+key+']').disabled=n<2
  $('#inkTrim').hidden=$('#inkCard svg').dataset.short!=='true'
  $('#inkOffset').textContent=signed(state.amount)+' u'
  $('#inkShift').value=state.amount
  $('#inkShift').disabled=mode==='second'
  const [a,b]=lessonPlates.pairs[state.preset]
  $('#inkNote').textContent=mode==='both'?'Slide the sun across the waves. Both inks overlap in the dark water. Type stays on one plate.':mode==='first'?'Plate 1 · '+a+' in black. Only this artwork shifts. The register marks stay fixed.':'Plate 2 · '+b+' in black. Read the card without the other ink. Every letter should survive.'
  for(const el of $$('.inkLayers button,.inkPairs button')){
   el.setAttribute('aria-pressed',String(el.dataset.pair==null?el.dataset.ink===mode:+el.dataset.pair===state.preset))
  }
 }
 let last=''
 function refresh(next,force=false){
  state=next
  const signature=tag(next)
  if(signature!==last&&$('#inkCard svg')){
   const reset=next.preset===0&&next.amount===item('riso').lesson.range[3]
   history.replaceState({},'',reset?'#lesson/riso':'#'+address(next))
  }
  if(force||signature!==last||!$('#inkCard svg')){
   const offsetOnly=!force&&last.split('~')[1]===names[next.preset]&&$('#inkProject .inkImprint')
   last=signature
   renderCard()
   if(offsetOnly){
    offsetOnly.outerHTML=imprint(state,select())
    $('#inkTitle').textContent=material(signature).name
   }else renderProject()
  }
 }
 function apply(m){medium=m;renderProject();$('#inkProject').scrollTop=0}
 function jump(){
  $('#editionTitle').focus({preventScroll:true})
  $('.inkEdition').scrollIntoView({block:'start'})
 }
 function choose(i,focus){
  S.selected=i;persist()
  renderCard()
  if($('#inkProject .drawerRack'))nightRegister.selectMount($('#inkProject'),i,mix(),medium,project(),S.case,!!focus)
  else renderProject()
  if(focus)$(focus,$('#inkProject'))?.focus({preventScroll:true})
 }
 function action(button,paint){
  const key=button.dataset.ink,p=project(),i=select(),n=p.records.length
  if(key==='pair'){state.preset=+button.dataset.pair;paint()}
  if(['both','first','second'].includes(key)){mode=key;renderCard()}
  if(n&&['prev','next'].includes(key))choose((i+(key==='next'?1:n-1))%n)
  if(key==='link')copy(publicLink('#'+address(state)))
  if(key==='jump')jump()
  if(key==='lens')toggleLens()
  if(key==='sheet')download('design-style-library-ink-edition.html',sheet(p,i,state),'text/html')
  if(key==='svg')download('design-style-library-'+names[state.preset]+'-'+mode+'.svg',card(p,i,state,mode,'field'),'image/svg+xml')
 }
 return {address,tag,sunAt,material,fromPath,imprint,setup,practice,apply,mix,action,refresh,choose,jump,medium:()=>medium}
})()
const mixItem=key=>item(key)||inkPress.material(key)||playbill.structure(key)||nightRegister.structure(key)
