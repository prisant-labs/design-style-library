/* Style profiles. The gallery and project previews never change the current mix. */
const profiles=(()=>{
 let key,format,scene,sample,reference,embedded='',wide=false,parent,source,focusCard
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
 // Only named, public studies may ride along in a shared profile link.
 // The same scene key also restores the example after a trip to Mixer.
 const studies={
  y2k:{label:'Radio',subject:'Pocket radio',file:'orbit',asset:'Dial',views:[
   ['radio','Color','radio.webp','A translucent blue pocket radio with a chrome rim and an off-center dial.',
    'The case, display and dial repeat the orbit at three sizes. Try the gray view to see the edges.'],
   ['mono','Gray','radio.webp','A grayscale view of the same pocket radio.',
    'The lit rim still separates the shell from the display. Follow that bright edge all the way around.'],
   ['dial','Drawing','orbit.svg','A tilted oval with a circular dial and short tuning marks.',
    'Tilt the nested ovals together. Move the dial to one end and leave the other end free for type.']
  ]},
  'art-deco':{label:'Sconce',subject:'Wall light',file:'fan',asset:'Fan',views:[
   ['sconce','Brass','sconce.webp','A brass wall light with nine luminous blades above five horizontal steps.',
    'The fan opens above a narrow center line. Follow the same staircase down the base.'],
   ['graphite','Graphite','graphite.webp','The same fan light and wall trim in graphite instead of brass.',
    'Even in graphite, the longest blade points straight to the longest rib. The silhouette carries the design.'],
   ['fan','Drawing','fan.svg','A symmetrical fan with nine blades and five stepped bars.',
    'Start with the center blade. Rotate four shorter pairs out from it, then step the base inwards.']
  ]},
  natural:{label:'Fabric',subject:'Printed linen',file:'fern',asset:'Tile',work:'cma-157153',views:[
   ['fabric','Linen','fabric.webp','A length of ivory linen printed with dark and light green fern sprigs.',
    'Three fronds share one root. Turn every other row upside down to fit the tips between the stems.'],
   ['fern','Repeat','fern.svg','A square, repeatable tile of fern sprigs with alternating light and dark rows.',
    'Offset the pale rows by half a step. Repeat this tile edge to edge to continue the pattern.'],
   ['plate','Source',null,'Three fern fronds rising from exposed roots on a nature print.',
    'Start at the roots and trace three stems. The print on linen keeps their angles and simplifies the leaves.']
  ]}
 }
 const study=g=>studies[g.key]
 function example(g){
  const s=study(g)
  if(s)return {id:s.views[0][0],path:'assets/transfers/'+s.views[0][2],name:s.subject}
 }
 const plate=(g,id)=>study(g)?.views.find(v=>v[0]===id)
 function fragment(k){
  if(k!==key||!showing())return ''
  if(sample)return '/example-'+sample
  return plate(item(k),scene)?'/'+scene:''
 }
 function updateLink(){
  if(location.hash.startsWith('#style/')&&!$('#pictureSearch[open]')){
   history.replaceState(history.state,'','#style/'+key+fragment(key))
  }
 }
 let tracing=false
 // Projected shell, display rim and wheel from the orthographic radio camera.
 const dialTrace='<ellipse rx="454" ry="232" transform="translate(700 472) rotate(-20)"/><ellipse rx="350" ry="158" transform="translate(692 450) rotate(-18)"/><ellipse rx="121" ry="102" transform="translate(866 380) rotate(0)"/>'
 const fanTrace='<path d="M720 76V888 M515 508H925V558H893V602H860V648H829V690H797V740H643V690H611V648H580V602H547V558H515Z"/>'+
  html([-4,-3,-2,-1,0,1,2,3,4],i=>'<path d="M720 635L'+(720+Math.sin(.163*i)*(525-25*Math.abs(i)))+' '+(635-Math.cos(.163*i)*(525-25*Math.abs(i)))+'"/>')
 const outlines={
  radio:dialTrace,mono:dialTrace,sconce:fanTrace,graphite:fanTrace,
  plate:'<path d="M271 618C261 559 226 590 225 527C227 453 113 381 61 292 M283 615C331 471 315 439 310 323Q311 241 446 94 M298 603C296 506 438 557 547 294"/><circle cx="285" cy="609" r="24"/>',
  fabric:'<path d="M540 504Q595 437 645 417 M540 504Q475 465 463 444 M540 504Q587 500 646 498 M842 623Q865 541 939 523 M842 623Q799 555 766 538 M842 623Q902 581 945 609"/><circle cx="540" cy="504" r="13"/><circle cx="842" cy="623" r="13"/>'
 }
 function trace(){
  if(!outlines[scene])return ''
  const view=scene==='plate'?'603 893':'1440 960'
  const line=outlines[scene]
  return '<svg class="pfLines" aria-hidden="true" viewBox="0 0 '+view+'" fill="none" stroke-linejoin="round" stroke-linecap="round"><g stroke="#27180a" stroke-width="10">'+line+'</g><g stroke="#fff17e" stroke-width="5">'+line+'</g></svg>'
 }
 function traceButton(){
  return control('Trace',tracing?'Hide lines':'Trace shape','','pfTrace',selected(tracing))
 }
 function flipTrace(){
  tracing=!tracing
  const stage=$('.pfTraced',modal)
  stage.classList.toggle('pfOn',tracing)
  const button=$('.pfTrace',stage)
  button.textContent=tracing?'Hide lines':'Trace shape'
  button.setAttribute('aria-pressed',tracing)
 }
 function stage(image){
  return !outlines[scene]?image:'<div class="pfTraced'+(tracing?' pfOn':'')+'">'+image+trace()+traceButton()+'</div>'
 }
 function studyImage(g,[id,,file,alt]){
  const url=file?'assets/transfers/'+file:item(study(g).work).image
  return '<img class="pfRender pf-'+id+'" src="'+e(url)+'" alt="'+e(alt)+'">'
 }
 function studyControls(g,v){
  const s=study(g),w=s.work&&item(s.work)
  const choices=html(s.views,([id,label])=>control('Test',label,id,'',selected(id===scene)))
  const credit=w?'<details class="pfCredit"><summary>Henry Bradbury · Cleveland Museum of Art · CC0</summary>'+
   external(w.url,w.name)+' · '+e([w.artist,w.date,w.credit].join(' · '))+'</details>':''
  const title=v[0]==='plate'?'Museum print · '+w.technique:v[2].endsWith('.svg')?'Editable motif · Original concept':s.subject+' · Original concept'
  return '<div class="pfTests"><div class="pfSwitch"><div role="group" aria-label="Change the example">'+choices+'</div>'+
   '<a data-vector="transfer-'+s.file+'" href="assets/transfers/'+s.file+'.svg" download="design-style-library-'+s.file+'.svg" aria-label="Download '+s.asset.toLowerCase()+' SVG">'+icon('download')+'<span>Download </span>'+s.asset+' SVG</a></div>'+
   '<div aria-live="polite"><small>'+e(title)+'</small><p>'+e(v[4])+'</p></div>'+credit+'</div>'
 }
 function pictures(g){
  const s=study(g)
  const examples=[['original',g.look?'Source':'Artwork',artView(g)],['book','Book',printScene(g,'book')],['sleeve','Sleeve',printScene(g,'sleeve')]]
  if(s)examples.splice(1,0,[s.views[0][0],s.label,studyImage(g,s.views[0])])
  return examples
 }
 function artPanel(g){
  const source=g.look?'Cleveland Museum of Art · CC0':g.art.kind+' · original interpretation'
  const v=plate(g,scene),active=v?study(g).views[0][0]:scene
  const shot=reference.find(a=>a[0]===active)
  const tested=applicationFor(g)
  const caption=scene==='original'?source+(tested&&!tested.example&&!tested.scene?' · '+e(tested.note):''):shot?(scene==='book'?'Book cover':'Record sleeve')+' · Original concept':mediumNames[format]+' preview · '+e(startCase())
  const zoom=scene==='original'?'inspect':'pfZoom'
  const frame=v?studyImage(g,v):shot?(scene==='original'?artView(g):printScene(g,scene)):device(g)
  const options=html(reference,([id,label,thumb])=>control('View','<span aria-hidden="true">'+thumb+'</span>'+label,id,'pfThumb',selected(id===active)))
  const picture=btn(zoom,frame+'<span class="pfZoom">'+icon('expand')+' '+(scene==='original'?'Inspect':'Enlarge')+'</span>','pfImage',g.key,(scene==='original'?'Inspect ':'Enlarge ')+g.name+' · '+(v?v[3]:shot?shot[1]:mediumNames[format]))
  return '<div class="pfShowcase'+(study(g)?' pfFour':'')+'">'+(v?stage(picture):picture)+
   '<div class="pfStrip" role="group" aria-label="Examples">'+options+'</div></div>'+
   (v?studyControls(g,v):'<small class="pfCaption" aria-live="polite">'+caption+'</small>')
 }
 // Keep these studies out of the phone's artwork strip. Only the active WebP enters the DOM.
 const roles={anchor:['Start','First example'],variation:['Vary','Variation'],transfer:['Adapt','New medium'],miss:['Miss','Deliberate near miss'],repair:['Repair','Repair']}
 const exampleSet=k=>LIBRARY.examples?.[k]
 const validExample=id=>exampleSet(key)&&Object.hasOwn(roles,id)
 const notes=new Map(),loading=new Set()
 window.FORMA_NOTES=record=>{
  const index=exampleSet(record?.key)
  if(!index||index.version!==record.version||!Array.isArray(record.examples))return
  const items=record.examples
  if(items.length!==5||!Object.keys(roles).every((id,i)=>items[i]?.key===id&&items[i].alt&&items[i].title&&items[i].caption))return
  // A missing teaching supplement must leave the original five captions usable.
  const study=record.study
  if(study&&(!study.context||!study.task||!study.reading||!Object.hasOwn(roles,study.reading.role)||
    !Array.isArray(study.details)||study.details.length!==3||
    !study.details.every(d=>d&&Object.hasOwn(roles,d.role)&&d.note&&Array.isArray(d.box)&&d.box.length===4&&d.box.every(Number.isFinite))||
    !Array.isArray(study.evidence)||!study.evidence.length||
    !study.evidence.every(s=>s?.title&&s.url?.startsWith?.('https://')&&(!s.termsUrl||s.termsUrl.startsWith?.('https://'))))){
   notes.set(record.key,{...record,study:null})
  }else notes.set(record.key,record)
 }
 function loadNotes(id){
  if(loading.has(id))return
  loading.add(id)
  const script=document.createElement('script')
  script.src='assets/examples/'+id+'/notes.js?v='+exampleSet(id).version
  script.onload=script.onerror=()=>{
   script.remove()
   loading.delete(id)
   // A visitor can switch examples, jump to another guide or open a brief during the request.
   if(id!==key||!showing()||!$('.pfExamples',modal))return
   if(notes.has(id))paintExample()
   else{
    const box=$('.pfExamples',modal)
    box.removeAttribute('aria-busy')
    $('.pfExampleNote',box).innerHTML='<p>Example notes are unavailable. Keep the assets folder with this edition, then try again.</p>'+control('Retry','Retry example','','outline')
   }
  }
  document.head.append(script)
 }
 // A shared link can open a dense striped print. Keep its description available
 // without displaying the stripes. The choice lasts only in the open example set.
 function exampleArt(g){
  const image='<img class="pfExampleArt" width="900" height="600" loading="lazy" decoding="async" alt="">'
  const frame='<div class="pfPictureFrame">'+image+'<div class="pfPictureState" role="status"></div></div>'
  if(!descriptionFirst.has(g.key))return frame
  return '<div class="pfOptical"><div class="pfOpticalBar"><span>Dense pattern</span>'+
   control('Pattern','Show pattern','','outline','aria-expanded="false" aria-controls="pfPattern"')+
   '</div><div id="pfPattern" class="pfOpticalFrame">'+frame+'<div class="pfPatternAlt"></div></div></div>'
 }
 function revealPattern(){
  const box=$('.pfOptical',modal)
  if(!box)return
  const show=box.classList.toggle('isRevealed')
  const b=$('[data-act=pfPattern]',box)
  b.textContent=show?'Hide pattern':'Show pattern'
  b.setAttribute('aria-expanded',String(show))
 }
 function exampleSection(g){
  const set=exampleSet(g.key)
  if(!set)return ''
  const buttons=html(Object.keys(roles),(id,i)=>btn('pfExample','<span aria-hidden="true">0'+(i+1)+'</span>'+roles[id][0],'',id,roles[id][1]))
  return `<section class="pfExamples" data-section="examples" aria-labelledby="pfExampleHeading">
   <div class="pfHeading"><h2 id="pfExampleHeading">${e(g.name)} in practice</h2><small>5 examples</small></div>
   <div class="pfExampleGrid">
    <p class="pfExampleRule">${e(set.rule)}</p>
    ${exampleArt(g)}
    <div>
     <div class="pfExampleChoices" role="group" aria-label="Choose an example">${buttons}</div>
     <div class="pfExampleNote" aria-live="polite" aria-atomic="true"></div>
     <div class="line">${control('ExampleCopy',icon('copy')+' Copy example link','','text')}
      <a class="text" href="${e(workedView)}">More guides with examples ${icon('arrow')}</a></div>
    </div>
   </div>
  </section>`
 }
 function loadPicture(box,entry,retry=false){
  const frame=$('.pfPictureFrame',box),status=$('.pfPictureState',frame)
  // Updating src in place can leave an earlier picture under the new caption.
  const image=new Image(900,600)
  image.className='pfExampleArt'
  image.alt=entry.alt
  image.loading='lazy'
  image.decoding='async'
  box.dataset.picture='loading'
  status.textContent='Loading picture…'
  const finish=ok=>{
   if(!frame.isConnected||image.parentElement!==frame)return
   box.dataset.picture=ok?'ready':'error'
   if(ok)status.textContent=''
   else status.innerHTML='<span>Picture unavailable</span>'+control('RetryImage','Retry picture','','outline')
  }
  image.onload=()=>finish(true)
  image.onerror=()=>finish(false)
  const previous=$('.pfExampleArt',frame)
  previewWatch?.unobserve(previous)
  previous.replaceWith(image)
  const url='assets/examples/'+key+'/'+entry.key+'.webp'
  // Ordinary entry can place the first example far below the opening.
  // An explicit example, retry or print request should never wait for scrolling.
  if(!sample&&!retry&&previewWatch&&!matchMedia('print').matches){
   image.dataset.previewSrc=url
   previewWatch.observe(image)
  }else image.src=url
 }
 function retryPicture(){
  const box=$('.pfExamples',modal)
  if(box?.dataset.picture!=='error')return
  const entry=notes.get(key)?.examples.find(v=>v.key===box.dataset.active)
  if(!entry)return
  $('.pfExampleChoices [aria-pressed=true]',box)?.focus({preventScroll:true})
  loadPicture(box,entry,true)
 }
 // A detail can be on a different example, or several can share one image.
 // Only an explicit request adds a marker. Selecting a picture clears it.
 let comparisonLoading
 function bindComparison(box){
  const toggle=$('.pfOneChange',box)
  if(!toggle)return
  const host=$('.pfOneMount',toggle)
  const load=()=>{
   if(!toggle.open||host.dataset.ready)return
   if(!comparisonLoading){
    comparisonLoading=new Promise(resolve=>{
     const script=document.createElement('script')
     script.src='controlled-studies.js?v=8'
     script.onload=script.onerror=()=>{
      script.remove()
      resolve(window.FormaControlledStudies)
     }
     document.head.append(script)
    })
   }
   host.textContent='Loading drawing…'
   comparisonLoading.then(drawings=>{
    if(!drawings)comparisonLoading=null
    if(!host.isConnected||!toggle.open||host.dataset.ready)return
    host.textContent=''
    if((drawings?.choose||drawings?.mount)?.(host,key))host.dataset.ready='true'
    else host.textContent='Drawing unavailable. Keep the script with this edition, then close and reopen this comparison.'
   })
  }
  toggle.addEventListener('toggle',load)
 }
 function inset(role,box){
  const [x,y,w,h]=box
  if(w>=54||h>=56)return ''
  const left=Math.max(0,x-1),top=Math.max(0,y-1)
  const width=Math.min(100,x+w+1)-left,height=Math.min(100,y+h+1)-top
  const style='aspect-ratio:'+width*1.5+'/'+height+';max-width:'+Math.min(580,380*width/height)+'px;'+
   'background-image:url(assets/examples/'+key+'/'+role+'.webp);background-size:'+10000/width+'% auto;'+
   'background-position:'+100*left/(100-width)+'% '+100*top/(100-height)+'%'
  return '<details class="pfMagnify"><summary>View the detail</summary><div aria-hidden="true" style="'+style+'"></div></details>'
 }
 function workedInfo(){
  const data=notes.get(key)?.worked
  return data&&typeof data.title==='string'&&data.title.trim()&&typeof data.intro==='string'&&data.intro.trim()&&
   typeof data.version==='string'&&/^[a-f0-9]{12}$/.test(data.version)?data:null
 }
 function workedPanel(){
  const {title,intro,version}=workedInfo()
  const url='assets/examples/'+key+'/worked.html?v='+version
  return '<div role="status"><h3>'+e(title)+'</h3><p>'+e(intro)+'</p></div>'+
   '<div class="pfWorkedLinks"><a href="'+url+'" target="_blank" rel="noopener noreferrer">Open example <span aria-hidden="true">↗</span></a>'+
    '<a href="'+url+'" download="design-style-library-'+key+'.html">Download HTML</a></div>'+
   '<small class="pfWorkedNote">Opens in a new tab. Try the same content on the web, phone, desktop and paper. The download works offline and starts with the original settings.</small>'
 }
 // A file URL has an opaque origin. Chromium can navigate away instead of honoring download.
 // Load the same compiled document as a classic script only on an offline save.
 function enableLocalSave(body){
  if(location.protocol!=='file:')return
  const a=$('.pfWorkedLinks [download]',body)
  const url=a.getAttribute('href').replace('worked.html?','download.js?')
  a.addEventListener('click',event=>{
   event.preventDefault()
   if(a.hasAttribute('aria-busy'))return
   const script=document.createElement('script')
   script.src=url
   a.setAttribute('aria-busy','true')
   script.onload=script.onerror=()=>{
    script.remove()
    a.removeAttribute('aria-busy')
    if(!a.isConnected)return
    if(typeof script.formaWorked==='string')download(a.download,script.formaWorked,'text/html')
    else toast('File unavailable. Keep the assets folder with this copy of the library and try the download again.')
   }
   document.head.append(script)
  })
 }
 function studyBar(box,study){
  if(!study||$('.pfStudy',box))return
  const {kind,setting,scope,ingredient,reuse}=study.context
  const tabs=[['details','Look closer'],['task','Try it']]
  if(workedInfo())tabs.push(['worked','Four formats'])
  const buttons=tabs.map(([id,label])=>control('Study',label,id,'',selected(false)+' aria-controls="pfStudyBody"')).join('')
  const steps=study.details.map(({label},i)=>btn('pfRegion',String(i+1),'',String(i),'Detail '+(i+1)+' · '+label,selected(false))).join('')
  $('.pfExampleNote',box).insertAdjacentHTML('beforebegin',
   '<div class="pfStudy"><div class="pfStudyBar">'+buttons+
   '<div class="pfSteps" hidden role="group" aria-label="Picture details">'+steps+'</div></div>'+
   '<div id="pfStudyBody" hidden></div></div>')
  $('.pfExampleGrid',box).insertAdjacentHTML('afterend',
   '<details class="pfOneChange"><summary>Compare one change</summary><div class="pfOneMount"></div>'+
   '<small>Forma contributors · Original interactive drawing · MIT where rights exist</small></details>'+
   '<details class="pfEvidence"><summary>Context and sources</summary>'+
   '<p class="pfStudyOrigin"><b>'+e(kind)+'</b> · '+e(setting)+'</p><p>'+e(scope)+'</p>'+
   '<p><b>'+e(ingredient)+'</b><br>'+e(reuse)+'</p>'+
   '<p>Our interpretations · Reviewed December 2026. The linked records open separately and keep their own reuse terms.</p><div>'+
   html(study.evidence,s=>'<article><h3>'+external(s.url,s.title)+'</h3>'+
    '<small>'+[s.creator,s.institution,s.date].map(e).join(' · ')+'</small>'+
    '<p>'+e(s.observation)+'</p><p><b class="pfHere">In our study</b> '+e(s.relation)+'</p>'+
    '<small>'+e(s.rights)+(s.termsUrl?' '+external(s.termsUrl,'Reuse terms'):'')+'</small></article>')+
   '</div></details>')
  bindComparison(box)
 }
 function clearStudy(box){
  const bar=$('.pfStudy',box)
  if(!bar)return
  $('.pfRegion',box)?.remove()
  for(const button of $$('button',bar))button.setAttribute('aria-pressed','false')
  $('.pfSteps',bar).hidden=true
  const body=$('#pfStudyBody',bar)
  body.replaceChildren()
  body.hidden=true
 }
 function showStudy(mode,index){
  const box=$('.pfExamples',modal),study=notes.get(key)?.study
  if(!box||!study||!['task','details','worked'].includes(mode)||(mode==='worked'&&!workedInfo()))return
  const active=$('[data-act=pfStudy][data-id="'+mode+'"]',box)
  if(!active)return
  if(index===undefined&&active.getAttribute('aria-pressed')==='true')return clearStudy(box)
  const task=mode==='task'
  const first=study.details.findIndex(detail=>detail.role===box.dataset.active)
  const i=index??Math.max(0,first)
  const detail=study.details[i]
  if(!detail)return
  clearStudy(box)
  if(mode!=='worked')chooseExample(task?study.reading.role:detail.role)
  active.setAttribute('aria-pressed','true')
  const body=$('#pfStudyBody',box)
  body.hidden=false
  if(mode==='worked'){
   body.innerHTML=workedPanel()
   enableLocalSave(body)
  }else if(task){
   body.innerHTML='<div role="status"><h3>'+e(study.task.exercise)+'</h3></div>'+
    '<details><summary>Read the picture as text</summary><p>'+e(study.reading.text)+'</p></details>'+
    '<details><summary>Check your answer</summary><p>'+e(study.task.check)+'</p></details>'+
    '<details><summary>Try another format</summary><p>'+e(study.task.transfer)+'</p></details>'
  }else{
   $('.pfSteps',box).hidden=false
   $('[data-act=pfRegion][data-id="'+i+'"]',box).setAttribute('aria-pressed','true')
   const [x,y,w,h]=detail.box
   $('.pfPictureFrame',box).insertAdjacentHTML('beforeend','<span class="pfRegion" aria-hidden="true" style="left:'+x+'%;top:'+y+'%;width:'+w+'%;height:'+h+'%"></span>')
   body.innerHTML='<div role="status"><h3>'+e(detail.label)+'</h3><p>'+e(detail.note)+'</p></div>'+inset(detail.role,detail.box)
  }
  const focus=index===undefined?active:$('[data-act=pfRegion][data-id="'+i+'"]',box)
  focus.focus({preventScroll:true})
  // Prefer the whole example in view. Keep the control visible in a short window.
  const top=$('.pfBar',modal).getBoundingClientRect().bottom+9
  const frame=$('.pfPictureFrame',box).getBoundingClientRect()
  const button=focus.getBoundingClientRect()
  const end=body.querySelector('[role=status]').getBoundingClientRect().bottom
  const slide=Math.max(0,end-innerHeight+14)
  if(frame.top<top||slide>0||button.bottom>innerHeight){
   modal.scrollTop+=Math.max(button.bottom-innerHeight+14,Math.min(frame.top-top,slide))
  }
  if(focus.getBoundingClientRect().top<top)modal.scrollTop+=focus.getBoundingClientRect().top-top
 }
 function paintExample(){
  if(!exampleSet(key))return
  const box=$('.pfExamples',modal)
  const role=sample||'anchor'
  if(!box||box.dataset.active===role)return
  const choices=$$('.pfExampleChoices button',box)
  for(const b of choices)b.setAttribute('aria-pressed',b.dataset.id===role)
  const set=notes.get(key)
  if(!set){
   box.setAttribute('aria-busy','true')
   $('.pfExampleNote',box).textContent='Loading example…'
   loadNotes(key)
   return
  }
  box.removeAttribute('aria-busy')
  const entry=set.examples.find(v=>v.key===role)
  clearStudy(box)
  studyBar(box,set.study)
  box.dataset.active=role
  const description=$('.pfPatternAlt',box)
  if(description)description.textContent=entry.alt
  loadPicture(box,entry)
  for(const [i,b] of choices.entries()){
   const label=roles[b.dataset.id][0]+' · '+set.examples[i].title
   b.title=label
   b.setAttribute('aria-label',label)
  }
  $('.pfExampleNote',box).innerHTML='<small>'+roles[entry.key][1]+'</small><h3>'+e(entry.title)+'</h3><p>'+e(entry.caption)+'</p>'+
   '<span class="pfImageAlt">'+e(entry.alt)+'</span><small>'+e(entry.credit||set.credit)+' · '+e(entry.rights||set.rights)+'</small>'
  detailPair(box,set,role)
 }
 // Selected pairs differ by a small mark. Crop both originals to the same window on request.
 // Coordinates are percentages of the full picture from its left and top edges.
 const closeups={
  manual:['the part number',53.4,57.4,11.5,17.4,'Step 3','Step 2'],
  filete:['the shadow',22,31,20,32,'Shadow fills the gap','Green shows through'],
  marquetry:['the grain',29,46,20,20,'Upright lines','Diagonal lines'],
  illuminate:['the text after the initial',41,20,15.1,12.4,'An extra F','The o follows the initial'],
  'punch-card':['the zero column',31.65,18,9.55,19,'No opening','Slot on row zero'],
  panel:['the dial',17.75,60,30.5,21,'No unit','Revolutions per minute']
 }
 function detailPair(box,set,role){
  $('.pfDetailPair',box)?.remove()
  const spec=closeups[key]
  if(!Array.isArray(spec)||descriptionFirst.has(key)||!['miss','repair'].includes(role))return
  const [label,x,y,w,h,miss,repair]=spec
  const id=key
  const compare=document.createElement('details')
  compare.className='pfDetailPair'
  compare.innerHTML='<summary>Compare '+e(label)+'</summary>'
  const status=document.createElement('div')
  status.setAttribute('role','status')
  compare.append(status)
  compare.ontoggle=()=>{
   if(!compare.open||compare.querySelector('figure'))return
   const parts=['miss','repair'].map(k=>set.examples.find(v=>v.key===k))
   if(parts.some(v=>!v))return
   const credits=parts.map(v=>(v.credit||set.credit)+' · '+(v.rights||set.rights))
   const body=document.createElement('div')
   body.className='pfDetailViews'
   status.textContent='Loading details…'
   let loaded=0
   parts.forEach((part,i)=>{
    const figure=document.createElement('figure')
    const title=roles[part.key][0]
    const difference=i?repair:miss
    figure.innerHTML='<div style="aspect-ratio:'+1.5*w+'/'+h+'"></div><figcaption><b>'+title+'</b> '+e(difference)+'</figcaption>'
    const image=new Image()
    image.alt=''
    image.style.cssText='width:'+10000/w+'%;left:'+-100*x/w+'%;top:'+-100*y/h+'%'
    image.onload=()=>{
     if(++loaded===2&&body.isConnected)status.textContent=''
    }
    image.onerror=()=>{
     if(!body.isConnected)return
     body.remove()
     status.textContent='Detail unavailable. Close and reopen to try again.'
    }
    figure.firstElementChild.append(image)
    body.append(figure)
    image.src='assets/examples/'+id+'/'+part.key+'.webp'
   })
   const note=document.createElement('small')
   note.textContent=credits[0]===credits[1]?credits[0]:'Miss · '+credits[0]+' / Repair · '+credits[1]
   body.append(note)
   compare.append(body)
  }
  $('.pfExampleNote',box).after(compare)
 }
 function chooseExample(id){
  if(!validExample(id))return
  const box=$('.pfExamples',modal)
  if(box?.dataset.active===id){
   clearStudy(box)
   if(box.dataset.picture==='error')return retryPicture()
   loadPreviews(box)
  }
  sample=id
  paintExample()
  updateLink()
  leave()
 }
 function visibleExample(){
  if(!sample)return
  const button=$('.pfExampleChoices [aria-pressed=true]',modal)
  const box=button?.getBoundingClientRect()
  if(box&&box.top>=$('.pfBar',modal).offsetHeight&&box.bottom<=modal.clientHeight)return button
 }
 function exampleKeys(ev){
  const buttons=$$('button',ev.currentTarget),i=buttons.indexOf(ev.target)
  const next={ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:buttons.length-1}[ev.key]
  if(typeof next!=='number')return
  ev.stopPropagation()
  if(ev.altKey||ev.ctrlKey||ev.metaKey||ev.shiftKey)return
  ev.preventDefault()
  const b=buttons[(next+buttons.length)%buttons.length]
  b.focus({preventScroll:true})
  chooseExample(b.dataset.id)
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
  return ` ${diagrams.notes[k]?'<div class="guideBand"><div style="background:'+g.palette[0]+'">'+diagrams.band(getMix(k))+'</div><div class="line">'+btn('saveDiagram',icon('download')+'Diagram SVG','text',k)+btn('saveBand',icon('download')+'Border SVG','text',k)+'<small>Forma contributors · MIT</small></div></div>':''}
 ${g.art.vector?'<a class="vectorDownload" data-vector="'+g.key+'" href="'+g.art.vector+'" download="design-style-library-'+g.key+'.svg">'+icon('download')+' Download editable SVG <small>Forma contributors · MIT</small></a>':''}`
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
  return '<div class="pfStart"><div class="between"><h2>Preview a format</h2><small>★ Best fit</small></div>'+
   '<div class="pfFormats" role="group" aria-label="Preview a format here">'+formats+'</div>'+
   '<div class="pfLaunch">'+btn('remix',icon('mix')+' Apply '+(format==='p'?'PDF':mediumNames[format].toLowerCase())+' in Mixer '+icon('arrow'),'black',g.key)+
   btn('brief','View design brief','outline',g.key)+'</div>'+
   '<small>Apply replaces type, surface, colors and layout. Undo in Mixer.</small></div>'
 }
 function headline(g){
  return '<div class="pfIntro"><small>'+e(g.family)+' &nbsp; / &nbsp; '+e(g.era)+'</small><h1>'+e(g.name)+'</h1>'+
   '<p>'+e(exampleSet(g.key)?.rule||introduction(g))+'</p><div class="pfTags">'+html(uniq(tags(g)).filter(v=>v!==g.era),t=>'<span>'+e(t)+'</span>')+'</div></div>'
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
    <div class="pfDo">
     ${exampleSet(k)?control('Jump','See five examples '+icon('down'),'examples','pfSpecial'):''}
     ${starts(g)}${side?spotlight(g):''}
     ${parts.tray(g)}
     ${parts.shelf.profile(g)}
     <div class="pfCompare">${btn('compare',compareLabel(g),'text',k)}${'<a href="#compare" class="text pfCompareLink" '+(S.compare.length?'':'hidden')+'>Open Compare '+icon('arrow')+'</a>'}</div>
    </div>
   </div>
   ${exampleSection(g)}
   <section class="pfMake" data-section="make">
    <div class="pfHeading"><h2>Recreate the look</h2><small>01 / 03</small></div>
    <div class="pfColumns">
     <div>
      <p class="pfRule">${e(guide)}</p>
      ${exampleSet(k)?'<p class="pfContext">'+e(introduction(g))+'</p>':''}
      ${g.art.work?btn('detail','View the museum record','text pfObject',g.art.work):''}
      <div class="pfPalette"><div class="between"><h3>Palette</h3><small>Click a color to copy</small></div>${palette(g.palette)}</div>
      ${line('Materials · '+e(materials),materialNote(g))}
      ${assets(g)}
      ${["dreamcore", "weirdcore", "frutiger-metro"].includes(k)?'<p class="culture"><a class="text cultureProof" href="assets/culture/'+k+'.html">Edit a card or download the drawings '+icon('arrow')+'</a><br>The 2020s date marks a period when this style circulated. Its origins may be earlier.</p>':''}
      ${["acid-graphics", "chrome-type", "variable-type", "gradient-mesh"].includes(k)?'<p><a class="text graphicProof" href="assets/graphics/'+k+'.html">Edit the graphic study '+icon('arrow')+'</a></p>':''}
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
    ${sources(g)}<small>Era and attributes describe this interpretation. Book and sleeve designs are original examples.</small>
   </section>
  </div>`
 }
 function top(g,extra){
  const options=hosted()?control('Size',wide?icon('compare')+' Side by side':icon('expand')+' Full page','','pfSize'):''
  const sections=[['top','Overview'],['make','Recreate'],['related','Related'],['play','Play']]
  const jumps=html(sections,([name,label])=>control('Jump',label,name))
  return '<div class="pfBar"><div class="pfBarInner"><div class="pfLeft">'+options+'<div class="pfJumps">'+jumps+'</div></div>'+
   '<div class="pfUtils">'+extra+ib('close','close','Close profile')+'</div></div>'+storageHint+'</div>'
 }
 function mark(){
  for(const c of $$('.pfCurrent',content))c.classList.remove('pfCurrent')
  const card=content.querySelector('.cover[data-id="'+key+'"],.lOpen[data-id="'+key+'"],.rowName[data-value="'+key+'"]')
  if(card&&split())card.classList.add('pfCurrent')
  return card
 }
 function readingPosition(){
  const focus=document.activeElement
  const panel=focus?.closest('.pfStudy')
  if(!panel)return null
  const active=$('[data-act=pfStudy][aria-pressed=true]',panel)
  const region=$('[data-act=pfRegion][aria-pressed=true]',panel)
  return {mode:active?.dataset.id,region:region?.dataset.id,
   opens:$$('details',panel).map(d=>d.open),target:$$('button,summary,a',panel).indexOf(focus)}
 }
 function restoreReading(position){
  const panel=$('.pfStudy',modal)
  if(!panel)return
  const {mode,region,opens,target}=position
  if(mode)showStudy(mode,region===undefined?undefined:Number(region))
  $$('details',panel).forEach((d,i)=>d.open=!!opens[i])
  const focus=$$('button,summary,a',panel)[target]
  if(focus){
   focus.focus({preventScroll:true})
   if(focus.getBoundingClientRect().top<$('.pfBar',modal).getBoundingClientRect().bottom||
      focus.getBoundingClientRect().bottom>innerHeight)focus.scrollIntoView({block:'center'})
  }
 }
 // Native lazy loading may start every related cover as soon as a guide
 // opens. Keep the actual alt text and slots, then supply the URLs nearby.
 let previewWatch
 function revealPreview(image){
  if(!image.dataset.previewSrc)return
  // Explicit example choices retain native lazy loading.
  if(!image.classList.contains('pfExampleArt'))image.loading='eager'
  image.src=image.dataset.previewSrc
  delete image.dataset.previewSrc
 }
 function fillProfile(markup){
  previewWatch?.disconnect()
  previewWatch=null
  if(typeof IntersectionObserver!=='function'){
   modal.innerHTML=markup
   return
  }
  const holder=document.createElement('template')
  holder.innerHTML=markup
  const images=holder.content.querySelectorAll('.pfRelated img[src], [data-section="play"] img[src]')
  for(const image of images){
   image.dataset.previewSrc=image.getAttribute('src')
   image.removeAttribute('src')
  }
  modal.replaceChildren(holder.content)
  previewWatch=new IntersectionObserver((changes,watch)=>{
   for(const {target,isIntersecting} of changes){
    if(!isIntersecting)continue
    watch.unobserve(target)
    if(modal.open&&modal.contains(target))revealPreview(target)
   }
  },{root:modal,rootMargin:'320px 0px'})
  for(const image of images)previewWatch.observe(image)
 }
 function loadPreviews(section){
  for(const image of section.querySelectorAll('img[data-preview-src]')){
   previewWatch?.unobserve(image)
   revealPreview(image)
  }
 }
 // An opening illustration can still be loading when the reader prints.
 // Describe only the current artwork. Leave project previews and examples alone.
 function describePendingArt(){
  if(scene==='preview')return
  const media=$('.pfMedia',modal)
  const image=$('.pfImage img',media)
  if(!image||!image.alt.trim()||image.closest('[hidden],[aria-hidden="true"]'))return
  if(image.complete&&image.naturalWidth)return
  const rect=$('.pfImage',media).getBoundingClientRect()
  if(!rect.width||!rect.height||rect.top>=innerHeight||rect.bottom<=$('.pfBar',modal).getBoundingClientRect().bottom)return
  const note=document.createElement('p'),label=document.createElement('strong')
  note.className='pfPrintDescription'
  label.textContent='Illustration unavailable for this print'
  note.append(label,document.createTextNode(image.alt))
  media.prepend(note)
  return note
 }
 // A jump to Recreate focuses the section. Keep its notes on paper while
 // the reader is there, but do not let a sliver left on screen take over.
 function readingRecipe(){
  const area=$('.pfMake',modal)
  const active=document.activeElement
  if(!area?.contains(active))return
  const top=$('.pfBar',modal).getBoundingClientRect().bottom
  const box=area.getBoundingClientRect()
  const visible=Math.min(box.bottom,innerHeight)-Math.max(box.top,top)
  if(visible<=0)return
  if(visible>=Math.min(innerHeight-top,box.height)*.55)return area
  const rect=active.getBoundingClientRect()
  if(active!==area&&rect.top>=top&&rect.bottom<=innerHeight)return area
 }
 function titleRecipe(area){
  const header=document.createElement('div')
  header.className='pfPrintTitle'
  const credit=document.createElement('span')
  credit.textContent='Design Style Library · Guide notes'
  const title=document.createElement('strong')
  title.textContent=$('h1',modal).textContent
  header.append(credit,title)
  area.prepend(header)
  area.setAttribute('data-print-make','')
  return header
 }
 // The paper width can cross the docking breakpoint. Keep the live artwork
 // and restore the reader's scroll position after the print layout collapses.
 let printView
 window.addEventListener('beforeprint',event=>{
  if(!showing())return
  const make=event.isTrusted&&readingRecipe()
  if(make){
   printView={make,top:modal.scrollTop,note:titleRecipe(make)}
   return
  }
  const first=$('.pfExampleArt',modal)
  if(first)first.loading='eager'
  loadPreviews(modal)
  if(!event.isTrusted||!first)return
  const example=$('.pfExamples',modal)
  if(example){
   const rect=$('.pfPictureFrame',example).getBoundingClientRect()
   const visible=Math.min(rect.bottom,innerHeight)-Math.max(rect.top,$('.pfBar',modal).getBoundingClientRect().bottom)
   printView={example,top:modal.scrollTop}
   example.toggleAttribute('data-print-example',visible>=Math.min(rect.height,innerHeight)*.45)
   if(!example.hasAttribute('data-print-example'))printView.note=describePendingArt()
  }
 })
 window.addEventListener('afterprint',()=>{
  const view=printView
  printView=null
  if(!view)return
  view.note?.remove()
  view.example?.removeAttribute('data-print-example')
  view.make?.removeAttribute('data-print-make')
  requestAnimationFrame(()=>{
   if(!(view.example||view.make).isConnected||!showing())return
   modal.scrollTop=view.top
   syncDock()
  })
 })
 // Only the opening artwork uses this retry. Examples and format previews
 // have separate loaders. Each handler belongs to the frame it was made for.
 function watchArtwork(g){
  const area=$('.pfMedia',modal)
  const thumb=$('.pfThumb[data-id="original"] img',area)
  if(thumb){
   const mark=()=>thumb.parentElement.classList.toggle('pfNoThumb',thumb.complete&&!thumb.naturalWidth)
   thumb.addEventListener('load',mark)
   thumb.addEventListener('error',mark)
   mark()
  }
  if(scene!=='original')return
  const box=$('.pfImage',area),image=box&&$('img',box)
  if(!image||!image.alt.trim())return
  const url=image.getAttribute('src')
  if(!url)return
  const label=box.getAttribute('aria-label')
  const status=document.createElement('p')
  status.className='pfArtStatus'
  status.setAttribute('role','status')
  area.append(status)
  const message=document.createElement('span')
  message.className='pfArtMessage'
  box.append(message)
  let timer,retrying=false
  function wait(){
   clearTimeout(timer)
   timer=setTimeout(()=>{
    if(image.isConnected&&!image.complete)message.textContent='Loading artwork…'
   },350)
  }
  function finish(loaded){
   clearTimeout(timer)
   if(!image.isConnected)return
   retrying=false
   box.toggleAttribute('data-unavailable',!loaded)
   box.removeAttribute('aria-busy')
   box.setAttribute('aria-label',loaded?label:'Retry artwork for '+g.name)
   message.textContent=loaded?'':'Retry artwork'
   status.textContent=loaded?'':'Artwork unavailable. '+image.alt
  }
  image.addEventListener('load',()=>finish(true))
  image.addEventListener('error',()=>finish(false))
  box.addEventListener('click',event=>{
   if(!box.hasAttribute('data-unavailable'))return
   event.stopPropagation()
   if(retrying)return
   retrying=true
   box.setAttribute('aria-busy','true')
   message.textContent='Loading artwork…'
   image.src=url
   if(thumb&&!thumb.naturalWidth)thumb.src=thumb.getAttribute('src')
  })
  if(image.complete)finish(!!image.naturalWidth)
  else wait()
 }
 function layOut(g,extra,focus=false){
  const dock=hosted()&&!wide
  // Zoom can move a focused example outside the old dock before this redraw.
  const reading=showing()&&readingPosition()
  const keepExample=showing()&&(document.activeElement.matches('.pfExampleChoices button')||visibleExample())
  const card=focusCard?.isConnected?focusCard:null
  const before=card?.getBoundingClientRect().top
  const flip=modal.open&&dock===modal.matches(':modal')
  if(flip){paging.beforeClose();modal.close()}
  if($('#status',modal))document.body.append($('#status'))
  modal.className='pfPage'+(dock?' pfDock':'')
  modal.setAttribute('aria-label',g.name+' · Style profile')
  fillProfile(top(g,extra)+specimen(g))
  updateBookmarks(g.key)
  paintExample()
  $('.pfExampleChoices',modal)?.addEventListener('keydown',exampleKeys)
  if(!modal.open){
   if(dock)modal.show()
   else modal.showModal()
  }
  watchArtwork(g)
  const chosen=mark()
  // Docking can push the selected card below the fold even at scroll zero.
  // Keep that card visible so Back can restore its position and focus.
  if(dock&&card&&before>=0&&before<innerHeight&&(scrollY>10||card.getBoundingClientRect().top>=innerHeight)){
   window.scrollBy(0,card.getBoundingClientRect().top-before)
  }else if(dock&&chosen&&scrollY>0){
   const r=chosen.getBoundingClientRect()
   if(r.bottom<0||r.top>innerHeight)chosen.scrollIntoView({block:'center'})
  }
  modal.scrollTop=0
  scalePreview()
  const first=focus?$('.pfSize',modal):$('[data-act=close]',modal)
  if(reading){jump('examples');restoreReading(reading)}
  else if(keepExample)jump('examples')
  else first?.focus({preventScroll:true})
  remember()
 }
 function remember(){
  if(!source||source.id!==history.state?.flowDetail||!showing())return
  const applying=document.activeElement.matches('.pfLaunch [data-act=remix]')
  Object.assign(source,{key,wide,scene,sample,format,top:scrollY,y:modal.scrollTop,applying})
 }
 function open(g,extra,direct=false){
  const same=showing()||!!parent
  if(!same||document.activeElement?.closest('#content [data-act=detail]'))previous.length=0
  if(!same){
   // Forward can reopen a guide while the original results are still mounted.
   // Only the same guide in the same visit inherits its full-page view.
   const returning=source?.id===history.state?.flowDetail&&source?.key===g.key
   wide=direct||!hosted()||!!(returning&&source.wide)
  }
  if(!modal.open)restoring=document.activeElement
  if(document.activeElement?.closest('#content [data-act=detail],#content .rowName')){
   focusCard=document.activeElement
   restoring=focusCard
  }else focusCard=null
  const applied=direct?null:applicationFor(g)
  if(!same||key!==g.key||applied){
   tracing=false
   sample=applied?.example||''
   format=g.key==='cabinet'&&S.case!=='Your content'?'d':parse(q).med[0]||g.best[0]||'w'
   const featured=page==='library'?library.example(g):page==='explore'&&filters.Features==='3D examples'&&example(g)
   scene=applied?.scene||featured?.id||'original'
  }
  parent=null
  key=g.key
  reference=pictures(g)
  embedded=extra
  if(history.state?.flowDetail&&source?.id!==history.state.flowDetail){
   source={id:history.state.flowDetail,root:page,row:!!focusCard?.matches('.rowName')}
  }
  layOut(g,extra)
  if(applied?.example||!applied&&page==='explore'&&filters.Features==='Five examples'&&exampleSet(g.key))jump('examples')
  updateLink()
 }
 function direct(id,example){
  hide()
  page='explore';q='';filters={};section='guides';shuffled=null;limit=32
  draw()
  window.scrollTo(0,0)
  showDetail(id,true)
  if(plate(item(id),example)){
   scene=example
   change()
  }else if(example?.startsWith('example-')&&validExample(example.slice(8))){
   sample=example.slice(8)
   jump('examples')
  }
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
  previewWatch?.disconnect()
  for(const c of $$('.pfCurrent',content))c.classList.remove('pfCurrent')
  if(modal.classList.contains('pfPage'))modal.replaceChildren()
  modal.removeAttribute('aria-label')
  const id=location.hash.split('/')[1]
  if(location.hash.startsWith('#style/')&&parts.textile(id)&&(history.state?.textileReturn||history.state?.gridVisit)){
   history.back()
  }else if(location.hash.startsWith('#style/')&&(page==='explore'||page==='index')&&!paging.atRecord()&&!$('#pictureSearch[open]')){
   history.replaceState({},'','#'+page)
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
  const card=(saved.row&&$('.rowName[data-value="'+saved.key+'"]',content))||
   $('[data-act=detail][data-id="'+saved.key+'"]',content)
  showDetail(saved.key,saved.wide)
  if(card){restoring=card;paging.reconnect(card)}
  scene=saved.scene;sample=saved.sample;format=saved.format
  change()
  window.scrollTo(0,saved.top)
  modal.scrollTop=saved.y
  if(saved.applying)$('.pfLaunch [data-act=remix]',modal)?.focus()
  else visibleExample()?.focus({preventScroll:true})
  remember()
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
  updateLink()
  paintExample()
  const g=item(key)
  $('.pfMedia',modal).innerHTML=artPanel(g)
  watchArtwork(g)
  $('.pfStart',modal).outerHTML=starts(g)
  scalePreview()
  remember()
 }
 function test(id){
  if(!plate(item(key),id))return
  scene=id
  sample=''
  paintExample()
  updateLink()
  $('.pfMedia',modal).innerHTML=artPanel(item(key))
  watchArtwork(item(key))
  $('.pfSwitch [aria-pressed=true]',modal).focus({preventScroll:true})
  remember()
 }
 function view(id){
  sample='';scene=id;change()
  $('.pfThumb[aria-pressed=true]',modal).focus({preventScroll:true})
 }
 function selectFormat(id){
  sample='';format=id;scene='preview';change()
  const chosen=$('.pfFormats [aria-pressed=true]',modal)
  chosen.focus({preventScroll:true})
  const media=$('.pfMedia',modal).getBoundingClientRect()
  const button=chosen.getBoundingClientRect()
  const top=$('.pfBar',modal).getBoundingClientRect().bottom+8
  const bottom=Math.min(innerHeight,modal.getBoundingClientRect().bottom)-8
  // Reveal as much of the preview as fits without losing the focused control.
  const offset=Math.min(0,media.top-top)
  modal.scrollTop+=Math.min(button.top-top,Math.max(button.bottom-bottom,offset))
  remember()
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
  const v=plate(g,scene)
  const title=scene==='plate'?'Henry Bradbury · Cleveland Museum of Art · CC0':v?study(g).subject+' · '+v[1]:shot?shot[1]+' · Original concept':mediumNames[format]+' · '+startCase()
  current=null
  show(title,'<div class="pfZoomed">'+(v?stage(studyImage(g,v)):shot?shot[2]:preview(g))+'</div>','wide pfLightbox')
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
  previous.push({key,format,scene,sample,y:modal.scrollTop})
  if(previous.length>20)previous.shift()
  showDetail(id)
 }
 function previousStyle(){
  const last=previous.pop(),from=key
  if(!last)return
  showDetail(last.key)
  format=last.format;scene=last.scene;sample=last.sample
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
   if(id==='related'||id==='play'||id==='examples')loadPreviews(section)
   modal.scrollTop+=section.getBoundingClientRect().top-$('.pfBar',modal).offsetHeight
   if(id==='examples'){
    chooseExample(sample||'anchor')
    $('.pfExampleChoices [aria-pressed=true]',section).focus()
    return
   }
   section.tabIndex=-1
   section.focus({preventScroll:true})
  }
 }
 function syncDock(){
  if(printView||!showing()||!canDock()||matchMedia('print').matches)return
  if(screen.matches!==!!$('.pfSize',modal))layOut(item(key),embedded)
 }
 screen.addEventListener('change',syncDock)
 window.addEventListener('keydown',ev=>{
  if(ev.key==='Escape'&&split()&&!ev.defaultPrevented&&!$('#pictureSearch[open]'))hide()
 })
 return {open,direct,showing,split,fragment,example,closed,compare,child,leave,restore,
  scenario:id=>showing()&&id===key?startCase():null,
  medium:id=>showing()&&id===key?format:null,
  launch(){
   const applied=item(key).name+' applied · '+mediumNames[format]
   S.case=startCase();S.medium=format;setMix(getMix(key))
   const heading=$('.title h1',content)
   if(!heading)return
   heading.tabIndex=-1
   heading.setAttribute('aria-description',applied)
   heading.focus({preventScroll:true})
  },
  actions:{pfStudy:mode=>showStudy(mode),pfRegion:id=>showStudy('details',Number(id)),pfRetryImage:retryPicture,pfPattern:revealPattern,pfRetry(){const b=$('.pfExampleChoices [aria-pressed=true]',modal);b?.focus();paintExample()},pfExample:chooseExample,pfExampleCopy(){chooseExample(sample||'anchor');actions.share(key)},
   pfTrace:flipTrace,pfTest:test,pfRelated:related,pfPrevious:previousStyle,pfView:view,pfFormat:selectFormat,pfZoom:zoom,pfReturn:back,pfSize:size,pfJump:jump}}
})()
