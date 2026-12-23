/* Each lesson previews locally. Transfer to the working mix is explicit. */
const lessons=(()=>{
 const collection=guides.filter(g=>g.lesson)
 let g,l,state
 function defaults(){
  return {preset:0,amount:l.range[3],point:-1,cell:1,pink:true,blue:true,mono:false,fault:false}
 }
 function control(name,title,attr='',cls=''){
  return '<button data-study="'+name+'" class="'+cls+'" '+attr+'>'+title+'</button>'
 }
 const tabs=(name,choices)=>'<div class="studyTabs">'+html(choices,(v,i)=>control(name,e(v),'data-n="'+i+'" aria-pressed="false"'))+'</div>'
 function toggles(){
  if(g.key==='art-deco')return control('mono','One ink','aria-pressed="false"')
  if(g.key==='riso')return control('pink','First ink','aria-pressed="true"')+control('blue','Second ink','aria-pressed="true"')
  return '<span id="selectedMount"></span>'
 }
 function status(){
  const {preset,amount,mono,pink,blue,cell,fault}=state
  if(g.key==='cabinet'){
   const name=lessonPlates.specimens[cell]
   return lessonPlates.address(cell)+' · '+name+' selected. '+(cell===5?'The slot stays open. ':'')+'Other mounts at '+amount+'%. '+(fault?'Their labels fade with them.':'All six labels remain lit.')
  }
  if(g.key==='riso'){
   if(!pink&&!blue)return 'Bare paper. Turn an ink back on to print.'
   if(!pink)return 'Second ink alone. The waves and lettering hold still while the first plate is hidden.'
   const offset=amount===0?'The first plate is centered.':'First plate shifted '+Math.abs(amount)+(Math.abs(amount)===1?' unit ':' units ')+(amount<0?'left.':'right.')
   return (blue?'Both inks. ':'First ink alone. ')+offset+(fault?' Compare the letter edges.':'')
  }
  return (mono?'One ink. ':l.presets[preset]+' palette. ')+(amount?amount+' step'+(amount===1?'':'s')+' on each side. ':'The roof is flat. ')+(fault?'The title has slipped right.':'The title sits on the centerline.')
 }
 function cabinetAreas(){
  return html(lessonPlates.specimens,(name,i)=>control('cell','','data-n="'+i+'" aria-label="Select '+lessonPlates.address(i)+' · '+name+'" aria-pressed="false" style="left:'+(4.1+(i%3)*31.04)+'%;top:'+(12+Math.floor(i/3)*40)+'%"','mountTarget'))
 }
 function paint(){
  const description=status()
  const {point,cell}=state
  let mark=''
  if(point!==-1){
   let [,x,y]=l.points[point]
   if(g.key==='cabinet'&&point===1){x=19+31*(cell%3);y=29+40*Math.floor(cell/3)}
   if(g.key==='art-deco'&&point===0)y=Math.max(9,(166-state.amount*20)/6.4)
   if(g.key==='riso'&&point===0){x+=state.amount/9.6;y+=state.amount*.42/6.4}
   mark=(g.key==='art-deco'&&point===1?'<span aria-hidden="true" class="lessonAxis"></span>':'')+'<span class="lessonMark" aria-hidden="true" style="left:'+x+'%;top:'+y+'%">'+(point+1)+'</span>'
  }
  $('#plateDrawing').innerHTML=lessonPlates.render(g,state,description)+mark
  $('#plateStatus').textContent=description
  if(g.key==='cabinet')$('#selectedMount').textContent=lessonPlates.address(cell)+' · '+lessonPlates.specimens[cell]+'. Choose a mount in the drawer.'
  $('[data-study=export]').disabled=g.key==='riso'&&!state.pink&&!state.blue
  $('#adjustStudy').disabled=g.key==='riso'&&!state.pink
  $('#studyObservation').textContent=point===-1?g.rule:l.points[point][3]
  $('#studyObservation').classList.toggle('focused',point>=0)
  $('#studyProblem').hidden=!state.fault
  $('#adjustStudy').value=state.amount
  $('#studyAmount').value=state.amount+(g.key==='cabinet'?'%':g.key==='riso'?' u':'')
  for(const b of $$('.lesson [aria-pressed][data-study]')){
   const k=b.dataset.study
   if(k==='apply')continue
   const value=b.hasAttribute('data-n')?state[k]===+b.dataset.n:state[k]
   b.setAttribute('aria-pressed',String(value))
  }
  const fault=$('[data-study=fault]')
  fault.textContent=state.fault?l.repair:l.fault
  fault.disabled=!state.fault&&g.key==='riso'&&(!state.pink||!state.blue)
  if(g.key==='riso')for(const [i,b] of $$('.studyOptions button').entries())b.style.setProperty('--spot',lessonPlates.pairs[state.preset][i])
  if(g.key==='art-deco')$$('[data-study=preset]').forEach(b=>b.disabled=state.mono)
  if(g.key==='riso')inkPress.refresh(state)
  if(g.key==='art-deco')playbill.refresh(state)
 }
 function open(key,navigate=false,edition=null){
  g=item(key)
  l=g.lesson
  state=defaults()
  const desk=key==='art-deco'?playbill:inkPress
  if(edition)Object.assign(state,edition)
  hide()
  const target=edition?'#'+desk.address(edition):'#lesson/'+key
  if(navigate&&location.hash!==target)history.pushState({},'',target)
  page='lesson'
  document.body.dataset.view=''
  document.title=g.name+' · Interactive studies · Forma'
  header()
  const [range,lo,hi,initial]=l.range
  const names=g.key==='riso'?'Ink pair':g.key==='cabinet'?'Lining':'Palette'
  const medium=Object.keys(mediumNames)
  content.innerHTML=`<article class="lesson" data-key="${key}">
   <div class="studyNav"><span>Interactive studies</span><div>${html(collection,s=>'<a href="#lesson/'+s.key+'" '+(s===g?'aria-current="page"':'')+'>'+e(s.name)+'</a>')}</div></div>
   <div class="studyTitle"><div><small>${e(l.kind)}</small><h1>${e(g.name)}</h1></div><div class="line">${btn('detail','Guide details','outline',key)}${saveButton(key)}</div></div>
   <div class="studyMain">
    <div>
     <div id="plate"><div id="plateDrawing"></div>${key==='cabinet'?cabinetAreas():''}</div>
     <div class="studyCaption"><small>${e(l.caption)}</small>${control('export',icon('download')+'Download SVG')}</div>
     <div class="studyPoints">${html(l.points,([text],i)=>control('point','<b>'+(i+1)+'</b>'+e(text),'data-n="'+i+'" aria-pressed="false"'))}</div>
     <p id="studyObservation" aria-live="polite"></p>
    </div>
    <section class="studyDesk">
     <h2>${e(l.title)}</h2><p>${e(l.prompt)}</p>
     <h3>${names}</h3>${tabs('preset',l.presets)}
     <div class="studyOptions">${toggles()}</div>
     <label for="adjustStudy">${e(range)} <output for="adjustStudy" id="studyAmount"></output></label>
     <input id="adjustStudy" type="range" min="${lo}" max="${hi}" value="${initial}">
     <p id="plateStatus" role="status"></p>
     <div class="studyActions">${control('fault',l.fault,'aria-pressed="false"','outline')}${control('reset','Reset','', 'text')}</div>
     <p id="studyProblem" hidden>${e(l.problem)}</p>
     ${key==='art-deco'?'<button class="black inkJump" data-program="jump">Fold your program '+icon('arrow')+'</button>':''}
     ${key==='riso'?'<button class="black inkJump" data-ink="jump">Make your field card '+icon('arrow')+'</button>':''}
    </section>
   </div>
   ${key==='riso'?inkPress.setup(S.medium)+inkPress.practice(l,control):key==='art-deco'?playbill.setup(S.medium,l,control):''}
   <div class="studyFoot">
    <section class="lessonSources"><small>Context &amp; evidence</small><h2>Look at the source</h2><p>${e(l.context)}</p>
     ${html(l.sources,([name,url,note])=>'<div>'+external(url,name)+'<p>'+e(note)+'</p></div>')}
    </section>
    ${key!=='cabinet'?'':`<section><small>In practice</small><h2>Borrow the ${l.role===2?'structure':'material'}</h2><p>${e(l.transfer)}</p>
     <div class="studyMedia">${html(medium,m=>control('apply',mediumNames[m],'data-medium="'+m+'" aria-pressed="'+(S.medium===m)+'"'))}</div>
     <p id="studyUse" aria-live="polite">${e(l.apply[S.medium])}</p>
     <p class="studyReplace">Replace ${e(parts.sourceName(S.mix[l.role],l.role))} in the Mixer’s ${e(parts.label(l.role).toLowerCase())} slot and lock it. Other ingredients stay in place. Download the SVG to keep your exact settings.</p>
     <div class="line">${control('ingredient','Use in Mixer '+icon('arrow'),'','black')}${btn('brief','Get full brief','outline',key)}</div>
    </section>`}
   </div>
   <div class="nextStudy"><h2>Try another study</h2>${html(collection.filter(x=>x!==g),s=>'<a href="#lesson/'+s.key+'"><img src="assets/covers/'+s.key+'.webp" alt=""><div><strong>'+e(s.name)+'</strong><span>'+e(s.lesson.title)+'</span></div>'+icon('arrow')+'</a>')}</div>
  </article>`
  paint()
  content.focus({preventScroll:true})
  window.scrollTo(0,0)
  if(edition)desk.jump()
 }
 document.addEventListener('input',event=>{
  if(page!=='lesson'||!['adjustStudy','inkShift','programSteps'].includes(event.target.id))return
  state.amount=event.target.valueAsNumber
  paint()
 })
 document.addEventListener('click',event=>{
  const program=event.target.closest('[data-program]')
  if(page==='lesson'&&program)return playbill.action(program,paint)
  const ink=event.target.closest('[data-ink]')
  if(page==='lesson'&&ink)return inkPress.action(ink,paint)
  const b=event.target.closest('[data-study]')
  if(!b||page!=='lesson')return
  const key=b.dataset.study
  if(key==='apply'){
   for(const other of $$('.studyMedia button'))other.setAttribute('aria-pressed',String(other===b))
   $('#studyUse').textContent=l.apply[b.dataset.medium]
   if(g.key==='riso')inkPress.apply(b.dataset.medium)
   if(g.key==='art-deco')playbill.apply(b.dataset.medium)
   return
  }
  if(key==='export'){
   download('forma-'+g.key+'-study.svg',lessonPlates.render(g,state,status()),'image/svg+xml')
   return
  }
  if(key==='ingredient'){
   parts.assign(l.role,g.key==='riso'?inkPress.tag(state):g.key==='art-deco'?playbill.tag(state):g.key,true)
   S.medium=$('.studyMedia [aria-pressed=true]').dataset.medium
   persist()
   go('mixer')
   toast(parts.label(l.role)+' locked · '+g.name)
   return
  }
  if(key==='reset')state=defaults()
  else if(key==='point')state.point=state.point===+b.dataset.n?-1:+b.dataset.n
  else if(key==='cell'||key==='preset')state[key]=+b.dataset.n
  else if(['mono','blue','pink','fault'].includes(key)){
   state[key]=!state[key]
   if(key==='pink'||key==='blue')state.fault=false
  }
  paint()
 })
 return {open,redraw:()=>(g.key==='art-deco'?playbill:inkPress).refresh(state,true)}
})()
