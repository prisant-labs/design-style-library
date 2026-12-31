/* Six original profiles after museum works. Editing is local. A link carries
   only one guide, a finish, physical scale, viewing angle and five offsets. */
const pottery=(()=>{
 const studies=guides.filter(g=>g.vessel)
 const {clamp,glazes,stationNames,shape,framing}=vesselShape
 const ribs=[0,6,8,12,16,24]
 const modes={form:'Form',section:'Section',source:'Compare',scale:'At scale'}
 const profile=key=>studies.find(g=>g.key===key)
 const defaults=g=>({edit:[0,0,0,0,0],height:g.vessel.height,flutes:g.vessel.flutes,glaze:g.vessel.glaze,tilt:11})
 const mm=v=>Number(v.toFixed(1))+' mm'
 const pct=n=>n>0?'+'+n+'%':n+'%'
 let g,s,form,mode,handles=true,undo,drag,pending,changeStart,shelf
 const fits=()=>2*form.max*s.height<=360000
 function shelfImage(){
  if(!shelf)shelf=(async()=>{
   if(!window.FORMA_SHELF)await new Promise((resolve,reject)=>{
    const script=document.createElement('script')
    script.src='assets/shelf.js'
    script.onload=resolve;script.onerror=reject
    document.head.append(script)
   })
   const bg=new Image()
   bg.src=window.FORMA_SHELF
   await bg.decode()
   return bg
  })().catch(error=>{shelf=null;throw error})
  return shelf
 }
 const snapshot=()=>({...s,edit:s.edit.slice()})
 const remember=prior=>{
  if(prior&&JSON.stringify(prior)!==JSON.stringify(s))undo=[...undo.slice(-39),prior]
 }
 const address=(guide=g,design=s)=>'#vessel/'+guide.key+'/'+[design.glaze,design.flutes,design.height,design.tilt].join('.')+'/'+design.edit.join(',')+(mode==='form'?'':'/'+mode)
 function read(path){
  const [,key,settings,offsets,view]=path.split('/')
  g=profile(key)||studies[0]
  s=defaults(g)
  mode='form';drag=null;changeStart=null;undo=[]
  if(!profile(key)||!settings||!offsets)return
  const [glaze,count,height,tilt]=settings.split('.')
  const edit=offsets.split(',').map(Number)
  if(!/^[a-z]+\.\d{1,2}\.\d{2,3}\.\d{1,2}$/.test(settings)||!Object.hasOwn(glazes,glaze)||
     !ribs.includes(+count)||+height<80||+height>320||+tilt>35||
     !/^-?\d{1,2}(,-?\d{1,2}){4}$/.test(offsets)||edit.some(v=>v< -45||v>55))return
  s={edit,height:+height,tilt:+tilt,flutes:+count,glaze}
  if(Object.hasOwn(modes,view))mode=view
 }
 function sectionSVG(frame){
  const {scale,base}=frame
  const side=sign=>form.rings.map(p=>[500+sign*scale*p.r,base-p.y*scale].join(' ')).join('L')
  const line=side(1)+'L'+side(-1).split('L').reverse().join('L')
  const ticks=form.stations.map(y=>{
   const py=base-.99*y*scale
   return '<path d="M65 '+py+'H930" stroke="#615847" stroke-dasharray="6 5"/>'+
    '<text x="36" y="'+(py-12)+'" fill="#514634" font-family="DMMono,monospace" font-size="19">'+mm(2*form.radius(y)*s.height/1000)+'</text>'
  })
  return '<svg viewBox="0 0 1000 800" aria-label="Section through the widest point of a rib" role="img">'+
   '<defs><pattern id="vsHatch" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M-1 1L1 -1M0 10L10 0M9 11L11 9" stroke="#633f2a" stroke-width="2"/></pattern></defs>'+
   '<path fill="#ca8957" d="M'+line+'Z"/><path d="M'+line+'Z" fill="url(#vsHatch)" stroke="#493927" stroke-linejoin="round" stroke-width="2.2"/>'+
   '<path d="M500 26V752" stroke="#866f5a" stroke-width="2" stroke-dasharray="8 6"/>'+ticks.join('')+'</svg>'
 }
 function render(draft=false){
  if(page!=='vessel'||!$('#vsStage'))return
  form=shape(g,s)
  const section=mode==='section',compare=mode==='source',onShelf=mode==='scale'
  const tooWide=onShelf&&!fits()
  const scene=$('#vsScene')
  if(onShelf&&!scene.style.getPropertyValue('--shelf'))shelfImage()
   .then(bg=>scene.style.setProperty('--shelf','url("'+bg.src+'")'))
   .catch(()=>{if(scene.isConnected&&mode==='scale'){mode='form';update();toast('Could not load the shelf.')}})
  const frame=framing(form,section?0:s.tilt,onShelf)
  const {base,scale,up}=frame
  $('#vsStage').dataset.mode=mode
  $('#vsLimit').hidden=!tooWide
  $('#vsStage').classList.toggle('vsOversize',tooWide)
  if(section)$('#vsCut').innerHTML=sectionSVG(frame)
  else if(!tooWide)lightVessel($('#vsCanvas'),form,s,draft,onShelf)
  $('#vsCanvas').setAttribute('aria-label',g.name+' model, '+glazes[s.glaze][0]+', '+s.flutes+' ribs, height '+mm(s.height)+', diameter '+mm(2*form.max*s.height/1000))
  $('#vsDimensions').textContent=mm(s.height)+' high · Ø '+mm(2*form.max*s.height/1000)
  $('#vsGlaze').textContent=glazes[s.glaze][0]
  $('#vsUndo').disabled=!undo.length
  $('#vsDots').checked=handles
  $('#vsDots').disabled=compare||onShelf
  $('#vsTilt').disabled=section||onShelf
  $('#vsTilt').value=section?0:onShelf?10:s.tilt
  $('#vsAngle').textContent=$('#vsTilt').value+'°'
  $('#vsHeight').value=s.height
  $('#vsH').textContent=mm(s.height)
  $('#vsRibs').value=s.flutes
  $('#vsNote').textContent=onShelf?'Change the height beside a 200 mm ruler and 148 mm books.':section?'Hatching shows the wall and base in section.':compare?'Shown at different scales. The model is a new interpretation.':handles?'Drag a dot sideways to change the width.':'Use the width controls to change the outline.'
  $$('.vsHandle').forEach((b,i)=>{
   const y=form.stations[i],diameter=mm(2*form.radius(y)*s.height/1000)
   b.style.left=(500+form.radius(y)*scale)/10+'%'
   b.style.top=(base-.99*y*scale*up)/8+'%'
   b.hidden=!handles||compare||onShelf
   b.setAttribute('aria-valuenow',s.edit[i])
   b.setAttribute('aria-valuetext',diameter)
   b.title=stationNames[i]+' · '+diameter+' · '+pct(s.edit[i])
   const control=$('#vsWidth'+i)
   control.value=s.edit[i];control.setAttribute('aria-valuetext',diameter)
   $('#vsVal'+i).textContent=diameter
  })
  $$('[data-act=vsMode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.id===mode)))
  $$('[data-act=vsColor]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.id===s.glaze)))
  if(!draft&&location.hash!==address())history.replaceState({},'',address())
 }
 function update(draft=false){
  cancelAnimationFrame(pending)
  if(draft)pending=requestAnimationFrame(()=>render(true))
  else render()
 }
 function mark(index){
  $$('[data-station]').forEach(el=>el.classList.toggle('vsActive',el.dataset.station===String(index)))
 }
 function attach(){
  const bench=$('.vs')
  for(const input of $$('input[type=range]',bench)){
   input.addEventListener('input',()=>{
    if(!changeStart)changeStart=snapshot()
    if(input.dataset.field)s[input.dataset.field]=+input.value
    else s.edit[+input.dataset.index]=+input.value
    update(true)
   })
   input.addEventListener('change',()=>{remember(changeStart);changeStart=null;update()})
  }
  $('#vsDots').onchange=event=>{handles=event.target.checked;update()}
  $('#vsRibs').onchange=event=>{const prior=snapshot();s.flutes=+event.target.value;remember(prior);update()}
  for(const el of $$('[data-station]',bench)){
   const enter=()=>mark(el.dataset.station)
   const leave=()=>{if(!drag)mark(-1)}
   el.addEventListener('pointerenter',enter);el.addEventListener('pointerleave',leave)
   el.addEventListener('focusin',enter);el.addEventListener('focusout',leave)
  }
  for(const b of $$('.vsHandle')){
   const i=+b.dataset.station
   b.onpointerdown=ev=>{
    if(ev.button!==0||drag)return
    const frame=framing(form,mode==='section'?0:s.tilt)
    const px=frame.scale*form.base(form.stations[i])*$('#vsScene').clientWidth/1000
    drag={id:ev.pointerId,before:snapshot(),x:ev.clientX,px:Math.max(16,px)}
    b.setPointerCapture(ev.pointerId)
    mark(i)
   }
   b.onpointermove=ev=>{
    if(!drag||drag.id!==ev.pointerId)return
    s.edit[i]=clamp(drag.before.edit[i]+Math.round(100*(ev.clientX-drag.x)/drag.px),-45,55)
    update(true)
   }
   b.onlostpointercapture=ev=>{
    if(!drag||drag.id!==ev.pointerId)return
    remember(drag.before);drag=null;mark(-1);update()
   }
   b.onkeydown=ev=>{
    const d={ArrowDown:-1,ArrowLeft:-1,ArrowUp:1,ArrowRight:1,Home:-100,End:100}[ev.key]
    if(!d||ev.altKey||ev.ctrlKey||ev.metaKey)return
    ev.preventDefault()
    const prior=snapshot()
    s.edit[i]=clamp(s.edit[i]+d*(ev.shiftKey?5:1),-45,55)
    remember(prior);update()
   }
  }
 }
 function desk(){
  const w=item(g.art.work)
  const dot=(name,i)=>'<button type="button" class="vsHandle" role="slider" aria-label="'+name+' width" aria-valuemin="-45" aria-valuemax="55" data-station="'+i+'"></button>'
  const field=(name,i)=>'<label class="vsSlider" data-station="'+i+'">'+name+'<input type="range" min="-45" max="55" data-index="'+i+'" id="vsWidth'+i+'"><output for="vsWidth'+i+'" id="vsVal'+i+'"></output></label>'
  const color=([k,[label,rgb]])=>btn('vsColor','<i style="background-color:rgb('+rgb.join(',')+')"></i>','',k,label)
  const tile=h=>btn('vsPick','<img alt="" src="'+item(h.art.work).image+'"><span>'+h.vessel.label+'</span>','',h.key,h.name,'aria-pressed="'+(h===g)+'"')
  content.innerHTML=`<section class="vs">
   <div class="title">
    <div><h1>Vessel studio</h1><p>Shape a piece of pottery from a museum reference.</p></div>
    <div class="line">
     ${btn('vsLink',icon('copy')+' Copy link','outline')}
     ${btn('vsSave',icon('download')+' Export','black')}
    </div>
   </div>
   <div class="vsDesk">
    <div class="vsLeft">
     <div class="vsModes" role="group" aria-label="View">${html(Object.entries(modes),([k,v])=>btn('vsMode',v,'',k))}
      <label><input id="vsDots" type="checkbox"> Points</label>
     </div>
     <div id="vsStage">
      <div id="vsMuseum"><img src="${w.image}" alt="${e(w.name)}"></div>
      <div id="vsScene">
       <canvas id="vsCanvas" role="img"></canvas><div id="vsCut"></div>${html(stationNames,dot)}
      </div>
      <div id="vsLimit" hidden><p>The shelf fits pieces up to 360 mm wide.</p>${btn('vsFit','Reduce height to fit','black')}</div>
      <div class="vsPlate"><small id="vsDimensions"></small><small>Study ${pad(studies.indexOf(g))} / ${String(studies.length).padStart(2,'0')}</small></div>
     </div>
     <div class="vsBar"><small id="vsNote"></small><div class="line">${btn('vsUndo','Undo','text','','','id="vsUndo"')}${btn('vsReset','Reset','text')}</div></div>
     <div class="vsShelf" role="group" aria-label="Starting forms">${html(studies,tile)}</div>
    </div>
    <div class="vsEdit">
     <div class="vsIntro">
      <div class="between"><h2>${e(g.name)}</h2>${saveButton(g.key)}</div>
      <p>${e(g.vessel.prompt)}</p>
      <div class="line">${btn('detail','Read guide '+icon('arrow'),'text',g.key)}${btn('detail','See object '+icon('out'),'text',w.key)}</div>
     </div>
     <div class="vsColors"><div class="between"><h3>Finish</h3><span id="vsGlaze"></span></div>
      <div role="group" aria-label="Choose a finish">${html(Object.entries(glazes),color)}</div>
     </div>
     <div class="vsWidths">
      <div class="between"><h3>Widths</h3><small>Diameter at each point</small></div>
      ${stationNames.map(field).reverse().join('')}
     </div>
     <div class="vsExtra">
      <label class="vsSlider">Height<input id="vsHeight" data-field="height" type="range" min="80" max="320" step="1"><output id="vsH" for="vsHeight"></output></label>
      <label class="vsSlider">View angle<input id="vsTilt" data-field="tilt" type="range" min="0" max="35"><output id="vsAngle" for="vsTilt"></output></label>
      <label class="between">Vertical ribs<select id="vsRibs">${options(ribs.map(n=>[String(n),n?n+' ribs':'Smooth']),String(s.flutes))}</select></label>
     </div>
     <div class="vsReference"><small>Reference · ${e(w.date)}</small><p>${external(w.url,w.name)}</p><small>Cleveland Museum of Art · CC0<br>${e(w.credit)}</small></div>
    </div>
   </div>
   <p class="vsLegal">Original forms inspired by six photographs. All dimensions and finishes are design choices. Check the form, balance and wall thickness before making a physical piece.</p>
  </section>`
  attach();update()
 }
 function open(path,navigate=false){
  const returning=!!$('.vs')
  hide();cancelAnimationFrame(pending);read(path)
  page='vessel';queue=studies
  if(navigate&&location.hash!==address())history.pushState({},'',address())
  document.body.dataset.view='';document.title=g.name+' · Vessel studio · '+siteName
  header();desk()
  if(returning)$('[data-act=vsPick][aria-pressed=true]').focus({preventScroll:true})
  if(!returning)window.scrollTo(0,0)
 }
 function exportMenu(){
  current=null
  const option=(key,name,description)=>btn('vsDownload','<span><strong>'+name+'</strong><small>'+description+'</small></span>'+icon('download'),'vsExport',key)
  show('Export '+g.name,`<div class="vsFiles">
   ${option('obj','3D model · OBJ','Hollow form with a closed base and rolled rim. Geometry only. Y up, one unit per millimeter.')}
   ${option('svg','Section · SVG','Full scale through two opposite rib crests. Check the 20 mm line at actual print size.')}
   ${option('png','Studio image · PNG','Shaded form on a transparent background with its shadow.')}
   ${fits()?option('shelf','Shelf view · PNG','See the piece next to a 200 mm rule and a stack of books.'):'<p>Reduce the diameter to 360 mm or less to export the shelf view.</p>'}
   <p>These are original concept drawings and models. Check the scale, balance and construction before fabrication.</p>
   <small>Forma contributors · <a href="LICENSE" target="_blank" rel="noopener">MIT license</a> · ${external(item(g.art.work).url,'Museum reference')}</small></div>`)
 }
 async function save(kind){
  const file='design-style-library-'+g.key+(kind==='shelf'?'-shelf.png':'.'+kind)
  if(kind==='svg')download(file,vesselShape.section(form,g),'image/svg+xml')
  else if(kind==='obj')download(file,vesselShape.object(form,g),'text/plain')
  else{
   const preview=document.createElement('canvas')
   lightVessel(preview,form,s,false,kind==='shelf')
   if(kind==='shelf'){
    const ctx=preview.getContext('2d')
    ctx.globalCompositeOperation='destination-over'
    try{ctx.drawImage(await shelfImage(),0,0,preview.width,preview.height)}
    catch{return toast('Could not load the shelf.')}
   }
   preview.toBlob(data=>data?download(file,data,'image/png'):toast('Could not save the image.'),'image/png')
  }
 }
 const actions={
  vsPick:key=>{const next=profile(key);if(g!==next)open(address(next,defaults(next)).slice(1),true)},
  vsFit:()=>{const prior=snapshot();s.height=Math.floor(180000/form.max);remember(prior);update()},
  vsMode:k=>{mode=k;update()},
  vsColor:k=>{const prior=snapshot();s.glaze=k;remember(prior);update()},
  vsUndo:()=>{if(undo.length){s=undo.pop();update()}},
  vsReset:()=>{const prior=snapshot();s=defaults(g);remember(prior);update()},
  vsLink:()=>copy(publicLink(address())),
  vsSave:exportMenu,vsDownload:save
 }
 function museumLink(key){
  const guide=studies.find(h=>h.art.work===key)
  return guide&&page!=='vessel'?route('vessel/'+guide.key,'Shape a vessel from this object '+icon('arrow'),'drawerLink'):''
 }
 return {open,actions,museumLink}
})()
