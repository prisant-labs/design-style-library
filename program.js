"use strict"
// A four-panel sheet. Only the design settings travel in links and recipes.
const playbill=(()=>{
 const schemes=[
  ['gala','#0c2629','#ffe6aa','#e9ae60','#be6643','Tower'],
  ['seaside','#ffebd2','#113f47','#bd4733','#fc9462','Porthole'],
  ['matinee','#4e1027','#ffeac5','#f3ad76','#e54850','Curtain']
 ]
 const tag=s=>'art-deco~'+schemes[s.preset][0]+'~'+s.amount+'~'+(s.mono?'mono':'color')
 const address=s=>'lesson/'+tag(s).replaceAll('~','/')
 const cache=new Map()
 function structure(key){
  if(typeof key!=='string'||!key.startsWith('art-deco~'))return
  if(cache.has(key))return cache.get(key)
  const [,slug,n,tone]=key.split('~'),preset=schemes.findIndex(row=>row[0]===slug)
  const amount=Number(n),program={preset,amount,mono:tone==='mono'}
  if(preset<0||!Number.isInteger(amount)||amount<0||amount>6||tag(program)!==key)return
  const g=item('art-deco'),finish=program.mono?'one ink':'color'
  const steps=amount===0?'flat top':amount+' step'+(amount===1?'':'s')
  const name=g.name+' · '+g.lesson.presets[preset]+' · '+steps+' · '+finish
  const rule='Center the marquee under a mirrored crown ('+steps+' on each side). Repeat its outline below the subtitle. Keep numbers in a straight column. The folded program uses '+finish+'. In the interface, keep the chosen material and palette.'
  const result={...g,name,program,rule}
  cache.set(key,result)
  return result
 }
 const fromPath=path=>path.startsWith('lesson/art-deco/')&&!path.includes('~')?structure(path.slice(7).replaceAll('/','~'))?.program:null
 const times=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
 const line=(d,c,w=1,fill='none')=>`<path d="${d}" fill="${fill}" stroke="${c}" stroke-width="${w}"/>`
 const dot=(x,y,r,f,c='none',w=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${c}" stroke-width="${w}"/>`
 const box=(x,y,w,h,f)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`
 const mirror=left=>left+'<g transform="translate(452 0) scale(-1 1)">'+left+'</g>'
 const spark=(x,y,s,c)=>`<path transform="translate(${x} ${y}) scale(${s})" fill="${c}" d="M0 -20Q1 -2 14 0Q1 2 0 20Q-1 2 -14 0Q-1 -2 0 -20"/>`
 // One half of the silhouette, shared by the cover, ticket and responsive title.
 const outline=(n,y,x=38,rise=15)=>'M'+x+' '+y+times(n,()=>'h'+(144/n)+'v-'+rise)+'H226'
 function crown(s){
  const c=s.mono?'currentColor':'var(--accent)',n=s.amount
  const h=14+n*5
  const edge=mirror(line(outline(n,h,1,5),'currentColor',2)+line(outline(n,h+5,1,5),c,2))
  const mark=s.preset===1?dot(226,8,5,'none','currentColor',2):s.preset===2?mirror(line('M203 2L219 10V2Z',c,1,c)):spark(226,7,.37,'currentColor')
  return `<svg class="billCrown" data-steps="${n}" viewBox="0 0 452 ${h+7}" aria-hidden="true">${edge+mark}</svg>`
 }
 const meter=document.createElement('canvas').getContext('2d')
 const clean=v=>String(v??'').replace(/[\u0000-\u001f\ufffe\uffff]/g,' ').trim()
 // Fit by measured glyph width. The exported file uses only system type.
 function panel(p,i,s,side){
  const {preset,amount:n,mono}=s
  const [bg,fg,foil,hot]=mono?['#fff','#000','#000','#000']:schemes[preset].slice(1)
  const count=p.records.length,start=Math.floor(i/6)*6,volumes=Math.max(1,Math.ceil(count/6))
  const vol=volumes>1?'VOL. '+pad(start/6)+' / '+volumes:'PROGRAM'
  const record=p.records[i]||['Open invitation',p.subtitle,'']
  let short=false
  function type(value,x,y,size,width,style='book',color=fg,align='middle'){
   const raw=clean(value)
   if(!raw)return ''
   const font=style==='book'?'Georgia,serif':style==='label'?'monospace':'Arial,sans-serif'
   const weight=style==='label'?600:400
   meter.font=weight+' '+size+'px '+font
   const measure=text=>meter.measureText(text).width
   const chars=Array.from(raw.slice(0,460)),cap=width*(size>=40?2.35:1.45)
   let text=chars.join('')
   if(measure(text)>cap||text!==raw){
    let lo=0,hi=chars.length
    while(lo+1<hi){
     const j=(lo+hi)>>1
     if(measure(chars.slice(0,j).join('')+'…')>cap)hi=j
     else lo=j
    }
    text=chars.slice(0,lo).join('').trimEnd()+'…'
    short=true
   }
   const ideal=Math.max(1,measure(text))
   const fitted=Math.min(width,ideal*(style==='label'?1.24:1))
   const fs=Math.round(size*Math.min(1,width*1.14/ideal))
   return `<text x="${x}" y="${y-(size-fs)*.33}" fill="${color}" font-size="${fs}" font-weight="${weight}" text-anchor="${align}" font-family="${font}" textLength="${fitted}" lengthAdjust="spacingAndGlyphs">${e(text)}</text>`
  }
  const label=(v,y)=>type(v,226,y,16,340,'label')
  const arch=(y,h)=>mirror(times(3,j=>line(outline(n,y+j*5,43+j*5,h),foil,j===1?2.6:1)))
  const frame=mirror(line('M226 20H20V620H226M226 27H27V613H226',foil,1.5)+
   line('M27 142V46H46V27H138M27 498V594H46V613H138',foil,3)+spark(49,49,.46,fg)+spark(49,591,.46,fg))
  const wings=mirror(times(3,j=>line('M46 '+(548+j*5)+'h91l14 13h46',foil,j===1?2:1)))
  function cover(){
   const rays=times(39,j=>{
    const r=(j-19)*.076
    return line('M226 258L'+(226+Math.sin(r)*172)+' '+(258-Math.cos(r)*172),foil,j%4===3?3:1)
   })
   const tower=mirror(times(5,j=>{
    const x=145+j*15,y=256-j*8
    return box(x,y,9,63+j*8,foil)+times(4,k=>box(x+3,y+5+k*11,3,6,bg))
   })+line('M64 316V273L130 249V316M64 282L130 258M64 291L130 267M64 300L130 276M64 309L130 285',foil,2))+
    box(221,218,10,101,fg)+spark(226,190,1.13,fg)
   const port=dot(226,254,69,bg,fg,3)+dot(226,254,61,hot)+
    box(60,266,332,53,bg)+times(7,j=>line('M65 '+(271+j*7)+'q10 -6 20 0t20 0'.repeat(8),fg,j%2?1:2.8))+
    line('M226 260V198L181 260ZM235 220L268 260H235Z',mono?bg:fg,1,mono?bg:fg)
   const stage=mirror(times(7,j=>line('M'+(66+j*14)+' 224Q'+(64+j*14)+' 247 72 266L'+(69+j*11)+' 315',foil,j%3?1.4:3))+
    line('M63 224H158Q148 266 72 266Z',foil,1.5,'none')+spark(72,266,.8,fg))
   const motif=preset===1?port:preset===2?stage+spark(226,252,2.1,fg):tower
   const roofHeight=154+n*9
   const roof=mirror(line(outline(n,roofHeight,43,12)+'h1V327H43Z','none',0,bg))
   const base=mirror(line('M44 533H64V471H83V448H102V429H226M50 538H70V477H89V454H108V435H226',foil,2)+
    times(3,j=>line('M'+(43+j*6)+' 221V315M'+(43+j*6)+' 442V521',foil,1.6)))
   return label(vol,68)+rays+roof+arch(roofHeight,12)+motif+
    box(35,319,382,106,bg)+line('M35 319H417M35 425H417',foil,3)+line('M35 326H417M35 418H417',foil)+
    type(p.title,226,393,63,352)+base+type(p.subtitle,226,491,22,256,'sans')+
    wings+spark(226,555,1.17,foil)+label(count?pad(start)+'  –  '+pad(Math.min(count,start+6)-1):'OPEN',599)
  }
  function ticket(){
   const sun=times(36,j=>`<path d="M226 90V${j%3?110:124}" stroke="${foil}" stroke-width="${j%3?1.5:4}" transform="rotate(${j*10} 226 184)"/>`)
   const emblem='<g transform="translate(56.5 20) scale(.75)">'+sun+dot(226,184,50,bg,foil,2)+spark(226,184,1.75,fg)+'</g>'
   const rim=arch(266,6)+mirror(line('M43 277V453H226M48 277V448H226',foil,1.8))
   return type(p.title,226,70,24,320)+emblem+rim+
    label('FEATURE    /    '+(count?pad(i):'—'),311)+type(record[0],226,373,40,316)+
    type(record[1],226,418,18,314,'sans')+times(38,j=>box(39+j*10,481,4,1.5,foil))+
    label('ADMIT   ONE',524)+wings+spark(226,555,1,fg)+label(vol,594)
  }
  function inside(right){
   const from=start+(right?3:0)
   if(from>=count){
    return label('NOTES',72)+times(11,j=>line('M54 '+(124+j*39)+'H398',foil))+
     wings+spark(226,555,.85,fg)+label(right?'II':'I',596)
   }
   function note(value,y){
    const raw=clean(value)
    meter.font='400 17px Arial,sans-serif'
    if(meter.measureText(raw).width<=348)return type(raw,54,y,17,344,'sans',fg,'start')
    let cut=0
    for(const word of raw.split(' ')){
     if(meter.measureText(raw.slice(0,cut)+word).width>344)break
     cut+=word.length+1
    }
    if(!cut)cut=Array.from(raw).slice(0,20).join('').length
    return type(raw.slice(0,cut),54,y,17,344,'sans',fg,'start')+type(raw.slice(cut),54,y+20,17,344,'sans',fg,'start')
   }
   const rule=mirror(line('M45 100H144L156 89H210M45 105H149L161 94H210',foil,1.5))
   const rows=times(3,j=>{
    const index=from+j,y=124+j*144,r=p.records[index]
    if(!r)return spark(226,y+43,.65,foil)+line('M54 '+(y+43)+'h145m54 0h145',foil)
    return type(pad(index),54,y+11,17,41,'label',fg,'start')+line('M106 '+(y+6)+'H398',foil,1.5)+
     type(r[0],54,y+50,33,344,'book',fg,'start')+type(r[1],54,y+77,18,344,'label',fg,'start')+
     note(r[2],y+100)
   })
   return type(p.title,226,71,28,318)+rule+spark(226,92,.65,fg)+rows+wings+spark(226,555,.85,fg)+label(right?'II':'I',596)
  }
  const body=side==='cover'?cover():side==='back'?ticket():inside(side==='right')
  const title=clean(p.title)+' · '+side+' · '+structure(tag(s)).name
  const source='Design Style Library · Original program study. References for the lesson · '+item('art-deco').lesson.sources.map(r=>r[1]).join(' · ')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 452 640" role="img" aria-label="${e(title)}" data-side="${side}" data-short="${short}"><title>${e(title)}</title><desc>${e(source)}</desc>${box(0,0,452,640,bg)+frame+body}</svg>`
 }
 const faces=['cover','inside','back']
 let state,medium,face,last
 const select=()=>project().records[S.selected]?S.selected:0
 function sheet(p,chosen){
  const all=$('#programAll').checked,volumes=Math.ceil(p.records.length/6)
  const sheets=times(all&&volumes?volumes:1,j=>{
   const i=!all||j===Math.floor(chosen/6)?chosen:j*6
   const side=key=>panel(p,i,state,key)
   return '<section>'+side('back')+side('cover')+'</section><section>'+side('left')+side('right')+'</section>'
  })
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
   <title>${e(p.title)} · Folded program</title><style>
   body{background:#eceae6;margin:0;font:16px/1.55 system-ui;color:#25221e}
   header{margin:24px auto;width:min(90%,76ch)}
   section{margin:16px auto;display:flex;position:relative;width:min(94%,980px);background:white;break-after:page}
   svg{display:block;width:50%;height:auto}
   section:before,section:after{content:'';position:absolute;left:50%;height:4mm;border-left:1px solid black;top:-5mm}
   section:after{top:auto;bottom:-5mm}
   @page{size:A4 landscape;margin:0}
   @media print{body{background:white;print-color-adjust:exact}header{display:none}
    section{width:297mm;height:209.5mm;box-sizing:border-box;padding:10mm 14.7mm;margin:0}
    section:before{top:5mm}section:after{bottom:5mm}section:last-child{break-after:auto}}
   </style><header><strong>${e(structure(tag(state)).name)}</strong><br>
   Print on A4 landscape, two-sided, flip on the short edge. Print backgrounds at actual size without headers. The first side pairs the ticket with the cover. Fold between the marks with the ticket behind the cover. Check one sheet before making a run.
   ${sheets.includes('data-short="true"')?'Some lines are shortened. Check the originals before distribution.':''}
   ${S.case==='Museum register'?'Work metadata from Cleveland Museum of Art · CC0.':''}</header>${sheets}</html>`
 }
 const chip=(key,label,cls='')=>'<button data-program="'+key+'" class="'+cls+'">'+label+'</button>'
 function setup(m,l,control){
  medium=m;face='cover';last=''

  const choices=html(schemes,([slug,bg,fg,,hot,motif],j)=>chip(slug,
    `<span style="--stock:${bg};--letter:${fg};--flash:${hot}">${crown({preset:j,amount:3})}</span>${l.presets[j]}<em>${motif}</em>`))
  return `<section class="programDesk inkEdition">
   <div class="inkHead"><div><small>Art Deco · Folded program</small><h2 id="programTitle" tabindex="-1">Put your name on the marquee</h2></div>
    <div class="line">${btn('edit',icon('edit')+' Edit content','outline')}${chip('link',icon('copy')+' Copy design link','outline')}</div></div>
   <div class="inkBoard">
    <div>
     <div id="foldStage" data-face="cover" tabindex="0" role="group" aria-label="Folded program. Left and right arrows turn the sheet." aria-describedby="billNote">
      <div class="billBook">
       <div id="billRight" class="billFace"></div>
       <div id="billBack" class="billFace"></div>
       <div class="billLeaf"><div id="billFront" class="billFace"></div><div id="billLeft" class="billFace"></div></div>
      </div>
     </div>
     <div class="billViews inkLayers" role="group" aria-label="Program view">
      ${chip('cover','Cover')}${chip('inside','Open spread')}${chip('back','Ticket')}
     </div>
     <div class="billZoom" role="group" aria-label="Inspect one panel" hidden>${chip('left','Read left','outline')}${chip('right','Read right','outline')}</div>
     <p id="billNote" role="status"></p>
    </div>
    <div class="inkConsole">
     <h3>Cover design</h3><div class="billChoices" role="group" aria-label="Cover design">${choices}</div>
     <label for="programSteps">Steps on each side <output id="billAmount" for="programSteps"></output></label>
     <input type="range" id="programSteps" min="0" max="6">
     <div class="inkLayers" role="group" aria-label="Printing inks">${chip('color','Full color')}${chip('mono','One ink')}</div>
     <label for="programEntry">Featured on the ticket</label><select id="programEntry"></select>
     <p id="billRange"></p>
     <label class="inkRun" hidden><input type="checkbox" id="programAll"><span></span></label>
     <div class="line">${chip('svg',icon('download')+' Cover SVG','outline')}${chip('sheet','Get print sheets','black')}</div>
     <p>Print the HTML on both sides of A4 landscape. Flip on the short edge and fold down the middle. The link shares the design alone. Downloads include your text.</p>
    </div>
   </div>
  </section>
  <section class="inkPractice"><div class="inkHead"><div><small>Art Deco · Structure</small><h2>Borrow the silhouette</h2></div>
   <div class="studyMedia">${html(Object.keys(mediumNames),m=>control('apply',mediumNames[m],'data-medium="'+m+'" aria-pressed="'+(medium===m)+'"'))}</div></div>
   <div class="inkBoard"><div class="stage" id="programProject"></div>
    <div class="inkConsole"><h3 id="programName"></h3><p id="studyUse">${e(l.apply[medium])}</p>
    <p>Fold the steps around the title. One ink draws both outlines in the text color. Full color brings back the accent. Your material and palette keep their own colors.</p>
    <p class="studyReplace" id="programReplace"></p>
    <div class="line">${control('ingredient','Use in Mixer '+icon('arrow'),'','black')}${btn('brief','Get brief','outline','program')}</div>
   </div></div></section>`
 }
 function mix(){
  const result=S.mix.slice()
  result[2]=tag(state)
  return result
 }
 function renderProject(){
  const stage=$('#programProject'),recipe=mix(),bad=parts.missing(recipe)
  stage.innerHTML=bad?route('mixer','Repair missing parts in Mixer','outline'):proof(recipe,medium)
  if(!bad)revealRecord(stage)
  $('#programName').textContent=structure(tag(state)).name
  $('#programReplace').textContent=bad?'Repair your mix first.':'Replace '+parts.sourceName(S.mix[2],2)+' and lock the structure. Keep the other ingredients and their locks.'
  $('[data-study=ingredient]').disabled=bad
  $('[data-act=brief][data-id=program]').disabled=bad
 }
 function turn(next){
  face=next
  const spread=['inside','left','right'].includes(next)
  $('#foldStage').dataset.face=face
  $('.billZoom').hidden=!spread
  for(const b of $$('.billViews button,.billZoom button'))b.setAttribute('aria-pressed',String(b.dataset.program===next))
  for(const el of $$('.billFace')){
   const side=el.firstElementChild.dataset.side
   el.setAttribute('aria-hidden',String(side!==face&&!(face==='inside'&&['left','right'].includes(side))))
  }
  $('#billNote').textContent=({cover:'Drag the cover to the left or tap it to open the program.',inside:'Fold in the middle. Choose a side to read it at full size.',left:'Inside · left panel',right:'Inside · right panel',back:'The back doubles as an admission ticket. Change the feature to print a different name.'})[face]
 }
 function renderPaper(reload){
  const p=project(),i=select(),count=p.records.length,from=i-i%6
  for(const [id,side] of [['Front','cover'],['Back','back'],['Left','left'],['Right','right']]){
   $('#bill'+id).innerHTML=panel(p,i,state,side)
  }
  const entry=$('#programEntry')
  if(reload){
   entry.innerHTML=count?options(p.records.map(([name],j)=>[j,pad(j)+' · '+name]),i):'<option>No entries</option>'
   entry.disabled=!count
   $('#programAll').checked=false
  }
  if(count)entry.value=i
  const all=$('#programAll')
  all.parentElement.hidden=count<=6
  all.nextElementSibling.textContent='Print all '+Math.ceil(count/6)+' sheets · feature the first entry on each remaining ticket'
  const notice=count?'Showing '+(from+1)+'–'+Math.min(from+6,count)+' of '+count+'. ':'Edit content to add entries. '
  $('#billRange').textContent=notice+($('#foldStage [data-short=true]')?'Long lines are shortened on paper. Your project keeps the full text.':'')
  turn(face)
 }
 function refresh(next,force=false){
  state=next
  const signature=tag(next)
  if(!force&&last===signature)return
  if(last&&last!==signature){
   history.replaceState({},'',signature==='art-deco~gala~4~color'?'#lesson/art-deco':'#'+address(next))
  }
  $('#programSteps').value=next.amount
  $('#billAmount').textContent=next.amount
  const active=[schemes[next.preset][0],next.mono?'mono':'color']
  for(const b of $$('.billChoices button,.programDesk .inkConsole .inkLayers button'))b.setAttribute('aria-pressed',String(active.includes(b.dataset.program)))
  if(!last)bindFold($('#foldStage'))
  renderPaper(force||!last)
  last=signature
  renderProject()
 }
 function choose(i,focus){
  S.selected=i;persist()
  renderPaper(false);renderProject()
  if(focus)$(focus,$('#programProject'))?.focus({preventScroll:true})
 }
 function edit(form){
  show('Edit program',form+'<aside><div id="programDraft"></div><p id="draftNotice"></p></aside>','wide billEditing')
  const editor=$('#edit'),list=editor.elements.list
  function drawDraft(){
   const draft=customProject(Object.fromEntries(new FormData(editor)))
   const end=list.value.indexOf('\n',list.selectionStart)
   const cursor=list.value.slice(0,end===-1?list.value.length:end)
   const row=Math.max(0,cursor.split('\n').filter(t=>t.trim()).length-1)
   const active=document.activeElement===list&&draft.records[row]
   const side=active?(row%6<3?'left':'right'):'cover'
   const display=$('#programDraft')
   display.innerHTML=panel(draft,active?row:0,state,side)
   $('#draftNotice').textContent=(active?'Inside · '+(side==='left'?'left':'right')+' panel':'Cover · select a record to proof its page')+($('svg',display).dataset.short==='true'?' · shortened to fit':'')
  }
  for(const key of ['input','focusin','click','keyup'])editor.addEventListener(key,drawDraft)
  editor.elements.title.focus({preventScroll:true})
 }
 function bindFold(stage){
  // Pointer gestures supplement the visible buttons and keyboard controls.
  let drag
  const turnPage=step=>{
   const index=faces.includes(face)?faces.indexOf(face):1
   turn(faces[(index+step+faces.length)%faces.length])
  }
  stage.addEventListener('keydown',event=>{
   const key=event.key
   if(!['ArrowLeft','ArrowRight',' ','Enter','Home','End'].includes(key))return
   event.preventDefault()
   if(key==='Home'||key==='End')return turn(key==='Home'?'cover':'back')
   turnPage(key==='ArrowLeft'?-1:1)
  })
  stage.addEventListener('pointerdown',event=>{
   if(!event.isPrimary||event.button!==0)return
   stage.setPointerCapture(event.pointerId)
   drag={start:event.clientX,id:event.pointerId,face}
  })
  stage.addEventListener('pointermove',event=>{
   if(!drag||drag.id!==event.pointerId||!['cover','inside'].includes(face))return
   if(matchMedia('(prefers-reduced-motion:reduce)').matches)return
   const d=(drag.start-event.clientX)/stage.offsetWidth
   if(Math.abs(d)<.01&&!stage.classList.contains('turning'))return
   const amount=Math.max(0,Math.min(1,(face==='inside'?1:0)+d*1.8))
   stage.style.setProperty('--swing',amount)
   stage.classList.add('turning')
  })
  function finish(event){
   if(!drag||drag.id!==event.pointerId)return
   const dx=drag.start-event.clientX,original=drag.face
   drag=null
   stage.classList.remove('turning')
   if(event.type!=='pointerup'||face!==original)return
   if(Math.abs(dx)>26)return turnPage(dx>0?1:-1)
   if(Math.abs(dx)>8)return
   if(face==='inside')return turn(event.clientX<stage.getBoundingClientRect().left+stage.offsetWidth/2?'left':'right')
   turn(face==='cover'||face==='left'||face==='right'?'inside':'cover')
  }
  for(const key of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(key,finish)
 }
 function jump(){
  $('#programTitle').focus({preventScroll:true})
  $('.programDesk').scrollIntoView({block:'start'})
 }
 function action(button,paint){
  const key=button.dataset.program,preset=schemes.findIndex(row=>row[0]===key)
  if(preset>=0){state.preset=preset;turn('cover');paint()}
  if(key==='mono'||key==='color'){state.mono=key==='mono';paint()}
  if([...faces,'left','right'].includes(key))turn(key)
  if(key==='jump')jump()
  if(key==='link')copy(publicLink('#'+address(state)))
  if(key==='svg')download('design-style-library-program-cover.svg',panel(project(),select(),state,'cover'),'image/svg+xml')
  if(key==='sheet')download('design-style-library-program.html',sheet(project(),select()),'text/html')
 }
 document.addEventListener('change',event=>{
  if(event.target.id==='programEntry'){face='back';choose(+event.target.value)}
 })
 function apply(m){medium=m;renderProject();$('#programProject').scrollTop=0}
 return {setup,refresh,apply,action,jump,choose,edit,medium:()=>medium,mix,tag,structure,address,fromPath,crown}
})()
