/* Local image search. Keep one decoded picture in memory. The page and its
   filters stay mounted while the visitor follows a match and comes back. */
icons.picture='<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m4 17 5-4 3 2 5-6 4 5"/>'
function colorSpace(c){
 const [r,g,b]=rgb(c).map(x=>x<11?x/3294.6:((x/255+.055)/1.055)**2.4)
 const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b)
 const m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b)
 const s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b)
 return [.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s]
}
function nearestColors(colors,collection){
 const ds=paletteDistances(colors,collection)
 return collection.slice().sort((a,b)=>ds.get(a)-ds.get(b))
}
const colorGap=(a,b)=>Math.hypot(.68*(a[0]-b[0]),a[1]-b[1],a[2]-b[2])
function paletteDistances(colors,collection){
 const measure=(a,b)=>a.reduce((t,c)=>t+Math.min(...b.map(x=>colorGap(c,x))),0)/a.length
 const src=colors.map(colorSpace)
 return new Map(collection.map(g=>{let p=(g.colors||g.palette).map(colorSpace);return [g,measure(src,p)+measure(p,src)]}))
}
function picturePalette(pixels){
 const buckets=new Map()
 for(let j=0;j<pixels.length;j+=4){
  if(pixels[j+3]<160)continue
  const key=(pixels[j]>>5)*64+(pixels[j+1]>>5)*8+(pixels[j+2]>>5)
  let a=buckets.get(key)||[0,0,0,0]
  for(let k=0;k<3;k++)a[k]+=pixels[j+k]
  a[3]++;buckets.set(key,a)
 }
 let sorted=[...buckets.values()].sort((a,b)=>b[3]-a[3])
 let colors=[]
 for(let [r,g,b,n] of sorted){
  const color='#'+[r,g,b].map(c=>Math.round(c/n).toString(16).padStart(2,'0')).join('')
  if(colors.every(h=>Math.hypot(...rgb(h).map((v,i)=>v-rgb(color)[i]))>64))colors.push(color)
  if(colors.length===6)break
 }
 return colors
}

// Muted surroundings can outnumber the few strong accents that make an image
// recognizable. Weight vivid colors in both palettes, then compare the widest miss.
function pictureDistance(colors){
 const convert=list=>list.map(color=>{
  const p=colorSpace(color)
  return {p,weight:1+22*Math.hypot(p[1],p[2])}
 })
 const from=convert(colors)
 function directed(a,b){
  let sum=0,weight=0,miss=0
  for(const c of a){
   const d=Math.min(...b.map(v=>colorGap(v.p,c.p)))
   sum+=d*c.weight
   weight+=c.weight
   miss=Math.max(miss,d)
  }
  return .7*sum/weight+.3*miss
 }
 return g=>{
  const to=convert(inks(g))
  return 1.35*directed(from,to)+.65*directed(to,from)
 }
}

const pictureFinder=(()=>{
 const panel=document.createElement('dialog'),studies=LIBRARY.details
 panel.id='pictureSearch'
 panel.setAttribute('aria-labelledby','picTitle')
 panel.addEventListener('close',()=>{if(!panel.open)panel.remove()})
 const filePick=document.createElement('input')
 filePick.type='file';filePick.accept='image/png,image/jpeg,image/webp'
 const whole=[0,0,100,100],batch=12
 const clamp=(v,min,max)=>Math.min(max,Math.max(min,v))
 const one=(s)=>$(s,panel)
 const many=(s)=>$$(s,panel)
 const example=id=>studies.find(d=>d.id===id)
 const command=(action,label,cls='',value='',attrs='')=>'<button class="'+cls+'" type="button" data-pic="'+action+'" data-value="'+e(value)+'" '+attrs+'>'+label+'</button>'
 let serial=0,visit,originDetail,request=0,loading,study,photo,area,method,pin,sample,results=[],query,scope,drag,returnQueue,priorArea
 function invite(w){
  const d=studies.find(g=>g.key===w.key)
  return d&&!panel.open?btn('picture','Find matches for a detail '+icon('arrow'),'drawerLink',d.id):''
 }
 function bar(active){
  return '<div class="dialogbar"><h2 id="picTitle">'+icon('picture')+' Find by image</h2><div class="line">'+
   (active?command('jump','<canvas aria-hidden="true"></canvas><span>Matches ↓</span>','picJump')+command('clear','New picture','soft'):'')+
   command('close',icon('close'),'ib','','aria-label="Close image search and clear picture"')+'</div></div>'
 }
 function showPanel(markup,cls){
  if(one('#status'))document.body.append(one('#status'))
  panel.className=cls
  panel.innerHTML=markup
  if(!panel.isConnected)document.body.append(panel)
  if(!panel.open)panel.showModal()
  panel.scrollTop=0
  one('[data-pic=close]').focus({preventScroll:true})
 }
 function forget(){
  busy(false)
  request++
  for(const cv of many('canvas'))cv.width=cv.height=0
  photo=study=sample=pin=drag=priorArea=point=null
  picking=false
  results=[];query=''
  if(one('#status'))document.body.append(one('#status'))
  if($('#picEvidence'))clearProof()
  panel.replaceChildren()
 }
 function release(restoreSource=false){
  forget()
  visit=null;returnQueue=null
  const source=originDetail
  originDetail=null
  if(panel.open)panel.close()
  if(restoreSource===true&&source){
   showDetail(source.key)
   modal.scrollTop=source.top
   $('[data-act=picture]',modal)?.focus({preventScroll:true})
  }
 }
 function close(){
  if(visit&&history.state?.picVisit===visit){history.back();return}
  release(true)
 }
 function followPage(){
  if(visit&&history.state?.picVisit!==visit)release()
 }
 function inspect(key,button){
  if(!panel.open||!visit||!panel.contains(button))return false
  if(picking)sampling(false)
  returnQueue=queue
  queue=results
  const evidence=button.dataset.pic==='proof'
  history.pushState({picVisit:visit,picPeek:key,evidence},'')
  return true
 }
 function clearProof(){
  const cv=$('#picEvidence canvas')
  if(cv)cv.width=cv.height=0
  if($('#picEvidence'))$('#picEvidence').remove()
 }
 function restore(){
  const state=history.state
  if(visit&&state?.picVisit===visit){
   if(state.picPeek){
    if(!modal.open)returnQueue=queue
    queue=results
    if(state.evidence)proof(item(state.picPeek))
    else showDetail(state.picPeek)
   }else{
    hide()
    if(returnQueue)queue=returnQueue
    returnQueue=null
    clearProof()
   }
   return true
  }
  if(panel.open){
   const origin=visit&&state?.picOrigin===visit
   if(returnQueue&&origin)queue=returnQueue
   hide();release(origin)
   if(origin)return true
  }
  return false
 }
 document.addEventListener('close',event=>{
  if(event.target.id!=='modal'||modal.open||!visit)return
  clearProof()
  if(history.state?.picVisit===visit&&history.state.picPeek)history.back()
  else followPage()
 },true)
 panel.addEventListener('keydown',ev=>ev.stopPropagation())
 panel.addEventListener('cancel',ev=>{ev.preventDefault();if(picking)sampling(false);else close()})
 window.addEventListener('pagehide',release)

 function open(id){
  if(!panel.open)originDetail=modal.open&&current&&example(id)?{key:current,top:modal.scrollTop}:null
  hide()
  forget()
  if(visit)history.replaceState({picVisit:visit},'','#picture')
  showPanel(bar(false)+'<div class="picWelcome">'+
   command('choose',icon('plus')+'<strong>Drop or paste a picture</strong><span>Choose a file · PNG, JPEG or WebP</span>','dropImage')+
   '<p>Search the whole picture or frame one detail. Your file stays in this tab and clears when you close image search.</p>'+
   '<h3>Try a museum detail</h3><div class="picExamples">'+html(studies,d=>{
    const work=item(d.key)
    return command('example','<img alt="" src="'+work.image+'"><span>'+e(d.title)+' '+icon('arrow')+'</span>','',d.id)
   })+'</div><small>Cleveland Museum of Art · CC0</small></div>','picStart')
  if(example(id))start(example(id))
 }
 function busy(flag){
  panel.setAttribute('aria-busy',String(flag))
 }
 async function pack(){
  if(!loading)loading=new Promise((resolve,reject)=>{
   const script=document.createElement('script')
   script.src='assets/details.js'
   script.onload=resolve;script.onerror=reject
   document.head.append(script)
  }).catch(error=>{loading=null;throw error})
  await loading
 }
 async function start(d,file){
  if(file&&!['image/png','image/jpeg','image/webp'].includes(file.type)){
   toast('Choose a PNG, JPEG or WebP picture');return
  }
  if(!panel.open)open()
  const token=++request
  busy(true)
  let source,ready
  try{
   if(d){
    await pack()
    if(token!==request)return
    source=new Image()
    source.src=window.FORMA_DETAILS[d.key]
    await source.decode()
   }else source=await createImageBitmap(file)
   if(token!==request)return
   const cv=document.createElement('canvas')
   const ratio=Math.min(1,2400/Math.max(source.width,source.height))
   cv.width=Math.max(1,Math.round(source.width*ratio))
   cv.height=Math.max(1,Math.round(source.height*ratio))
   cv.getContext('2d',{willReadFrequently:true}).drawImage(source,0,0,cv.width,cv.height)
   if(!measure(cv,whole).colors.length){toast('This picture is transparent. Choose another.');return}
   ready=cv
  }catch{
   if(token===request)toast(d?'Could not load this example. Try again.':'Could not read that picture.')
   return
  }finally{
   source?.close?.()
   if(token===request)busy(false)
  }
  forget()
  study=d;photo=ready;area=d?.regions[0].box||whole
  method=d?.lens||'balance';scope='all'
  const hash='#picture'+(d?'/'+d.id:'')
  if(!visit){
   visit=performance.timeOrigin+'-'+(++serial)
   history.replaceState({...history.state,picOrigin:visit},'')
   history.pushState({picVisit:visit},'',hash)
  }else history.replaceState({picVisit:visit},'',hash)
  desk()
 }
 filePick.onchange=()=>{const f=filePick.files[0];filePick.value='';if(f)start(null,f)}
 document.addEventListener('paste',ev=>{
  if(ev.target.matches?.('textarea,input,[contenteditable]')||modal.open)return
  const file=ev.clipboardData?.files[0]
  if(file?.type.startsWith('image/')){ev.preventDefault();start(null,file)}
 })
 document.addEventListener('dragover',ev=>{if(ev.dataTransfer.types.includes('Files'))ev.preventDefault()})
 document.addEventListener('drop',ev=>{
  if(!ev.dataTransfer.files.length)return
  ev.preventDefault()
  if(!modal.open)start(null,ev.dataTransfer.files[0])
 })
 function paint(canvas,source,box){
  const [x,y,w,h]=box.map((v,i)=>v*(i%2?source.height:source.width)/100)
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  ctx.drawImage(source,x,y,w,h,0,0,canvas.width,canvas.height)
  return ctx
 }
 function measure(source,box){
  const cv=document.createElement('canvas')
  cv.width=cv.height=108
  const pixels=paint(cv,source,box).getImageData(0,0,108,108).data
  return {colors:picturePalette(pixels),metrics:measureImage(pixels)}
 }
 // Selection is in percentages of the uncropped picture, never the matte.
 function drawBox(box){
  const [x,y,w,h]=box
  const frame=one('#picFrame')
  Object.assign(frame.style,{left:x+'%',top:y+'%',width:w+'%',height:h+'%'})
  frame.setAttribute('aria-label','Search area, '+Math.round(w)+'% wide, '+Math.round(h)+'% high at '+Math.round(x)+'%, '+Math.round(y)+'%')
  frame.classList.toggle('picWhole',w===100&&h===100)
 }
 function select(box){
  if(picking)sampling(false)
  const input=measure(photo,box)
  if(!input.colors.length){drawBox(area);toast('No visible color here. Try another area.');return}
  if(area!==whole&&box===whole)priorArea=area
  sample=input;area=box;pin=null
  const mini=one('.picJump canvas')
  mini.width=100;mini.height=Math.max(1,Math.min(300,Math.round(100*photo.height*box[3]/(photo.width*box[2]))))
  paint(mini,photo,box)
  const recover=one('[data-pic=recover]')
  recover.hidden=area!==whole||!priorArea
  drawBox(area)
  const preset=study?.regions.find(r=>r.box===box)
  one('#picCue').textContent=preset?.note||(area===whole?'Drag across the picture to search just one detail.':'Move the frame or drag a corner to resize it.')
  many('[data-pic=area]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.value===String(preset?study.regions.indexOf(preset):area===whole?'whole':Object.keys(locations).find(k=>locations[k]===box)))))
  one('#picColors').innerHTML=html(input.colors,c=>command('pin','<i style="background:'+c+'"></i>','',c,'aria-label="Find '+c+'" title="Find '+c+'"'))
  rankMatches()
 }
 function moveBox(b,dx,dy){
  return [clamp(b[0]+dx,0,100-b[2]),clamp(b[1]+dy,0,100-b[3]),b[2],b[3]]
 }
 function sizeBox(b,k){
  const [x,y,w,h]=b,nw=clamp(w*k,5,100),nh=clamp(h*k,5,100)
  return moveBox([x,y,nw,nh],(w-nw)/2,(h-nh)/2)
 }
 // Sample a point in the active frame. Read the decoded picture, so the
 // display matte, shading, handles and focus ring never affect a match.
 let picking=false,point
 function sampling(on){
  picking=on
  one('.picStage').classList.toggle('picPicking',on)
  const toggle=one('[data-pic=dropper]')
  toggle.setAttribute('aria-pressed',String(on))
  $('span',toggle).textContent=on?'Cancel':'Pick'
  one('#picLoupe').hidden=!on
  one('#picInstruction').hidden=!on
  if(on){
   const [x,y,w,h]=area
   magnify(x+w/2,y+h/2)
   one('#picFrame').focus({preventScroll:true})
   if(one('.picStage').getBoundingClientRect().top<panel.getBoundingClientRect().top+60)panel.scrollTop=0
  }
 }
 function magnify(px,py){
  const [x,y,w,h]=area
  const vx=clamp(px,x,x+w),vy=clamp(py,y,y+h)
  const ix=Math.min(photo.width-1,Math.floor(vx*photo.width/100))
  const iy=Math.min(photo.height-1,Math.floor(vy*photo.height/100))
  const [r,g,b,a]=photo.getContext('2d').getImageData(ix,iy,1,1).data
  const color=a<160?'':'#'+[r,g,b].map(c=>c.toString(16).padStart(2,'0')).join('')
  point={x:vx,y:vy,color}
  Object.assign(one('#picAim').style,{left:vx+'%',top:vy+'%'})
  const lens=one('#picLoupe')
  lens.classList.toggle('picLeft',vx>50)
  const cv=$('canvas',lens),ctx=cv.getContext('2d')
  ctx.imageSmoothingEnabled=false
  ctx.clearRect(0,0,150,150)
  ctx.drawImage(photo,ix-12,iy-12,25,25,0,0,150,150)
  ctx.strokeStyle='white';ctx.strokeRect(71.5,71.5,7,7)
  ctx.strokeStyle='black';ctx.strokeRect(70.5,70.5,9,9)
  $('output',lens).textContent=color.toUpperCase()||'Clear'
  $('i',lens).style.background=color||'transparent'
 }
 function applySample(){
  if(!point.color){toast('Choose a visible pixel.');return}
  pin=point.color
  sampling(false)
  rankMatches()
 }
 function attachFrame(){
  const board=one('#picBoard'),frame=one('#picFrame')
  function position(ev){
   const r=board.getBoundingClientRect()
   return [clamp(100*(ev.clientX-r.left)/r.width,0,100),clamp(100*(ev.clientY-r.top)/r.height,0,100)]
  }
  board.onpointerdown=ev=>{
   if(ev.button!==0||drag)return
   const [x,y]=position(ev)
   if(picking){magnify(x,y);drag={id:ev.pointerId,pixel:true};board.setPointerCapture(ev.pointerId);return}
   const corner=ev.target.dataset.corner
   const inside=frame.contains(ev.target)&&!frame.classList.contains('picWhole')
   const ax=corner?(area[0]+(corner.includes('w')?area[2]:0)):x
   const ay=corner?(area[1]+(corner.includes('n')?area[3]:0)):y
   drag={x,y,ax,ay,id:ev.pointerId,move:inside&&!corner}
   board.setPointerCapture(ev.pointerId)
   frame.focus({preventScroll:true})
  }
  board.onpointermove=ev=>{
   if(picking&&(!drag||drag.id===ev.pointerId)){magnify(...position(ev));return}
   if(drag?.id!==ev.pointerId)return
   const [x,y]=position(ev)
   const {ax,ay}=drag
   if(drag.move)drag.box=moveBox(area,x-drag.x,y-drag.y)
   else{
    if(Math.abs(x-ax)<4||Math.abs(y-ay)<4)return
    drag.box=[Math.min(x,ax),Math.min(y,ay),Math.abs(x-ax),Math.abs(y-ay)]
   }
   drawBox(drag.box)
  }
  board.onpointerup=ev=>{
   if(drag?.id!==ev.pointerId)return
   if(drag.pixel){drag=null;if(picking)applySample();return}
   const {x,y,box}=drag
   drag=null
   if(box)select(box)
   else if(!frame.classList.contains('picWhole'))select(moveBox(area,x-area[0]-area[2]/2,y-area[1]-area[3]/2))
   else select(moveBox([0,0,40,40],x-20,y-20))
  }
  board.onlostpointercapture=ev=>{
   if(drag?.id===ev.pointerId){drag=null;drawBox(area)}
  }
  frame.onkeydown=ev=>{
   if(ev.altKey||ev.ctrlKey||ev.metaKey)return
   const delta=ev.shiftKey?10:2
   const arrows={ArrowLeft:[-delta,0],ArrowRight:[delta,0],ArrowDown:[0,delta],ArrowUp:[0,-delta]}
   if(picking){
    if(ev.key==='Enter'||ev.key===' ')applySample()
    else if(Object.hasOwn(arrows,ev.key)){
     const [dx,dy]=arrows[ev.key]
     magnify(point.x+dx*50/photo.width,point.y+dy*50/photo.height)
    }else return
   }else if(Object.hasOwn(arrows,ev.key))select(moveBox(area,...arrows[ev.key]))
   else if(['+','='].includes(ev.key))select(sizeBox(area,.8))
   else if(ev.key==='-')select(sizeBox(area,1.25))
   else if(ev.key==='Home')select(whole)
   else return
   ev.preventDefault()
  }
 }
 function desk(){
  const source=study&&item(study.key)
  const kinds=uniq(works.map(w=>w.family)).sort()
  const groups=[['all','All pictures'],['guides','Style guides'],['works','Museum works']]
  const regions=study?.regions||[]
  const presets=command('area','Whole picture','','whole')+command('recover','Last detail','','','hidden')+
   html(regions,(r,i)=>command('area',e(r.label),'',i))+
   (!study?command('area','Center','','center')+command('area','Top half','','top')+command('area','Bottom half','','bottom'):'')
  const width=photo.width,height=photo.height
  const src=source?'<div class="picCredit">'+external(source.url,source.name)+'<small>Cleveland Museum of Art · CC0</small></div>':
   '<small class="picCredit">Local picture · Cleared on close</small>'
  showPanel(bar(true)+`<div class="picDesk">
   <aside class="picOrigin">
    <div class="picStage"><div id="picBoard" style="--ratio:${width/height}">
     <div id="picFrame" tabindex="0" role="group" aria-describedby="picKeys">${html(['nw','ne','sw','se'],k=>'<i data-corner="'+k+'"></i>')}</div>
     <i id="picAim"></i>
    </div>
    <div hidden id="picLoupe"><canvas width="150" height="150" aria-hidden="true"></canvas><div><i></i><output></output></div></div></div>
    <p hidden id="picInstruction">Pick inside the frame. Use the arrows and Enter or tap a point.</p>
    <div class="picCuts" role="group" aria-label="Frame a detail">${presets}</div>
    <p id="picCue"></p>
    <div id="picKeys">Focus the frame. Use + or − to zoom and arrows to move.</div>
    <div class="between picSwatches"><h3>Match a color</h3>${command('dropper',icon('focus')+'<span>Pick</span>','text','','aria-label="Pick a color inside the frame" aria-pressed="false"')}${command('copy',icon('copy')+' Copy palette','text')}</div>
    <div id="picColors" role="group" aria-label="Rank by a single color"></div>
    <div id="picPinned"></div>
    ${src}
   </aside>
   <section class="picMatches">
    <div id="picModes" role="group" aria-label="Look for">${html(Object.entries(lensNames),([k,v])=>btn('findLens',v,'',k))}</div>
    <p id="picReason"></p>
    <div class="picFilters">
     <div class="search">${icon('search')}<input type="search" autocomplete="off" id="picQuery" placeholder="Filter matches…" aria-label="Filter matches"></div>
     <select id="picScope" aria-label="Search in">${options(groups,scope)}<optgroup label="Museum collection">${options(kinds.map(k=>['kind/'+k,k]),scope)}</optgroup></select>
    </div>
    <div id="picResults"></div>
   </section>
  </div>`,'picActive')
  photo.className='sourcePic'
  photo.setAttribute('aria-label',source?.name||'Your local picture')
  one('#picBoard').prepend(photo)
  attachFrame()
  one('#picQuery').oninput=ev=>{query=ev.target.value;rankMatches()}
  one('#picScope').onchange=ev=>{scope=ev.target.value;rankMatches()}
  select(area);jumpLabel()
 }
 const notes={
  balance:'Palette, light and fine detail, considered together.',
  hue:'Compare all the colors in the frame with each palette.',
  form:'Look for similar arrangements of light, shadow and edges.',
  grain:'Follow the direction of edges, fine marks and contrast.',
  surprise:'Keep a related palette and look for a different composition.'
 }
 function result(g){
  const k=g.key
  const tint=pin?closest(pin,inks(g)):''
  const label=tint?'<i class="picPair" style="background:linear-gradient(90deg,'+pin+' 50%,'+tint+' 50%)"></i>'+tint.toUpperCase():e(g.family)
  return '<article class="card">'+btn('detail',thumb(g),'cover',k,'Open '+g.name)+
   (!g.image?cmpButton(k):'')+'<div class="meta">'+btn('detail',e(g.name),'name',k)+saveButton(k)+'</div>'+
   '<div class="picLine"><small>'+label+'</small>'+command('proof','Why?','text',k,'aria-label="Why '+e(g.name)+'?"')+'</div></article>'
 }
 function closest(color,colors){
  const a=colorSpace(color)
  return colors.reduce((best,c)=>colorGap(a,colorSpace(c))<colorGap(a,colorSpace(best))?c:best)
 }
 function rankMatches(){
  const terms=words(query)
  const group=scope==='guides'?guides:scope==='works'?works:scope.startsWith('kind/')?works.filter(w=>w.family===scope.slice(5)):[...guides,...works]
  const seen=new Set(study?[study.key]:[])
  const pool=group.filter(g=>{
   const k=g.art?.work||g.key
   if(seen.has(k)||!terms.every(t=>(g.image?blobs.get(g.key):vocab[g.key]).includes(t)))return false
   seen.add(k)
   return true
  })
  if(pin){
   const target=colorSpace(pin)
   results=pool.map(g=>({g,d:Math.min(...inks(g).map(c=>colorGap(target,colorSpace(c))))})).sort((a,b)=>a.d-b.d).map(v=>v.g)
  }else{
   const gap=pictureDistance(sample.colors)
   const ranked=method==='hue'?pool.map(g=>({g,score:gap(g)})):scoreImages(sample,pool,method)
   if(method==='balance'||method==='surprise'){
    const old=paletteDistances(sample.colors,pool)
    for(const entry of ranked)entry.score+=3*(gap(entry.g)-old.get(entry.g))
   }
   results=ranked.sort((a,b)=>a.score-b.score).map(v=>v.g)
   // Keep guides within reach when the much larger museum set dominates.
   if(scope==='all'){
    for(let i=2;i<Math.min(results.length,batch);i+=3){
     if(results.slice(i-2,i+1).some(g=>!g.image))continue
     const next=results.findIndex((g,j)=>j>i&&!g.image)
     if(next<0)break
     results.splice(i,0,...results.splice(next,1))
    }
   }
  }
  if(matchMedia('(min-width:851px)').matches)panel.scrollTop=0
  many('#picModes button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.id===(pin?'hue':method))))
  many('#picColors button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.value===pin)))
  one('[data-pic=copy]').innerHTML=icon('copy')+(pin?' Copy '+pin.toUpperCase():' Copy palette')
  one('#picPinned').innerHTML=pin?command('unpin','<i style="background:'+pin+'"></i> Clear color '+icon('close'),'text'):''
  one('#picReason').textContent=pin?'Closest swatch to '+pin.toUpperCase()+' in each palette. The split chips show both colors.':notes[method]
  const host=one('#picResults')
  host.innerHTML=results.length?'<div class="picGrid"></div>':'<div class="picEmpty"><h3>No pictures match these filters</h3>'+command('reset','Show all pictures','outline')+'</div>'
  const list=one('.picGrid')
  function append(start,end){
   list.insertAdjacentHTML('beforeend',html(results.slice(start,end),result))
   return $('.cover',list.children[start])
  }
  if(list&&results.length<=batch)list.insertAdjacentHTML('beforebegin','<p class="picAmount" role="status">'+results.length+(results.length===1?' picture':' pictures')+'</p>')
  if(list)append(0,batch)
  paging.mount(host,list,results.length,Math.min(batch,results.length),batch,'<button class="outline">Show more</button>',append,24)
 }
 // Expose the actual inputs to the comparison instead of a confidence score.
 function evidence(a,b){
  const axis=m=>{
   const horizontal=m.tone.reduce((sum,v,i)=>sum+(i%4<2?-v:v),0)/8
   const vertical=m.tone.reduce((sum,v,i)=>sum+(i<8?-v:v),0)/8
   if(Math.max(Math.abs(horizontal),Math.abs(vertical))<8)return 'even'
   return Math.abs(horizontal)>Math.abs(vertical)?(horizontal<0?'left':'right'):(vertical<0?'top':'bottom')
  }
  if(!pin&&method==='grain'){
   const angle=m=>['vertical','diagonal','diagonal','horizontal','diagonal','diagonal'][m.angle.indexOf(Math.max(...m.angle))]
   if(a.angle.every(v=>!v)||b.angle.every(v=>!v))return 'One sample has no measurable edges. Try a wider frame.'
   return angle(a)===angle(b)?'Both pictures have strong '+angle(a)+' edges.':'The strongest edges run '+angle(a)+'ly'+' in your frame. In the match they run '+angle(b)+'ly'+'.'
  }
  const light=m=>axis(m)==='even'?'fairly even in brightness':'lighter toward the '+axis(m)
  if(axis(a)===axis(b))return 'Both pictures are '+light(a)+'.'
  return 'Your frame is '+light(a)+'. The match is '+light(b)+'.'
 }
 // Trace either palette across to the nearest swatch on the other side.
 function compareColors(pair){
  const bands=$$('.picCompare .picBand',modal)
  function trace(colors){
   bands.forEach((band,i)=>{
    for(const chip of $$('button',band))chip.classList.toggle('picNear',chip.dataset.id===colors[i])
   })
   const display=$('.picMatchPair',modal)
   for(const [i,chip] of $$('button',display).entries()){
    chip.style.background=chip.dataset.id=colors[i]
    chip.setAttribute('aria-label',chip.title='Copy '+colors[i])
   }
   $('small',display).textContent=colors.join(' → ').toUpperCase()
  }
  trace(pair)
  bands.forEach((band,side)=>{
   const other=$$('button',bands[1-side]).map(b=>b.dataset.id)
   for(const chip of $$('button',band)){
    const c=chip.dataset.id,match=closest(c,other)
    const highlight=()=>{
     $('.picMatchPair span',modal).textContent='Nearby colors'
     trace(side?[match,c]:[c,match])
    }
    chip.onfocus=chip.onpointermove=chip.onclick=highlight
   }
  })
 }
 function proof(g){
  current=null
  const value=m=>'<div class="picTone">'+html(m.tone,v=>'<i style="background:hsl(0 0% '+clamp(50+v*.9,3,97)+'%)"></i>')+'</div>'
  const edges=m=>'<div class="picEdges">'+html(m.angle,(v,i)=>'<i style="height:'+clamp(2*v,4,100)+'%"><b style="transform:rotate('+(90+30*i)+'deg)"></b></i>')+'</div>'
  const paletteRow=colors=>'<div class="picBand">'+html(colors,c=>btn('color','','',c,'Copy '+c,'style="background:'+c+'"'))+'</div>'
  const left=sample.metrics,right=measured(g)
  const nearest=(pin?[pin]:sample.colors).map(c=>[c,closest(c,inks(g))])
  const distance=([x,y])=>colorGap(colorSpace(x),colorSpace(y))
  const pair=nearest.sort((a,b)=>distance(a)-distance(b))[0]
  const other=g.art?.work?item(g.art.work):g
  const target=other.image?artView(other):thumb(g)
  show('Why this match?',`<section id="picEvidence">
   <p>${pin?'This color search ranks each picture by its closest swatch.':notes[method]}</p>
   <div class="picMatchPair"><span>${pin?'Picked color':'Closest pair'}</span>${paletteRow(pair)}<small>${pair.join(' → ').toUpperCase()}</small></div>
   <small class="picHint">Point to a swatch to find its nearest neighbor. Press to copy.</small>
   <div class="picCompare">
    <article><h3>Inside the frame</h3><div class="picExample"><canvas role="img" aria-label="Selected area"></canvas></div>
     ${paletteRow(sample.colors)}<div class="picMeters">${value(left)}${edges(left)}</div></article>
    <article><h3>${e(g.name)}</h3><div class="picExample">${target}</div>
     ${paletteRow(inks(g))}<div class="picMeters">${value(right)}${edges(right)}</div></article>
   </div>
   <p class="picFact">${evidence(left,right)} The squares show relative light. Taller bars mean stronger edges in that direction.</p>
   <small>Swatches are sampled colors or a guide palette. The maps use 108 × 108 samples. Paper and shadows can affect them. Similarity does not establish influence.</small>
   <div class="between">${command('return',icon('back')+' Matches','text')}${btn('detail',g.image?'View object':'Read guide','black',g.key)}</div>
  </section>`,'picProof')
  const cv=$('#picEvidence canvas')
  compareColors(pair)
  const w=photo.width*area[2],h=photo.height*area[3]
  cv.width=Math.max(1,Math.round(760*w/Math.max(w,h)))
  cv.height=Math.max(1,Math.round(760*h/Math.max(w,h)))
  paint(cv,photo,area)
 }
 const locations={whole,center:[25,25,50,50],top:[0,0,100,50],bottom:[0,50,100,50]}
 function jumpLabel(){
  if(!photo)return
  const down=one('.picMatches').getBoundingClientRect().top-panel.getBoundingClientRect().top>120
  const b=one('.picJump')
  b.dataset.direction=down?'results':'picture'
  const text=down?'Matches ↓':'Frame ↑'
  if($('span',b).textContent!==text)$('span',b).textContent=text
 }
 panel.addEventListener('scroll',jumpLabel,{passive:true})
 window.addEventListener('resize',jumpLabel)
 document.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-pic],[data-act=findLens]')
  if(!b||!panel.open)return
  const v=b.dataset.value
  if(picking&&b.dataset.pic!=='dropper')sampling(false)
  if(b.dataset.act==='findLens'){
   method=b.dataset.id;pin=null;rankMatches()
  }
  switch(b.dataset.pic){
   case 'choose':filePick.click();break
   case 'clear':open();break
   case 'close':close();break
   case 'example':start(example(v));break
   case 'area':select(locations[v]||study.regions[+v].box);break
   case 'recover':select(priorArea);one('#picFrame').focus({preventScroll:true});break
   case 'jump':
    if(b.dataset.direction==='picture')panel.scrollTop=0
    else one('.picMatches').scrollIntoView({block:'start'})
    jumpLabel()
    break
   case 'dropper':sampling(!picking);break
   case 'pin':pin=pin===v?null:v;rankMatches();break
   case 'unpin':pin=null;rankMatches();one('#picColors button').focus();break
   case 'copy':copy((pin||sample.colors.join(' ')).toUpperCase());break
   case 'reset':scope='all';query='';one('#picQuery').value='';one('#picScope').value=scope;rankMatches();one('#picQuery').focus();break
   case 'proof':inspect(v,b);proof(item(v));break
   case 'return':hide();break
  }
 })
 panel.addEventListener('click',ev=>{
  if(ev.target!==panel)return
  const r=panel.getBoundingClientRect()
  if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)close()
 })
 return {open,invite,inspect,restore,followPage}
})()
