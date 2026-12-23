/* Style profiles. The gallery and project previews never change the current mix. */
const profiles=(()=>{
 let key,format,scene,reference,embedded='',wide=false,parent,source,focusCard
 const previous=[]
 const canDock=()=>!$('#pictureSearch[open]')&&(page==='explore'||page==='library'&&!$('#clues'))
 const screen=matchMedia('(min-width:1120px)')
 const showing=()=>modal.open&&modal.classList.contains('pfPage')
 const split=()=>showing()&&modal.classList.contains('pfDock')
 const hosted=()=>canDock()&&screen.matches
 const selected=on=>'aria-pressed="'+!!on+'"'
 const control=(action,text,value='',cls='',extra='')=>btn('pf'+action,text,cls,value,'',extra)
 const studioTitles={lesson:'Interactive lesson',vessel:'Shape a 3D vessel',bindery:'Wrap a notebook',values:'Paint a three-tone study',poster:'Design a poster',printRoom:'Set your own words',layers:'Take the artwork apart',recipeStudy:'Study the ingredients'}
 function spotlight(g){
  const entry=Object.keys(studioTitles).find(k=>g[k])
  if(!entry)return ''
  const label=studioTitles[entry]
  return control('Jump',label+' '+icon('down'),'play','pfSpecial')
 }
 const sampleNames={y2k:'Orbit',natural:'Field notes',riso:'Overprint','art-deco':'Matinée','swiss-style':'Raster',concrete:'Mass',cabinet:'After hours',map:'Interchange',synth:'Voltage'}
 const startCase=()=>key==='cabinet'&&S.case!=='Your content'?'Museum register':S.case
 const series=()=>startCase()==='Your content'?project():cases[startCase()]
 function sceneTitle(g){
  const lead=sampleNames[g.key]||g.name
  const alt=lead.length>29?lead.split(' ').slice(0,3).join(' '):lead
  return e(alt)
 }
 // Use a second illustration for the cover when the archive has a separate
 // diagram, plate or three-value drawing. Never pass these off as artifacts.
 function coverPlate(g){
  if(g.key==='natural')return specimenArt(1,getMix(g.key),null,'','Painted fern','Field guide')
  if(g.key==='y2k')return orbit()
  if(g.values){
   const {size,colors,layers,ground}=g.values
   const body=html(layers,s=>html(s.paths,([i,d])=>path(d,colors[i])))
   return '<span class="art" style="background:'+colors[ground]+'"><svg viewBox="0 0 '+size.join(' ')+'" fill-rule="evenodd">'+body+'</svg></span>'
  }
  if(g.art.sheet){
   const plate=artView({...g,art:{}})
   if(!plate.includes('>Aa</text>'))return plate
  }
  return artView(g)
 }
 function orbit(){
  const id='orbit'+ ++serial
  const metal='url(#'+id+')',shine='url(#'+id+'s)'
  const stops=['#ffffff','#465d93','#bacfe9','#ffffff','#192554','#4765a4','#edfdff','#728eab','#e5e9ff']
  const gradient='<linearGradient id="'+id+'" x2="18%" y2="100%">'+html(stops,(c,i)=>'<stop offset="'+[0,.16,.31,.465,.48,.56,.77,.93,1][i]+'" stop-color="'+c+'"/>')+'</linearGradient>'
  const gloss='<radialGradient id="'+id+'s" cx="33%" cy="21%" r="74%"><stop stop-color="white"/><stop offset=".12" stop-color="#fff" stop-opacity=".2"/><stop offset=".64" stop-color="#18255a" stop-opacity="0"/><stop offset=".96" stop-color="#0f193c" stop-opacity=".6"/><stop offset="1" stop-color="white"/></radialGradient>'
  const ball=(x,y,r)=>circ(x,y,r,metal)+circ(x,y,r,shine)
  const rings=times(3,i=>spin('<ellipse cx="180" cy="120" rx="'+(150-i*12)+'" ry="'+(37+i*6)+'" stroke="'+metal+'" stroke-width="'+(i===0?8:3)+'" fill="none"/>',-24+i*9,180,120))
  const light=(x,y)=>group(path(poly(0,0,18,4,.15),'#fff'),'translate('+x+' '+y+')')
  return '<span class="art" style="background:#c4dafe"><svg role="img" aria-label="A silver planet in three orbital rings" viewBox="0 0 360 240"><defs>'+gradient+gloss+'</defs>'+
   times(32,i=>line(0,8*i,360,8*i,'white',.8,.38))+ball(180,120,87)+rings+ball(180,101,53)+ball(278,52,22)+ball(63,165,14)+light(164,68)+light(268,40)+light(73,176)+'</svg></span>'
 }
 function printScene(g,kind){
  const t=tokens(getMix(g.key)),title=sceneTitle(g)
  const label=kind==='book'?'Clothbound book':'Record sleeve'
  const style='--pp:'+t.paper+';--pf:'+t.ink+';--pa:'+t.accent+';--ps:'+t.secondary+';--pt:'+t.display+';--title:'+Math.min(12,95/title.length)+'cqi'
  const spine='<i class="pfSpine"></i>',labelText='<span class="pfImprint">F &nbsp; / &nbsp; '+pad(guides.indexOf(g))+'</span>'
  const art=artView(g)
  const artTitle='<b>'+title+'</b>'
  const record='<div class="pfDisc"><i></i></div><div class="pfJacket">'+art+artTitle+labelText+'<span class="pfSide">Stereo &nbsp; ◉ &nbsp; 33⅓</span></div>'
  const plate=kind==='book'?coverPlate(g):''
  const book='<div class="pfLeaves"></div><div class="pfCover">'+spine+labelText+artTitle+plate+'<span class="pfEdition">Selected studies &nbsp; · &nbsp; Vol. 1</span></div>'
  return '<div role="img" aria-label="'+label+' concept in '+e(g.name)+'" class="pfScene pf-'+kind+' pf-'+g.layout+' pfKey-'+g.key+'" style="'+style+'">'+
   '<div class="pfSet">'+(kind==='book'?book:record)+'</div></div>'
 }
 function pictures(g){
  return [['original',g.look?'Source':'Artwork',artView(g)],['book','Book',printScene(g,'book')],['sleeve','Sleeve',printScene(g,'sleeve')]]
 }
 function artPanel(g){
  const source=g.look?'Cleveland Museum of Art · CC0':g.art.kind+' · original interpretation'
  const shot=reference.find(a=>a[0]===scene)
  const caption=scene==='original'?source:shot?(scene==='book'?'Book cover':'Record sleeve')+' · Forma concept':mediumNames[format]+' preview · '+e(startCase())
  const zoom=scene==='original'?'inspect':'pfZoom'
  const frame=shot?(scene==='original'?artView(g):printScene(g,scene)):device(g)
  const options=html(reference,([id,label,thumb])=>control('View','<span aria-hidden="true">'+thumb+'</span>'+label,id,'pfThumb',selected(id===scene)))
  return '<div class="pfShowcase">'+btn(zoom,frame+'<span class="pfZoom">'+icon('expand')+' '+(scene==='original'?'Inspect':'Enlarge')+'</span>','pfImage',g.key,(scene==='original'?'Inspect ':'Enlarge ')+g.name+' · '+(shot?shot[1]:mediumNames[format]))+
   '<div class="pfStrip" role="group" aria-label="Examples">'+options+'</div></div>'+
   '<small class="pfCaption" aria-live="polite">'+caption+'</small>'
 }
 function preview(g){
  const template=document.createElement('template')
  template.innerHTML=proof(getMix(g.key),format,S.selected,series(),startCase())
  // A still example must never activate a project control, even with a keyboard.
  for(const b of $$('button',template.content)){
   const span=document.createElement('span')
   span.className=b.className
   span.append(...b.childNodes)
   b.replaceWith(span)
  }
  return template.innerHTML
 }
 function device(g){
  return '<span class="pfDemo" data-format="'+format+'"><span class="pfScreen" aria-hidden="true">'+preview(g)+'</span></span>'
 }
 function links(g){
  const k=g.key
  return ` ${g.recipeStudy?cutaway.invite(g):''}
 ${g.art.work?pictureFinder.invite(item(g.art.work)):''}
 ${g.values&&page!=='values'?route('values/'+k,'<span><small>Value studio</small>Paint this in three tones</span>'+icon('arrow'),'studyInvite'):''}
 ${g.vessel&&page!=='vessel'?route('vessel/'+k,'<span><small>Vessel studio</small>Shape the profile in 3D</span>'+icon('arrow'),'studyInvite'):''}
 ${g.bindery&&page!=='bindery'?route('bindery/'+k,'<span><small>Bindery</small>Wrap a notebook in this paper</span>'+icon('arrow'),'studyInvite'):''}
 ${page!=='pair'?signals.invite(k):''}
 ${g.poster&&page!=='compose'?route('compose/'+k,'<span><small>Poster Bench</small>'+e(g.poster.title)+' with your own words</span>'+icon('arrow'),'studyInvite'):''}
 ${g.printRoom&&page!=='print-room'?route('print-room/'+k,'<span><small>Print Room</small>Set your own words in six illustrations</span>'+icon('arrow'),'studyInvite'):''}
 ${g.layers&&page!=='layers'?route('layers/'+k,'<span><small>Open layers</small>Take the illustration apart</span>'+icon('arrow'),'studyInvite'):''}
 ${page!=='pair'?pairs.invite(k):''}
 ${g.lesson&&page!=='lesson'?'<a class="studyInvite" href="#lesson/'+g.key+'"><span><small>Interactive study</small>'+e(g.lesson.title)+'</span>'+icon('arrow')+'</a>':''}`.trim()
 }
 function assets(g){
  const k=g.key
  return ` ${diagrams.notes[k]?'<div class="guideBand"><div style="background:'+g.palette[0]+'">'+diagrams.band(getMix(k))+'</div><div class="line">'+btn('saveDiagram',icon('download')+'Diagram SVG','text',k)+btn('saveBand',icon('download')+'Border SVG','text',k)+'<small>Forma · MIT</small></div></div>':''}
 ${g.art.vector?'<a class="vectorDownload" data-vector="'+g.key+'" href="'+g.art.vector+'" download="forma-'+g.key+'.svg">'+icon('download')+' Download editable SVG <small>Forma · MIT</small></a>':''}`
 }
 function sources(g){
  return `${html(g.refs,r=>'<div class="reference">'+external(r.url,r.name)+(g.art.vector||g.recipeStudy&&r===g.refs[0]||g.poster?.sources.some(s=>s[1]===r.url)||g.lesson?.sources.some(s=>s[1]===r.url)?'<small class="sourceLook">'+e(r.note)+'</small>':'')+'</div>')}`
 }
 function relatives(g){
  const ranked=guides.filter(x=>x!==g).sort((a,b)=>distance(g,a)-distance(g,b))
  const close=item(g.turn||({cabinet:'natural',natural:'field',synth:'tape',map:'topo',news:'ency',y2k:'aero'})[g.key])
  const pair=pairs.find(g.key)
  const visual=pair?item(g.key===pair.key?pair.other:pair.key):null
  const near=visual||close||ranked[0]
  const material=ranked.find(x=>x!==near&&x.layout!==g.layout&&x.materials.some(v=>g.materials.includes(v)))
  const palette=nearestColors(g.palette,ranked).find(x=>x!==near&&x!==material)
  const other=material||ranked.find(x=>x!==near&&x!==palette)
  const different=ranked.slice().reverse().find(x=>![near,other,palette].includes(x))
  const common=(x,values)=>values.find(v=>x.includes(v))
  const reason=visual?pair.question:common(g.moods,near.moods)?'Both feel '+common(g.moods,near.moods)+'.':near.family===g.family?g.family:near.rule
  return html([[near,'Close relative',reason],[other,material?'Same material':'Another approach',material?'Keep '+common(g.materials,other.materials)+'. Try '+layoutNames[other.layout].toLowerCase()+'.':other.rule],
   [palette,'Similar palette','Compare the proportions of color.'],[different,'A contrast',different.rule]],([g,title,why])=>
    control('Related',thumb(g)+'<small>'+e(title)+'</small><strong>'+e(g.name)+'</strong><span>'+e(why)+'</span>',g.key,'pfRelative'))
 }
 const introduction=g=>g.look||g.description
 function starts(g){
  const formats=html(Object.keys(mediumNames),id=>control('Format',icon(mediumIcons[id])+mediumNames[id]+
   (g.best.includes(id)?'<span class="pfFit" aria-label="Recommended">★</span>':''),id,'',selected(format===id&&scene==='preview')))
  return '<div class="pfStart"><div class="between"><h2>Start with</h2><small>Preview here &nbsp; ★ Best fit</small></div>'+
   '<div class="pfFormats" role="group" aria-label="Preview a format here">'+formats+'</div>'+
   '<div class="pfLaunch">'+btn('remix',icon('mix')+' Open '+(format==='p'?'PDF':mediumNames[format].toLowerCase())+' in Mixer '+icon('arrow'),'black',g.key)+
   btn('brief','View design brief','outline',g.key)+'</div>'+
   '<small>Replaces type, surface, colors and layout. Undo in Mixer.</small></div>'
 }
 function headline(g){
  return '<div class="pfIntro"><small>'+e(g.family)+' &nbsp; / &nbsp; '+e(g.era)+'</small><h1>'+e(g.name)+'</h1>'+
   '<p>'+e(introduction(g))+'</p><div class="pfTags">'+html(uniq(tags(g)).filter(v=>v!==g.era),t=>'<span>'+e(t)+'</span>')+'</div></div>'
 }
 function compareLabel(g){
  return icon('compare')+(S.compare.includes(g.key)?'Remove from comparison':'Add to comparison')
 }
 function specimen(g){
  const k=g.key,by=fontName(g),side=links(g)
  const materials=g.materials.join(' · ')
  const guide=g.rule
  const ancestor=previous.at(-1)
  const caution='<p class="pfCaution"><strong>Watch for</strong> '+e(g.caution)+'</p>'
  const line=(title,text)=>'<div class="pfLine"><h3>'+title+'</h3><p>'+e(text)+'</p></div>'
  const paths=[
   ['drift','Explore visual matches','Drift','Find pictures with similar colors, light or edges.'],
   ['branch','Build a five-style trail','Trails','Start here and visit four other directions.'],
   ['atlas','See the color map','Atlas','Find this style among all the guides.']
  ]
  const explore=html(paths.filter(([act])=>act!=='atlas'||page!=='atlas'),([act,title,where,note])=>{
   const label='<span><small>'+where+'</small><strong>'+title+'</strong>'+note+'</span>'+icon('arrow')
   return act==='atlas'?route('atlas/color/'+k,label,'pfPath'):btn(act,label,'pfPath',k)
  })
  return `<div class="pfBody guide">
   ${ancestor?control('Previous',icon('back')+' Back to '+e(item(ancestor.key).name),'','pfAncestor text'):''}
   <div class="pfHero">
    ${headline(g)}
    <div class="pfMedia">${artPanel(g)}</div>
    <div class="pfDo">${starts(g)}${side?spotlight(g):''}${parts.tray(g)}
     <div class="pfCompare">${btn('compare',compareLabel(g),'text',k)}${'<a href="#compare" class="text pfCompareLink" '+(S.compare.length?'':'hidden')+'>Open Compare '+icon('arrow')+'</a>'}</div>
    </div>
   </div>
   <section class="pfMake" data-section="make">
    <div class="pfHeading"><h2>Recreate the look</h2><small>01 / 03</small></div>
    <div class="pfColumns">
     <div>
      <p class="pfRule">${e(guide)}</p>
      ${g.art.work?btn('detail','View the museum record','text pfObject',g.art.work):''}
      <div class="pfPalette"><div class="between"><h3>Palette</h3><small>Click a color to copy</small></div>${palette(g.palette)}</div>
      ${line('Materials · '+e(materials),materialNote(g))}
      ${assets(g)}
     </div>
     <div>
      <div class="pfType"><span style="font-family:${by};background:${g.palette[0]};color:${safeInk(g.palette[0],g.palette[1])}">Aa</span>${line('Type · '+e(({Space:'Space Grotesk',DM:'DM Sans',DMMono:'DM Mono',Bodoni:'Bodoni Moda',Barlow:'Barlow Condensed',Grenze:'Grenze Gotisch'})[by]||by),g.type)}</div>
      ${line('Composition · '+e(layoutNames[g.layout]),arrangements[g.layout][0])}
      ${line('Variations',g.variants)}
      ${caution}
     </div>
    </div>
   </section>
   <section data-section="related">
    <div class="pfHeading"><h2>Related styles</h2><small>02 / 03</small></div>
    <div class="pfRelated">${relatives(g)}</div>
    <div class="pfFurther">${btn('affinity',icon('search')+' Preview nine museum palettes','outline',k)}<small>Matched by color, without implying a historical connection.</small></div>
   </section>
   <section data-section="play">
    <div class="pfHeading"><h2>Play with ${e(g.name)}</h2><small>03 / 03</small></div>
    <div class="pfExercise"><h3>Try this</h3><p>${e(g.exercise)}</p></div>
    ${side?'<div class="pfStudios">'+side+'</div>':''}
    <div class="pfPaths">${explore}</div>
    <h3>Explore by attribute</h3><div class="line">${html(uniq(tags(g)),t=>btn('tag',e(t)+' '+icon('arrow'),'tag',t,'Search Explore for '+t))}</div>
   </section>
   <section class="pfRefs"><div class="between"><h2>References</h2><small>Open in a new tab ${icon('out')}</small></div>
    ${sources(g)}<small>Era and attributes describe this interpretation. Book and sleeve designs are original Forma examples.</small>
   </section>
  </div>`
 }
 function top(g,extra){
  const options=hosted()?control('Size',wide?icon('compare')+' Side by side':icon('expand')+' Full page','','pfSize'):''
  const sections=[['top','Overview'],['make','Recreate'],['related','Related'],['play','Play']]
  const jumps=html(sections,([name,label])=>control('Jump',label,name))
  return '<div class="pfBar"><div class="pfBarInner"><div class="pfLeft">'+options+'<div class="pfJumps">'+jumps+'</div></div>'+
   '<div class="pfUtils">'+extra+ib('close','close','Close profile')+'</div></div></div>'
 }
 function mark(){
  for(const c of $$('.pfCurrent',content))c.classList.remove('pfCurrent')
  const card=content.querySelector('.cover[data-id="'+key+'"],.lOpen[data-id="'+key+'"],.rowName[data-value="'+key+'"]')
  if(card&&split())card.classList.add('pfCurrent')
  return card
 }
 function layOut(g,extra,focus=false){
  const dock=hosted()&&!wide
  const card=focusCard?.isConnected?focusCard:null
  const before=card?.getBoundingClientRect().top
  const flip=modal.open&&dock===modal.matches(':modal')
  if(flip){paging.beforeClose();modal.close()}
  if($('#status',modal))document.body.append($('#status'))
  modal.className='pfPage'+(dock?' pfDock':'')
  modal.setAttribute('aria-label',g.name+' · Style profile')
  modal.innerHTML=top(g,extra)+specimen(g)
  if(!modal.open){
   if(dock)modal.show()
   else modal.showModal()
  }
  const chosen=mark()
  if(dock&&card&&before>=0&&before<innerHeight&&scrollY>10){
   window.scrollBy(0,card.getBoundingClientRect().top-before)
  }else if(dock&&chosen&&scrollY>0){
   const r=chosen.getBoundingClientRect()
   if(r.bottom<0||r.top>innerHeight)chosen.scrollIntoView({block:'center'})
  }
  modal.scrollTop=0
  scalePreview()
  const first=focus?$('.pfSize',modal):$('[data-act=close]',modal)
  first?.focus({preventScroll:true})
  remember()
 }
 function remember(){
  if(!source||source.id!==history.state?.flowDetail||!showing())return
  Object.assign(source,{key,wide,scene,format,top:scrollY,y:modal.scrollTop})
 }
 function open(g,extra,direct=false){
  const same=showing()||!!parent
  if(!same||document.activeElement?.closest('#content [data-act=detail]'))previous.length=0
  if(!same)wide=direct||!hosted()
  if(!modal.open)restoring=document.activeElement
  if(document.activeElement?.closest('#content [data-act=detail]')){
   focusCard=document.activeElement
   restoring=focusCard
  }else focusCard=null
  if(!same||key!==g.key){
   format=g.key==='cabinet'&&S.case!=='Your content'?'d':parse(q).med[0]||g.best[0]||'w'
   scene='original'
  }
  parent=null
  key=g.key
  reference=pictures(g)
  embedded=extra
  if(history.state?.flowDetail&&source?.id!==history.state.flowDetail){
   source={id:history.state.flowDetail,root:page}
  }
  layOut(g,extra)
  if(location.hash.startsWith('#style/')&&!$('#pictureSearch[open]'))history.replaceState(history.state,'','#style/'+g.key)
 }
 function direct(id){
  hide()
  page='explore';q='';filters={};section='guides';shuffled=null;limit=32
  draw()
  window.scrollTo(0,0)
  showDetail(id,true)
 }
 function leave(){
  if(!showing())return
  remember()
  if(source&&source.id===history.state?.flowDetail){
   Object.assign(source,{q,filters,limit,filterOpen,section,shuffled})
  }
 }
 function closed(){
  if(modal.open)return
  for(const c of $$('.pfCurrent',content))c.classList.remove('pfCurrent')
  if(modal.classList.contains('pfPage'))modal.replaceChildren()
  modal.removeAttribute('aria-label')
  if(location.hash.startsWith('#style/')&&item(location.hash.slice(7))?.art&&page==='explore'){
   history.replaceState({},'','#explore')
  }
  parent=null;key=null;focusCard=null;reference=null;previous.length=0
 }
 // The browser entry contains only an opaque visit number. Keep the source
 // list and its filters in memory for a return from Mixer or a discovery tool.
 function restore(){
  if(!source||source.id!==history.state?.flowDetail||source.limit===undefined||!source.key)return false
  const saved={...source}
  if(page!==source.root||!$('#results,#libList',content)){
   hide()
   page=saved.root;q=saved.q;filters=saved.filters;limit=saved.limit
   section=saved.section;filterOpen=saved.filterOpen;shuffled=saved.shuffled
   draw()
  }
  const card=$('[data-act=detail][data-id="'+saved.key+'"]',content)
  showDetail(saved.key,saved.wide)
  if(card){restoring=card;paging.reconnect(card)}
  scene=saved.scene;format=saved.format
  change()
  window.scrollTo(0,saved.top)
  modal.scrollTop=saved.y
  return true
 }
 function child(cls){
  modal.removeAttribute('aria-label')
  if(!showing())return ''
  leave()
  parent={key,top:modal.scrollTop,queue}
  if(split()){paging.beforeClose();modal.close()}
  if(['partWindow','loupe'].some(s=>cls.includes(s)))return ''
  return control('Return','Back to profile','','text pfReturn')
 }
 function change(){
  const g=item(key)
  $('.pfMedia',modal).innerHTML=artPanel(g)
  $('.pfStart',modal).outerHTML=starts(g)
  scalePreview()
  remember()
 }
 function view(id){
  scene=id;change()
  $('.pfThumb[aria-pressed=true]',modal).focus({preventScroll:true})
 }
 function selectFormat(id){
  format=id;scene='preview';change()
  $('.pfFormats [aria-pressed=true]',modal).focus({preventScroll:true})
  const box=$('.pfMedia',modal).getBoundingClientRect()
  if(box.top<48)modal.scrollTop+=box.top-58
 }
 function scalePreview(){
  const sheet=$('.pfScreen>.viewport',modal)
  if(!sheet)return
  const width={w:890,d:1100,m:360,p:900}[format]
  sheet.style.width=width+'px'
  sheet.style.transform='scale('+sheet.parentElement.clientWidth/width+')'
 }
 window.addEventListener('resize',scalePreview)
 function zoom(){
  const g=item(key)
  const shot=reference.find(a=>a[0]===scene)
  const title=shot?shot[1]+' · Forma concept':mediumNames[format]+' · '+startCase()
  current=null
  show(title,'<div class="pfZoomed">'+(shot?shot[2]:preview(g))+'</div>','wide pfLightbox')
 }
 function back(){
  if(!parent)return
  const {key,top,queue:list}=parent
  queue=list
  showDetail(key)
  modal.scrollTop=top
  $('.pfImage',modal).focus({preventScroll:true})
 }
 function compare(){
  if(!showing())return
  $('[data-act=compare]',modal).innerHTML=compareLabel(item(key))
  $('.pfCompareLink',modal).hidden=!S.compare.length
 }
 function related(id){
  previous.push({key,format,scene,y:modal.scrollTop})
  if(previous.length>20)previous.shift()
  showDetail(id)
 }
 function previousStyle(){
  const last=previous.pop(),from=key
  if(!last)return
  showDetail(last.key)
  format=last.format;scene=last.scene
  change()
  modal.scrollTop=last.y
  $('.pfRelative[data-id="'+from+'"]',modal)?.focus({preventScroll:true})
 }
 function size(){
  wide=!wide
  layOut(item(key),embedded,true)
 }
 function jump(id){
  if(id==='top')modal.scrollTop=0
  else{
   const section=$('[data-section="'+id+'"]',modal)
   modal.scrollTop+=section.getBoundingClientRect().top-$('.pfBar',modal).offsetHeight
   section.tabIndex=-1
   section.focus({preventScroll:true})
  }
 }
 screen.addEventListener('change',()=>{
  if(showing()&&canDock())layOut(item(key),embedded)
 })
 window.addEventListener('keydown',ev=>{
  if(ev.key==='Escape'&&split()&&!ev.defaultPrevented&&!$('#pictureSearch[open]'))hide()
 })
 return {open,direct,showing,split,closed,compare,child,leave,restore,
  medium:id=>showing()&&id===key?format:null,
  launch(){S.case=startCase();S.medium=format;setMix(getMix(key))},
  actions:{pfRelated:related,pfPrevious:previousStyle,pfView:view,pfFormat:selectFormat,pfZoom:zoom,pfReturn:back,pfSize:size,pfJump:jump}}
})()
