/* Hands-on comparisons. Each pair edits one tab-local draft.
   The project, Mixer, original SVGs and public URL never receive the draft. */
const signals=(()=>{
 const config={
  teletext:['Draw a mark','Each two-by-three cell on the bulletin shares one ink. Follow the orange frame as you draw, then check the mark in black.','Paint both'],
  'split-flap':['Set a departure','Advance the clock by a minute. Compare the last hinge with the light bars. Later ferry times follow the first departure.','Set both clocks'],
  'punch-card':['Draw a ridge','Drag across the bars. Read down from the printed number to its slot on the card, then find the same height on the ridge.','Move a point']
 }
 const enabled=k=>Object.hasOwn(config,k)
 const sessions=new Map()
 let key,session,pair,gesture
 const uri=s=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s)
 const value=()=>session.data
 const currentFile=k=>signalArt.render(item(k),LIBRARY.diagramLicense,value())
 const launch=k=>enabled(k)?btn('openSignal',icon('edit')+config[k][2],'black',k):''
 function remember(){
  session.history.push(structuredClone(value()))
  if(session.history.length>40)session.history.shift()
 }
 function change(patch){
  remember()
  Object.assign(value(),patch)
  paint()
 }
 const clockOptions=n=>html(Array.from({length:n},(_,i)=>i),i=>'<option value="'+i+'">'+String(i).padStart(2,'0')+'</option>')
 function controls(){
  if(key==='split-flap')return `<div class="sgTimes">
    <label>Hour<select id="signalHour">${clockOptions(24)}</select></label>
    <label>Minute<select id="signalMinute">${clockOptions(60)}</select></label>
    ${btn('signalTick','+1 min','outline')}
    <label>Destination<input id="signalName" maxlength="8" autocomplete="off" spellcheck="false" placeholder="PORT"></label>
   </div><small>Eight tiles · A–Z, 0–9, space or hyphen. Other characters drop out.</small>
    <div class="sgClockSave">${btn('signalClock',icon('download')+' Live clock','black')}<small>Offline HTML · Uses your destination and the viewer’s local time.</small></div>`
  if(key==='punch-card')return `<div class="sgRidge">
    ${times(12,i=>`<label><b></b><input data-height="${i}" type="range" min="0" max="9" step="1" aria-label="Height at point ${i+1}"><small>${String(i+1).padStart(2,'0')}</small></label>`)}
   </div><div class="line">${btn('signalPen','Hide pen','text')}${btn('signalClear','Level all points','text')}${btn('signalCSV',icon('download')+' CSV','text')}</div>`
  return `<div class="sgGrid" role="group" aria-label="16 by 15 pixels. Arrow keys move. Space changes one pixel.">
    ${times(240,i=>`<button data-pixel="${i}" aria-label="Row ${1+Math.floor(i/16)}, column ${1+i%16}" tabindex="${i===0?0:-1}"></button>`)}
   </div>`
 }
 function compare(k){
  const g=item(k)
  return `<figure>
   <img class="signalPicture" width="900" height="600" alt="" data-plate="${k}">
   <figcaption>${e(g.name)} ${btn('signalSave',icon('download')+' SVG','text',k,'Save edited '+g.name+' drawing')}</figcaption>
  </figure>`
 }
 function open(id){
  if(!enabled(id)||page!=='pair')return
  key=id
  gesture=null
  pair=pairs.find(key)
  if(!sessions.has(key))sessions.set(key,{data:signalArt.fresh(key),history:[],example:0})
  session=sessions.get(key)
  const pixel=key==='teletext'
  const extra=pixel?`<div class="sgActual"><img alt="" width="16" height="15" id="signalActual"><span id="signalCount"></span></div>
    <div class="line">${btn('signalInvert','Invert','text')}${btn('signalClear','Clear','text')}
     ${btn('signalIcon',icon('download')+' Icon SVG','text','','Save only the 16 × 15 mark')}</div>
    <small>Drag to draw or erase. Use arrow keys to move and Space to toggle a square.</small>`:''
  current=null
  show(config[key][0]+' · Signal systems',`<section class="sgRoom">
   <div class="sgPrints">${compare(pair.key)}${compare(pair.other)}</div>
   <div class="sgBench">
    <div class="sgTool">${controls()}</div>
    <div class="sgInfo">
     <p>${config[key][1]}</p>${extra}
     <div class="line sgActions">${btn('signalExample',icon('dice')+' Try another','outline')}${btn('signalUndo','Undo','outline')}${btn('signalReset','Reset','text')}</div>
     <small>Edits last in this tab. SVG files keep your changes. Close to return to the original comparison.</small>
    </div>
   </div>
   <small class="sgLive" role="status"></small>
  </section>`,'wide sgDialog sg-'+key)
  paint()
  if(pixel)wireGrid()
  if(key==='punch-card')wireHeights()
  if(key==='split-flap')wireClock()
 }
 function paint(){
  const d=value()
  for(const img of $$('.signalPicture',modal)){
   const svg=currentFile(img.dataset.plate)
   img.src=uri(svg)
   img.alt=signalArt.describe(img.dataset.plate,value())
  }
  $('[data-act=signalUndo]',modal).disabled=!session.history.length
  let note=''
  if(key==='teletext'){
   const count=d.bits.split('1').length-1
   for(const button of $$('[data-pixel]',modal))button.setAttribute('aria-pressed',String(d.bits[button.dataset.pixel]==='1'))
   $('#signalActual').src=uri(signalArt.icon(d.bits,LIBRARY.diagramLicense))
   $('#signalCount').textContent=count+' / 240 squares'
   note=count+' inked squares'
  }else if(key==='split-flap'){
   $('#signalHour').value=d.hour
   $('#signalMinute').value=d.minute
   if($('#signalName').value!==d.name)$('#signalName').value=d.name
   note=signalArt.clock(d)+' to '+signalArt.dest(d.name)
  }else{
   for(const input of $$('[data-height]',modal)){
    const i=Number(input.dataset.height)
    input.value=d.points[i]
    $('b',input.parentNode).textContent=d.points[i]
    input.parentNode.classList.toggle('sgPoint',i===d.index)
   }
   $('[data-act=signalPen]',modal).textContent=d.hidden?'Show pen':'Hide pen'
   note='Point '+(d.index+1)+' at height '+d.points[d.index]
  }
  $('.sgLive',modal).textContent=note
 }
 function wireClock(){
  $('#signalHour').addEventListener('change',ev=>change({hour:Number(ev.target.value)}))
  $('#signalMinute').addEventListener('change',ev=>change({minute:Number(ev.target.value)}))
  $('#signalName').addEventListener('input',ev=>change({name:ev.target.value}))
 }
 function wireHeights(){
  const rack=$('.sgRidge',modal)
  const fields=$$('[data-height]',rack)
  let drag=null
  function update(ev){
   if(drag?.pointer!==ev.pointerId)return
   const d=value(),area=rack.getBoundingClientRect(),track=fields[0].getBoundingClientRect()
   const end=Math.max(0,Math.min(11,Math.floor((ev.clientX-area.left)*12/area.width)))
   const v=Math.max(0,Math.min(9,Math.round(9*(track.bottom-8-ev.clientY)/(track.height-16))))
   const start=drag.index??end,from=d.points[start]
   if(start===end&&d.index===end&&from===v)return
   if(!drag.changed)remember()
   const count=Math.abs(end-start)
   for(let i=1;i<count;i++)d.points[start+Math.sign(end-start)*i]=Math.round(from+(v-from)*i/count)
   d.points[end]=v
   d.index=drag.index=end
   drag.changed=true
   paint()
  }
  rack.addEventListener('pointerdown',ev=>{
   if(drag||ev.button!==0||!ev.target.matches('input'))return
   ev.preventDefault()
   rack.setPointerCapture(ev.pointerId)
   drag={pointer:ev.pointerId}
   ev.target.focus({preventScroll:true})
   update(ev)
  })
  rack.addEventListener('pointermove',update)
  for(const event of ['pointerup','pointercancel','lostpointercapture'])rack.addEventListener(event,ev=>{
   if(ev.pointerId===drag?.pointer)drag=null
  })
  for(const input of $$('[data-height]',modal)){
   let previous=false
   input.addEventListener('input',()=>{
    if(!previous)remember()
    previous=true
    const d=value()
    d.index=Number(input.dataset.height)
    d.points[d.index]=input.valueAsNumber
    paint()
   })
   input.addEventListener('change',()=>{previous=false})
  }
 }
 function wireGrid(){
  const grid=$('.sgGrid',modal)
  const buttons=$$('[data-pixel]',grid)
  function highlight(i){
   grid.style.setProperty('--sg-x',Math.floor(i%16/2))
   grid.style.setProperty('--sg-y',Math.floor(i/48))
  }
  grid.addEventListener('focusin',ev=>highlight(Number(ev.target.dataset.pixel)))
  grid.addEventListener('pointerover',ev=>{
   if(ev.target.matches('[data-pixel]'))highlight(Number(ev.target.dataset.pixel))
  })
  function focus(i){
   $('[tabindex="0"]',grid).tabIndex=-1
   buttons[i].tabIndex=0
   buttons[i].focus({preventScroll:true})
  }
  function stroke(end){
   const bits=Array.from(value().bits),start=gesture.last
   const x=start%16,y=Math.floor(start/16),dx=end%16-x,dy=Math.floor(end/16)-y
   // Fill skipped cells when a finger crosses several squares in one event.
   const n=Math.max(1,Math.abs(dx),Math.abs(dy))
   for(let j=0;j<=n;j++)bits[Math.round(y+j*dy/n)*16+Math.round(x+j*dx/n)]=gesture.ink
   highlight(end)
   gesture.last=end
   value().bits=bits.join('')
   paint()
  }
  function begin(i,pointer){
   remember()
   gesture={last:i,ink:value().bits[i]==='1'?'0':'1',pointer}
   stroke(i)
  }
  grid.addEventListener('pointerdown',ev=>{
   if(gesture||ev.button!==0||!ev.target.matches('[data-pixel]'))return
   ev.preventDefault()
   const i=Number(ev.target.dataset.pixel)
   focus(i)
   grid.setPointerCapture(ev.pointerId)
   begin(i,ev.pointerId)
  })
  grid.addEventListener('pointermove',ev=>{
   if(gesture?.pointer!==ev.pointerId)return
   const next=document.elementFromPoint(ev.clientX,ev.clientY)?.closest('[data-pixel]')
   if(next&&gesture.last!==Number(next.dataset.pixel))stroke(Number(next.dataset.pixel))
  })
  for(const event of ['pointerup','pointercancel','lostpointercapture'])grid.addEventListener(event,ev=>{
   if(gesture?.pointer===ev.pointerId)gesture=null
  })
  grid.addEventListener('click',ev=>{
   if(!gesture&&ev.detail===0&&ev.target.matches('[data-pixel]')){
    begin(Number(ev.target.dataset.pixel),null)
    gesture=null
   }
  })
  grid.addEventListener('keydown',ev=>{
   const i=Number(ev.target.dataset.pixel),col=i%16
   const next={ArrowUp:i-16,ArrowDown:i+16,ArrowLeft:col?i-1:i,ArrowRight:col<15?i+1:i,Home:i-col,End:i+15-col}
   if(!Object.hasOwn(next,ev.key))return
   ev.preventDefault()
   if(buttons[next[ev.key]])focus(next[ev.key])
  })
 }
 function example(){
  const i=session.example++%3
  if(key==='split-flap'){
   change([{hour:8,minute:8,name:'PIER 4'},{hour:11,minute:11,name:'LAST KEY'},{hour:23,minute:59,name:'TIDE'}][i])
  }else if(key==='punch-card'){
   change({points:[[0,1,2,3,4,5,6,7,8,9,8,7],[7,8,7,6,2,1,2,6,7,7,8,7],[0,2,8,2,0,1,2,3,9,3,2,0]][i],index:[9,5,8][i]})
  }else{
   const bits=times(240,j=>{
    const x=j%16,y=Math.floor(j/16),a=Math.abs(x-7.5),b=Math.abs(y-7)
    const on=i===0?(a+b<7&&a+b>4||a+b<2):
     i===1?(x<8&&x>=9-y&&y<11||x>8&&x<=y+5&&y<11||y===12&&a<7||y===13&&a<6):
     (a<=1||b<1||a+b<6&&Math.abs(a-b)<1.5||a+b===10.5)
    return on?'1':'0'
   })
   change({bits})
  }
 }
 // This function also runs in the downloaded file. Read the one permitted user
 // field from a data attribute. Derive the digits anew from the viewer's clock.
 function runClock(art){
  const face=document.querySelector('main'),title=document.querySelector('time')
  const info=document.querySelector('small')
  const destination=document.body.dataset.destination
  const buttons=document.querySelectorAll('button')
  for(const button of buttons)button.onclick=()=>{
   face.className=button.dataset.mode
   for(const b of buttons)b.setAttribute('aria-pressed',String(button===b))
  }
  let timer
  function paint(){
   clearTimeout(timer)
   const now=new Date()
   const state={name:destination,hour:now.getHours(),minute:now.getMinutes()}
   title.dateTime=title.textContent=art.clock(state)
   info.textContent=now.toLocaleDateString('en',{weekday:'long',month:'long',day:'numeric'})+' · Local time'
   for(const img of document.images){
    const guide={name:img.dataset.name,key:img.dataset.face}
    const src=art.render(guide,document.querySelector('pre').textContent,state)
    img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(src)
    img.alt=art.describe(guide.key,state)
   }
   timer=setTimeout(paint,60050-now.getSeconds()*1000-now.getMilliseconds())
  }
  document.addEventListener('visibilitychange',paint)
  paint()
 }
 function saveClock(){
  const nonce=Array.from(crypto.getRandomValues(new Uint8Array(18)),n=>n.toString(16).padStart(2,'0')).join('')
  const script=`(${runClock.toString()})((${createSignalArt.toString()})())`
  const source=`<!doctype html><html lang="en"><head><meta charset="utf-8">
   <meta name="viewport" content="width=device-width,initial-scale=1">
   <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'nonce-${nonce}'; base-uri 'none'">
   <title>Harbor clock · Design Style Library</title>
   <style>
    *{box-sizing:border-box}body{background:#131718;color:#fff9e9;max-width:1800px;width:92%;margin:auto;font:16px/1.35 Arial,sans-serif}
    article{display:flex;flex-direction:column;justify-content:center;min-height:100dvh;gap:clamp(20px,4vw,60px);padding:32px 0}
    header,footer,nav{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px 24px}
    h1,small{margin:0;display:block}h1{font-size:clamp(20px,2.2vw,38px);letter-spacing:-.04em}
    nav{justify-content:start;gap:6px}small,footer,details{color:#c5c6bc}small{margin-top:5px}
    button{border:1px solid #667065;color:inherit;background:none;padding:12px 16px;border-radius:28px;cursor:pointer;font-weight:bold}
    button[aria-pressed=true]{background:#ffbf48;color:#15191b;border-color:transparent}
    button:focus-visible{outline:3px solid white;outline-offset:3px}
    main{display:grid;grid-template-columns:1fr 1fr;gap:2vw}img{width:100%;display:block;height:auto;border-radius:2.7% / 4%}
    main:not(.both){display:block}main:not(.both) img{max-width:min(1100px,91dvh);margin:auto}
    .board img+img,.clock img:first-child{display:none}
    time{font:700 28px monospace;color:#ffbf48}footer{font-size:14px;padding-top:20px;border-top:1px solid #4b514f}
    pre{white-space:pre-wrap;font-size:13px}summary{cursor:pointer}
    @media(max-width:760px){main{grid-template-columns:1fr;gap:14px}nav{gap:4px}button{padding:10px 14px}footer{gap:9px 16px}}
   </style></head><body data-destination="${e(signalArt.dest(value().name))}"><article>
   <header><div><h1>Harbor clock</h1><small>Local time</small></div>
    <nav aria-label="Clock face"><button data-mode="both" aria-pressed="true">Both</button><button data-mode="board" aria-pressed="false">Board</button><button data-mode="clock" aria-pressed="false">Digits</button></nav>
   </header><main class="both">${html([pair.key,pair.other],k=>`<img width="900" height="600" data-face="${k}" data-name="${e(item(k).name)}" alt="">`)}</main>
   <footer><time></time>Fictional ferry service · First departure shows local time.
    <details><summary>Forma contributors · MIT</summary><pre>${e(LIBRARY.diagramLicense)}</pre></details></footer>
   </article><script nonce="${nonce}">${script}</script></body></html>`
  download('design-style-library-harbor-clock.html',source,'text/html')
 }
 function saveCSV(){
  const rows=value().points.map((height,i)=>[i+1,height].join(','))
  download('design-style-library-ridge.csv',['point,height',...rows].join('\r\n')+'\r\n','text/csv')
 }
 const actions={
  signalClock:saveClock,signalCSV:saveCSV,
  openSignal:open,signalExample:example,
  signalSave:k=>download('design-style-library-'+k+'-study.svg',currentFile(k),'image/svg+xml'),
  signalIcon:()=>download('design-style-library-one-bit-mark.svg',signalArt.icon(value().bits,LIBRARY.diagramLicense),'image/svg+xml'),
  signalClear:()=>change(key==='teletext'?{bits:'0'.repeat(240)}:{points:Array(12).fill(0)}),
  signalInvert:()=>change({bits:times(240,i=>value().bits[i]==='1'?'0':'1')}),
  signalUndo:()=>{
   if(!session.history.length)return
   session.data=session.history.pop()
   paint()
  },
  signalReset:()=>{
   remember()
   session.data=signalArt.fresh(key)
   paint()
  },
  signalTick:()=>{
   const d=value(),next=(60*d.hour+d.minute+1)%1440
   change({hour:Math.floor(next/60),minute:next%60})
  }
 }
 function invite(k){
  const match=pairs.find(k)
  if(!match||!enabled(match.key))return ''
  return route('pair/'+match.key+'/'+match.recipe+'/edit','<span><small>Signal systems · Edit both</small>'+config[match.key][0]+'</span>'+icon('arrow'),'studyInvite')
 }
 return {enabled,launch,invite,open,actions}
})()
