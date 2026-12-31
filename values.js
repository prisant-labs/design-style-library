/* A drawing lesson in three tones. The museum reproduction and the original
   interpretation have identical bounds. Brushes are kept in this tab only. */
const valueStudio=(()=>{
 const list=guides.filter(g=>g.values)
 const drafts=new Map()
 const stages=['study','overlay','paint']
 const labels=['Dark','Middle','Light']
 let isolate,against
 let guide,work,art,mode,step,gray,soft,grid,trace,board,pointer,tip,split,brush,tone
 const pick=(action,title,cls='',value='',attrs='')=>'<button type="button" class="'+cls+'" data-va="'+action+'" data-val="'+e(value)+'" '+attrs+'>'+title+'</button>'
 const selected=on=>'aria-pressed="'+!!on+'"'
 const pressed=(b,on)=>b.setAttribute('aria-pressed',String(on))
 const source=()=>'<img src="'+work.image+'" alt="'+e(work.name+' · '+guide.look)+'">'
 const byline=()=>[work.artist,work.date].filter(Boolean).join(' · ')
 const palette=()=>gray?art.colors.map(hex=>{
  const [r,g,b]=rgb(hex)
  return '#'+Math.round(.299*r+.587*g+.114*b).toString(16).padStart(2,'0').repeat(3)
 }):art.colors
 function invite(key){
  const g=list.find(a=>a.art.work===key)
  return g&&page!=='values'?route('values/'+g.key,'Paint in Value studio '+icon('arrow'),'drawerLink'):''
 }
 function read(path){
  const [,key,view,n,tint]=path.split('/')
  guide=list.find(g=>g.key===key)||list[0]
  art=guide.values;work=item(guide.art.work)
  mode=stages.includes(view)?view:'study'
  step=/^[123]$/.test(n)?Number(n):3
  gray=tint==='gray';soft=grid=false;isolate=null;against=false
  if(!drafts.has(guide.key))drafts.set(guide.key,{past:[],future:[]})
  board=drafts.get(guide.key)
  tone=art.ground===0?1:0
  trace=!board.past.length;brush=9;split=50
  tip=[art.size[0]/2,art.size[1]/2]
  pointer=null
 }
 const address=()=> '#values/'+guide.key+'/'+mode+'/'+step+(gray?'/gray':'')
 function updateLink(){
  if(location.hash!==address())history.replaceState({},'',address())
 }
 // Stored layers are the drawing source. Neither the display nor the export
 // needs to read pixels from a local image, which also keeps file URLs usable.
 const rect=color=>'<rect width="100%" height="100%" fill="'+color+'"/>'
 function study(layers,paints,portable=false){
  return rect(paints[art.ground])+html(art.layers.slice(0,layers),(layer,i)=>
   '<g '+(portable?'id':'data-layer')+'="pass-'+(i+1)+'"><title>'+e(layer.title)+'</title>'+
   html(layer.paths,([t,d])=>'<path fill="'+paints[t]+'" fill-rule="evenodd" d="'+d+'"/>')+'</g>')
 }
 function visibleMarks(){
  const index=board.past.findLastIndex(s=>s.base!==undefined)
  return index>=0?board.past.slice(index):board.past
 }
 const points=ps=>ps.map(pair=>pair.join(',')).join(' ')
 function stroke(mark,paints){
  const {dots,width,ink}=mark
  if(dots.length===1)return '<circle cx="'+dots[0][0]+'" cy="'+dots[0][1]+'" r="'+width/2+'" fill="'+paints[ink]+'"/>'
  return '<polyline fill="none" stroke="'+paints[ink]+'" stroke-width="'+width+'" stroke-linecap="round" stroke-linejoin="round" points="'+points(dots)+'"/>'
 }
 function sketch(paints,portable){
  const marks=visibleMarks()
  return study(marks[0]?.base||0,paints,portable)+'<g '+(portable?'id':'data-layer')+'="brush">'+html(marks.filter(s=>s.dots),s=>stroke(s,paints))+'</g>'
 }
 const hasWork=()=>visibleMarks().some(s=>s.dots||s.base)
 function picture(paint,portable=false){
  const [w,h]=art.size
  const label=guide.name+' · '+(paint?'Practice sketch':'Value study '+step+' of 3')
  const body=paint?sketch(palette(),portable):study(step,palette(),portable)
  return drawing(label,w,h,body,paint,portable)
 }
 function drawing(label,w,h,body,paint,portable){
  const reference=work.name+' · '+byline()+' · Cleveland Museum of Art · CC0 · '+work.url
  const credit='Original three-tone interpretation by Forma contributors. Source image and metadata from the Cleveland Museum of Art. The museum did not produce this study.'
  const meta=portable?'<metadata>'+e(credit+'\n'+(paint?'Any added brush marks belong to the sketch.\n':'')+'Design Style Library study drawings\n'+LIBRARY.diagramLicense)+'</metadata>':''
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" role="img" aria-label="'+e(label)+'">'+
   '<title>'+e(label)+'</title><desc>'+e(reference)+'</desc>'+meta+body+'</svg>'
 }
 function headerRow(){
  const thumbs=html(list,g=>pick('pick',thumb(g),'',g.key,selected(guide===g)+' title="'+e(g.name)+'" aria-label="'+e(g.name)+'"'))
  return '<div class="vaTop"><div><small>Value studio &nbsp; / &nbsp; 0'+(list.indexOf(guide)+1)+' of 06</small>'+
   '<h1>'+e(guide.name)+'</h1><p>'+e(art.prompt)+'</p></div><div class="vaThumbs" role="group" aria-label="Choose a work">'+thumbs+'</div></div>'
 }
 function tools(){
  const buttons=html(stages,(m,i)=>pick('mode',[icon('compare')+' Study',icon('mix')+' Overlay',icon('edit')+' Paint'][i],'',m,selected(mode===m)))
  return '<div class="vaBar"><div class="vaTabs" role="group" aria-label="Studio view">'+buttons+'</div>'+
   '<div class="vaViews">'+pick('gray','Grayscale','','',selected(gray))+pick('soft','Squint','','',selected(soft)+' title="Blur the museum image to soften small details"')+
   pick('grid',icon('grid')+' Grid','','',selected(grid))+'</div>'+
   '<div class="vaFiles">'+pick('sheet','Worksheet','outline')+pick('export',icon('download')+' Export','black')+'</div></div>'
 }
 function brushes(){
  const swatches=html(labels,(label,i)=>pick('color','<i></i>'+label,'',i,selected(i===tone)+' title="'+label+' ('+(i+1)+')"'))
  return '<div class="vaBrushes"><div class="vaSwatches" aria-label="Brush tone" role="group">'+swatches+'</div>'+
   '<label>Size <input id="vaSize" type="range" min="1" max="28" value="'+brush+'"><output for="vaSize">'+brush+'%</output></label>'+
   '<div class="vaBrushTools">'+pick('trace','Trace','','',selected(trace)+' title="Show a faint museum image over your sketch"')+
   pick('undo','Undo')+pick('redo','Redo')+pick('clear','Clear')+'</div></div>'
 }
 // Estimate area on a small offscreen version of the drawing. Use separate RGB
 // channels so softened edges cannot introduce an extra middle tone.
 function distribution(paint=mode==='paint'){
  const marks=paint?visibleMarks():[]
  const count=paint?marks[0]?.base||0:step
  const cv=document.createElement('canvas')
  const [w,h]=art.size,scale=180/Math.max(w,h)
  cv.width=Math.round(w*scale);cv.height=Math.round(h*scale)
  const ctx=cv.getContext('2d')
  const shades=['#f00','#0f0','#00f']
  ctx.scale(cv.width/w,cv.height/h)
  ctx.fillStyle=shades[art.ground];ctx.fillRect(0,0,w,h)
  for(const layer of art.layers.slice(0,count)){
   for(const [i,d] of layer.paths){
    ctx.fillStyle=shades[i];ctx.fill(new Path2D(d),'evenodd')
   }
  }
  ctx.lineCap=ctx.lineJoin='round'
  for(const mark of marks){
   if(!mark.dots)continue
   ctx.lineWidth=mark.width
   ctx.strokeStyle=shades[mark.ink]
   ctx.beginPath();ctx.moveTo(...mark.dots[0])
   for(const pt of mark.dots)ctx.lineTo(...pt)
   ctx.stroke()
  }
  const pixels=ctx.getImageData(0,0,cv.width,cv.height).data
  const totals=[0,0,0]
  for(let i=0;i<pixels.length;i+=4){
   for(let k=0;k<3;k++)totals[k]+=pixels[i+k]/255
  }
  const sum=totals.reduce((total,t)=>total+t,0)
  const share=totals.map(t=>t*100/sum)
  const round=share.map(n=>Math.floor(n))
  const order=[0,1,2].sort((i,j)=>(share[j]-round[j])-(share[i]-round[i]))
  for(let i=100-round[0]-round[1]-round[2];i>0;i--)round[order[i-1]]++
  return round
 }
 function meter(){
  const totals=distribution()
  const paints=palette()
  for(const [i,b] of $$('.vaMeter button').entries()){
   $('i',b).style.background=paints[i]
   $('span',b).textContent=totals[i]+'%'
   b.title=labels[i]+' · about '+totals[i]+'% of '+(mode==='paint'?'your paper. Choose this brush.':'the study. Toggle to isolate.')
   b.setAttribute('aria-label',b.title)
   pressed(b,mode==='paint'?tone===i:isolate===i)
  }
  if(isolate!==null&&mode!=='paint'){
   const ink=paints[isolate],other=isolate===0?'#e8e6df':'#252526'
   const mask=paints.map((p,i)=>i===isolate?ink:other)
   $('#vaArt svg').innerHTML=study(step,mask)
  }
 }
 function frameDesk(){
  const area=$('.vaMount').getBoundingClientRect()
  const top=$('.vaBar').getBoundingClientRect().top
  if(top<0||area.bottom>innerHeight)window.scrollBy(0,top-4)
 }
 function mount(){
  const over=mode==='overlay',paint=mode==='paint'
  const [width,height]=art.size
  const compare=over&&hasWork()?pick('against',against?'Compare museum work':'Compare my sketch','vaAgainst','',selected(against)):''
  const meter='<div class="vaMeter" role="group" aria-label="Estimated areas in the drawing">'+
   html(labels,(l,i)=>pick('meter','<i></i>'+l+' <span></span>','',i))+'</div>'
  const display=over?
   '<div class="vaWindow">'+(against?picture(true):source())+'<div id="vaArt"></div><i class="vaLine"><b>↔</b></i>'+
    '<input id="vaWipe" type="range" min="0" max="100" aria-label="Reveal museum image" value="'+split+'"></div>':
   '<div class="vaWindow vaSource">'+source()+'</div><div class="vaWindow vaAnswer"><div id="vaArt"></div>'+
    (paint?'<div id="vaGhost">'+source()+'</div><div id="vaPaper" role="application" tabindex="0" aria-label="Paint a sketch" aria-describedby="vaKeys"><i></i></div>':'')+'</div>'
  return '<div class="vaMount'+(width/height<1.12?' vaTall':'')+'" style="--vaRatio:'+width/height+'"><div class="vaTitles"><span>'+(against?'Your sketch':'Museum work')+'</span>'+meter+'<span>'+
   (paint?'Your sketch':'Three values')+'</span></div><div class="vaPics">'+display+'</div>'+compare+'</div>'
 }
 function instruction(){
  if(mode==='paint')return '<div class="vaPractice"><div><h3>Try three tones</h3><p>'+e(guide.exercise)+'</p>'+
   '<small id="vaKeys">Trace shows a faint reference. Turn it off to see your marks alone. On the canvas use 1–3 for tones, arrows to move and Space to paint. Hold Shift to draw a line with the arrows.</small></div>'+
   '<div>'+pick('review','Overlay my sketch '+icon('arrow'),'black')+pick('base','Start from the study','outline')+'<small>Undo restores your drawing. Sketches stay in this tab until reload.</small></div></div>'
  return '<div class="vaPasses" role="group" aria-label="Build the study">'+html(art.layers,(pass,i)=>
   pick('pass','<span><b>0'+(i+1)+'</b>'+e(pass.title)+'</span><span>'+e(pass.note)+'</span>','',i+1,selected(step===i+1)))+'</div>'
 }
 function detail(){
  return '<div class="vaCredit"><div>'+external(work.url,work.name)+'<small>'+e(byline())+' · Cleveland Museum of Art · CC0</small></div>'+
   '<div><small>Our study · Approximate areas of each tone</small>'+btn('detail','Open guide '+icon('arrow'),'text',guide.key)+'</div></div>'
 }
 function refresh(){
  const section=$('.vaStudio')
  section.classList.toggle('vaGray',gray)
  section.classList.toggle('vaSoft',soft)
  section.classList.toggle('vaGrid',grid)
  section.classList.toggle('vaTrace',trace)
  $('#vaArt').innerHTML=picture(mode==='paint')
  if(mode==='overlay'&&against)$('.vaWindow > svg').outerHTML=picture(true)
  for(const b of $$('[data-va=pass]'))pressed(b,+b.dataset.val===step)
  for(const b of $$('.vaViews button'))pressed(b,{gray,soft,grid}[b.dataset.va])
  meter()
  if(mode==='paint')syncBrush()
  if(mode==='overlay')wipe()
  updateLink()
 }
 function render(){
  content.innerHTML='<section class="vaStudio" data-mode="'+mode+'">'+headerRow()+tools()+(mode==='paint'?brushes():'')+
   mount()+instruction()+detail()+'</section>'
  refresh()
  if(mode==='paint')attach()
  if(mode==='overlay')$('#vaWipe').oninput=ev=>{split=+ev.target.value;wipe()}
 }
 function wipe(){
  $('.vaMount').style.setProperty('--reveal',split+'%')
  const left=against?'your sketch':'museum image'
  $('#vaWipe').setAttribute('aria-label','Reveal '+left)
  $('#vaWipe').setAttribute('aria-valuetext',split+'% '+left+', '+(100-split)+'% study')
 }
 function open(path,navigate=false){
  const again=!!$('.vaStudio')
  hide();read(path)
  page='values';queue=list
  if(navigate&&location.hash!==address())history.pushState({},'',address())
  document.body.dataset.view=''
  document.title=guide.name+' · Value studio · '+siteName
  header();render()
  if(again){$('[data-va=pick][aria-pressed=true]').focus({preventScroll:true});if(mode==='paint')frameDesk()}
  else window.scrollTo(0,0)
 }
 // Keep a reset or a new starting paper as a single undoable operation.
 function put(mark){
  board.past.push(mark)
  board.future=[]
  refresh()
 }
 function travel(forward=false){
  const [a,b]=forward?[board.future,board.past]:[board.past,board.future]
  if(!a.length)return
  b.push(a.pop());refresh()
 }
 const diameter=()=>Math.max(1,Math.round(Math.min(...art.size)*brush/100))
 function moveTip(){
  const cursor=$('#vaPaper i')
  const [w,h]=art.size
  Object.assign(cursor.style,{left:tip[0]/w*100+'%',top:tip[1]/h*100+'%',width:diameter()/w*100+'%',background:palette()[tone]})
 }
 function syncBrush(){
  const paints=palette()
  for(const b of $$('[data-va=color]')){
   pressed(b,+b.dataset.val===tone)
   $('i',b).style.background=paints[+b.dataset.val]
  }
  $('[data-va=undo]').disabled=!board.past.length
  $('[data-va=redo]').disabled=!board.future.length
  $('[data-va=clear]').disabled=!hasWork()
  $('[data-va=review]').disabled=!hasWork()
  pressed($('[data-va=trace]'),trace)
  for(const b of $$('.vaMeter button'))pressed(b,+b.dataset.val===tone)
  moveTip()
 }
 function attach(){
  const paper=$('#vaPaper')
  const limit=(a,n)=>Math.max(0,Math.min(Math.round(n),a))
  const bounded=(x,y)=>[limit(art.size[0],x),limit(art.size[1],y)]
  const local=ev=>{
   const r=paper.getBoundingClientRect()
   return bounded((ev.clientX-r.left)/r.width*art.size[0],(ev.clientY-r.top)/r.height*art.size[1])
  }
  const mark=dots=>({ink:tone,width:diameter(),dots})
  $('#vaSize').oninput=ev=>{
   brush=+ev.target.value
   $('.vaBrushes output').textContent=brush+'%'
   moveTip()
  }
  function move(ev){
   if(pointer&&pointer.id!==ev.pointerId)return
   tip=local(ev);moveTip()
   if(!pointer)return
   const dots=pointer.mark.dots
   if(dots.at(-1).every((v,k)=>v===tip[k]))return
   dots.push(tip)
   // Only the active path changes while a stroke is under the pointer.
   pointer.preview.insertAdjacentHTML('beforeend',stroke({...pointer.mark,dots:dots.slice(-2)},palette()))
  }
  paper.onpointerdown=ev=>{
   if(ev.button!==0||pointer)return
   ev.preventDefault()
   paper.focus({preventScroll:true})
   paper.setPointerCapture(ev.pointerId)
   tip=local(ev);moveTip()
   const preview=document.createElementNS('http://www.w3.org/2000/svg','g')
   $('#vaArt svg').append(preview)
   pointer={id:ev.pointerId,mark:mark([tip]),preview}
   preview.innerHTML=stroke(pointer.mark,palette())
  }
  paper.onpointermove=move
  paper.onpointerup=ev=>{
   if(ev.pointerId!==pointer?.id)return
   move(ev)
   const done=pointer.mark
   pointer=null
   put(done)
  }
  paper.onlostpointercapture=ev=>{
   if(pointer?.id===ev.pointerId){pointer.preview.remove();pointer=null}
  }
  paper.onkeydown=ev=>{
   if(pointer||ev.altKey||ev.metaKey||ev.ctrlKey)return
   const arrows={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}
   if(Object.hasOwn(arrows,ev.key)){
    const [x,y]=arrows[ev.key],before=tip,by=Math.max(1,Math.round(diameter()/4))
    tip=bounded(tip[0]+x*by,tip[1]+y*by)
    if(ev.shiftKey)put(mark([before,tip]))
    else moveTip()
   }else if(ev.key===' '||ev.key==='Enter')put(mark([tip]))
   else if(/^[123]$/.test(ev.key)){tone=+ev.key-1;syncBrush()}
   else return
   ev.preventDefault();ev.stopPropagation()
  }
  $('.vaStudio').onkeydown=ev=>{
   if(!pointer&&(ev.metaKey||ev.ctrlKey)&&ev.key.toLowerCase()==='z'){
    ev.preventDefault();ev.stopPropagation()
    travel(ev.shiftKey)
   }
  }
 }
 function worksheet(){
  current=null
  const [w,h]=art.size
  const prompt='<div class="vaExercise"><small>Value studio &nbsp; / &nbsp; Design Style Library</small><h2>'+e(guide.name)+'</h2>'+
   '<p>'+e(guide.exercise)+'</p></div>'
  const note='<ol>'+html(art.layers,l=>'<li><strong>'+e(l.title)+'.</strong> '+e(l.note)+'</li>')+'</ol>'
  const reference='<div class="vaPrintSource">'+source()+'<div>'+external(work.url,work.name)+
   '<small>'+e(byline())+'</small><small>Cleveland Museum of Art · CC0 · '+e(work.accession)+'</small></div></div>'
  const frames=html(['First attempt','Try again'],label=>'<div><div class="vaBlank"></div><small>'+label+'</small></div>')
  const shapes=study(3,palette())
  const answer='<svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="Completed study">'+shapes+'</svg>'
  show('Practice sheet','<section class="vaSheet" style="--vaRatio:'+w/h+'">'+prompt+reference+
   '<div class="vaPrintFrames">'+frames+'</div><div class="vaFold">Fold this study under while you draw</div>'+
   '<div class="vaKey"><div>'+answer+'<small>One interpretation</small></div>'+note+'</div></section>',
   'vaPrint',btn('print','Print sheet','black'))
 }
 // Both studies use the same coordinate system. Nested viewports clip brush
 // marks at the paper edge and keep the two ground rectangles independent.
 function comparison(){
  const [w,h]=art.size
  const paper=680,high=Math.round(paper*h/w),foot=high+220
  const ink=palette()
  const text=(x,y,size,line,style='')=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" '+style+'>'+e(line)+'</text>'
  const panels=html([true,false],(paint,i)=>{
   const areas=distribution(paint)
   let x=0
   const bars=html(areas,(value,j)=>{
    const length=paper*value/100
    const block='<rect x="'+x+'" y="'+(high+14)+'" width="'+length+'" height="20" fill="'+ink[j]+'"/>'
    x+=length
    return block+text(j*225,high+70,22,labels[j]+' '+value+'%')
   })
   return '<g id="'+(paint?'sketch':'study')+'" transform="translate('+(i?764:56)+' 192)">'+
    text(0,-18,27,paint?'Your sketch':'Our study · Pass '+step+' of 3','font-weight="bold"')+
    '<svg width="'+paper+'" height="'+high+'" viewBox="0 0 '+w+' '+h+'" overflow="hidden">'+
    (paint?sketch(ink):study(step,ink))+'</svg>'+bars+'</g>'
  })
  const body='<g font-family="Arial, sans-serif" fill="#211f1a">'+rect('#f6f3eb')+
   text(56,52,21,'DESIGN STYLE LIBRARY    /    VALUE STUDIO','fill="#a23a19" letter-spacing="3"')+
   text(56,114,52,guide.name,'font-family="Georgia,serif"')+
   text(1444,108,22,'Estimated tone areas','text-anchor="end"')+panels+
   '<path d="M56 '+(foot+76)+'h1388" stroke="#aba598"/>'+
   text(56,foot+118,25,'After '+work.name)+text(56,foot+154,22,byline()+' · Cleveland Museum of Art · CC0')+
   text(56,foot+190,22,work.url)+'</g>'
  return drawing(guide.name+' · Your sketch and our study',1500,foot+232,body,true,true)
 }
 async function save(kind,svg,name){
  if(kind==='svg'){download(name+'.svg',svg,'image/svg+xml');return}
  const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}))
  try{
   const image=new Image()
   image.src=url
   await image.decode()
   const cv=document.createElement('canvas')
   const scale=2400/Math.max(image.width,image.height)
   cv.width=Math.round(image.width*scale)
   cv.height=Math.round(image.height*scale)
   cv.getContext('2d').drawImage(image,0,0,cv.width,cv.height)
   const blob=await new Promise(resolve=>cv.toBlob(resolve,'image/png'))
   if(!blob)throw Error()
   download(name+'.png',blob,'image/png')
  }catch{toast('PNG unavailable. Try the SVG instead.')}
  finally{URL.revokeObjectURL(url)}
 }
 function menu(){
  current=null
  const choices=hasWork()?[['sketch','Your sketch'],['study','Study'],['pair','Side by side']]:[]
  const tabs=choices.length?'<div class="vaTargets" role="group" aria-label="What to export">'+
   html(choices,([id,title])=>pick('target',title,'',id))+'</div>':''
  const info='After '+work.name+' · Cleveland Museum of Art · CC0'
  show('Export drawing','<div class="vaExport">'+tabs+
   '<div class="vaProof"></div><p role="status"></p><div class="line">'+
   pick('save',icon('download')+' Editable SVG','black','svg')+pick('save','PNG · 2400 px','outline','png')+
   '</div><small>'+e(info)+'</small></div>','vaExportDialog')
  // One snapshot supplies both the preview and the two file encoders.
  const panel=$('.vaExport',modal)
  function choose(id){
   for(const b of $$('[data-va=target]',panel))pressed(b,b.dataset.val===id)
   const pair=id==='pair',paint=id==='sketch'
   const svg=pair?comparison():picture(paint,true)
   const name='design-style-library-'+guide.key+(pair?'-comparison-'+step:paint?'-sketch':'-pass-'+step)
   $('.vaProof',panel).innerHTML=svg
   $('p',panel).textContent=pair?'Your sketch beside pass '+step+' of the study, with estimated areas for each tone and the museum source.':
    paint?'Your sketch and any starting shapes. The grid and tracing image stay out of the file.':
    'The study through pass '+step+' of 3, with every tone visible. Each pass has its own group in the SVG.'
   for(const b of $$('[data-va=save]',panel))b.onclick=()=>save(b.dataset.val,svg,name)
  }
  for(const b of $$('[data-va=target]',panel))b.onclick=()=>choose(b.dataset.val)
  choose(mode==='paint'||against?'sketch':'study')
 }
 document.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-va]')
  if(!b||page!=='values'||pointer)return
  const value=b.dataset.val
  switch(b.dataset.va){
   case 'pick':
    if(value!==guide.key)open('values/'+value+'/'+mode+'/3'+(gray?'/gray':''),true)
    break
   case 'mode':
    if(mode!==value){
     mode=value;isolate=null;against=false;render()
     frameDesk()
     $('[data-va=mode][aria-pressed=true]').focus({preventScroll:true})
    }
    break
   case 'pass':step=+value;isolate=null;refresh();break
   case 'meter':
    if(mode==='paint'){tone=+value;syncBrush()}
    else{isolate=isolate===+value?null:+value;refresh()}
    break
   case 'review':
    mode='overlay';against=true;split=50;isolate=null;render()
    frameDesk();$('#vaWipe').focus({preventScroll:true})
    break
   case 'against':
    against=!against;render()
    $('.vaAgainst').focus({preventScroll:true})
    break
   case 'grid':grid=!grid;refresh();break
   case 'gray':gray=!gray;refresh();break
   case 'soft':soft=!soft;refresh();break
   case 'trace':trace=!trace;refresh();break
   case 'color':tone=+value;syncBrush();break
   case 'undo':travel();break
   case 'redo':travel(true);break
   case 'base':trace=false;put({base:step});frameDesk();toast('Study added. Undo to go back.');break
   case 'clear':put({base:0});break
   case 'sheet':worksheet();break
   case 'export':
    if(mode==='paint'&&!hasWork())toast('Make a mark or start from the study first.')
    else menu()
    break

  }
 })
 return {open,invite}
})()
