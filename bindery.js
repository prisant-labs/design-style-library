/* A notebook jacket at actual size. All drawing units are millimeters.
   Only the selected paper key travels in a link. Preview and export use
   the same crop, hinge positions and label, even without a server. */
const bindery=(()=>{
 const papers=guides.filter(g=>g.bindery)
 const defaults={title:'River Studies',line:'FIELD NOTES   /   01',label:'cream',level:'high',size:'a6',stock:'a4',spine:4,scale:100,slide:0,width:96,height:145}
 const settings={...defaults}
 const sides={front:'Front',back:'Back',shelf:'Shelf',flat:'Layout',swatches:'Swatches'}
 const formats={a4:[297,210],letter:[279.4,215.9]}
 const books={a6:[105,148],pocket:[88.9,139.7],passport:[88,125]}
 const n=x=>Math.round(x*100)/100
 let paper=papers[0],side='front'
 function measure(s){
  const [w,h]=formats[s.stock]
  const [width,height]=books[s.size]||[s.width,s.height]
  const trim=n(w-26),flap=n((trim-2*width-s.spine)/2)
  return {w,h,width,height,trim,flap,front:n(flap+width+s.spine)}
 }
 const image=(g,x,y,w,h)=>'<svg x="'+n(x)+'" y="'+n(y)+'" width="'+n(w)+'" height="'+n(h)+'" viewBox="0 0 900 600" preserveAspectRatio="xMidYMid slice" overflow="hidden"><image data-paper="'+g.key+'" width="900" height="600" href="'+g.art.vector+'"/></svg>'
 const rect=(x,y,w,h,fill,more='')=>'<rect x="'+n(x)+'" y="'+n(y)+'" width="'+n(w)+'" height="'+n(h)+'" fill="'+fill+'" '+more+'/>'
 const move=(x,y,body)=>'<g transform="translate('+n(x)+' '+n(y)+')">'+body+'</g>'
 const mark=(d,weight=.18)=>'<path d="'+d+'" fill="none" stroke="#211f1d" stroke-width="'+weight+'"/>'
 const xml=str=>e(str.replace(/[\u0000-\u001f\u007f\ufffe\uffff]/g,' '))
 const pen=document.createElement('canvas').getContext('2d')
 function type(value,x,y,em,width,font='Arial, sans-serif',color='#25231c',italics=false){
  if(!value)return ''
  const style=italics?'italic':'normal'
  pen.font=style+' 100px '+font
  const size=n(Math.min(em,100*width/Math.max(1,pen.measureText(value).width)))
  return '<text text-anchor="middle" x="'+n(x)+'" y="'+n(y)+'" font-style="'+style+'" font-family="'+font+'" font-size="'+size+'" fill="'+color+'">'+xml(value)+'</text>'
 }
 function nameplate(s,g,d){
  if(s.label==='none')return ''
  const inverse=s.label==='ink',cream='#fff4d7'
  const dark=g.key==='dutch-gilt'?g.palette[0]:g.key==='combed-paste'||g.key==='nonpareil'?g.palette[0]:g.palette[1]
  const [fg,bg]=inverse?[cream,dark]:[dark,cream]
  const width=d.width*.77,height=Math.min(41,d.height*.38)
  const x=d.front+(d.width-width)/2,y=(d.height-height)*({high:.18,middle:.5,low:.82})[s.level]
  const title=s.title.trim(),cap=s.line.trim()
  const words=title.split(/\s+/)
  let lines=[title]
  if(title.length>15&&words.length>1){
   let best=1
   for(let i=2;i<words.length;i++){
    if(Math.abs(words.slice(0,i).join(' ').length-title.length/2)<Math.abs(words.slice(0,best).join(' ').length-title.length/2))best=i
   }
   lines=[words.slice(0,best).join(' '),words.slice(best).join(' ')]
  }
  const mid=width/2,center=height*(cap ? .436 : .56)
  const label=rect(0,0,width,height,bg)+rect(1.6,1.6,width-3.2,height-3.2,'none','stroke="'+fg+'" stroke-width=".38"')+
   rect(2.35,2.35,width-4.7,height-4.7,'none','stroke="'+fg+'" stroke-width=".14"')+
   move(mid,6.2,'<path d="M-1.6 0Q0 0 0-1.8Q0 0 1.6 0Q0 0 0 1.8Q0 0-1.6 0" fill="'+fg+'"/>')+
   html(lines,(l,i)=>type(l,mid,center+(i-(lines.length-1)*.5)*7.2+2,lines.length>1?6.5:8.7,width-12,'Georgia, serif',fg,true))+
   type(cap,mid,height-7,2.9,width-13,'Georgia, serif',fg)
  return move(x,y,label)
 }
 function artwork(s,g,d){
  const w=d.trim*s.scale/100,h=d.height*s.scale/100
  return '<svg width="'+d.trim+'" height="'+d.height+'" overflow="hidden">'+
   image(g,(d.trim-w)*(.5+s.slide/200),(d.height-h)/2,w,h)+nameplate(s,g,d)+'</svg>'
 }
 function makeSheet(d,title,body){
  return '<svg xmlns="http://www.w3.org/2000/svg" role="img" width="'+d.w+'mm" height="'+d.h+'mm" viewBox="0 0 '+d.w+' '+d.h+'"><title>'+xml(title)+'</title>'+rect(0,0,d.w,d.h,'#fff')+body+'</svg>'
 }
 function jacket(s,g,d){
  const left=13,top=n((d.h-d.height)/2),base=n(d.h-top)
  const ticks=[left+d.flap,d.w/2-s.spine/2,...(s.spine?[d.w/2+s.spine/2]:[]),d.w-left-d.flap]
  const guides=html(ticks,x=>mark('M'+n(x)+' '+(top-4.5)+'v3.8M'+n(x)+' '+(base+.7)+'v3.8',.3))+
   html([top,base],y=>mark('M8 '+y+'h4M'+n(d.w-12)+' '+y+'h4'))+
   html([left,d.w-left],x=>mark('M'+n(x)+' '+(top-4)+'v3M'+n(x)+' '+(base+1)+'v3'))
  const gauge=move(d.w-38,n(d.h-11),mark('M0 -1V1M0 0H20M20 -1V1',.22)+type('20 mm',10,3.8,2.6,18))
  return makeSheet(d,g.name+' · Notebook jacket',move(left,top,artwork(s,g,d))+guides+gauge+
   type('DESIGN STYLE LIBRARY    /    '+g.name+'    •    '+d.width+' × '+d.height+' mm    /    '+s.spine+' mm spine',d.w/2,top-6.2,2.9,d.w-32)+
   type('Score at the inner ticks before trimming to the four corners. Fold both flaps inward.',d.w/2,base+7.5,2.7,d.w-100))
 }
 function swatches(d){
  const width=(d.w-36)/3,height=(d.h-34)/2
  return makeSheet(d,'Design Style Library · Six decorated papers',html(papers,(g,i)=>{
   const chips=html(g.palette,(color,j)=>rect(width-28+6*j,height-9.8,6,5.8,color))
   return move(12+(i%3)*(width+6),14+Math.floor(i/3)*(height+6),
    image(g,0,0,width,height-14)+rect(0,0,width,height,'none','stroke="#968978" stroke-width=".15"')+
    type(pad(i)+'   '+g.name,(width-28)/2,height-5.8,3.6,width-35,'Georgia, serif')+chips)
  })+type('DESIGN STYLE LIBRARY     /     DECORATED PAPERS     •     Six original studies',d.w/2,9.5,3,180))
 }

 function draw(){
  const s=settings,d=measure(s),samples=side==='swatches'
  const sheet=samples?swatches(d):jacket(s,paper,d)
  const desk=$('#bdStage')
  desk.dataset.side=side
  const x=side==='back'?d.flap:d.front
  const mock=g=>'<div class="bdBlock" style="--shape:'+d.width+'/'+d.height+';--thick:'+(2+s.spine*.62)+'px">'+
    '<div class="bdLeaves"></div><div class="bdCover"><svg role="img" viewBox="'+x+' 0 '+d.width+' '+d.height+'"><title>'+e(g.name)+' · '+sides[side]+'</title>'+artwork(s,g,d)+'</svg></div></div>'
  desk.innerHTML=side==='shelf'?'<div class="bdShelf">'+html(papers,g=>
   btn('bdChoose',mock(g),'',g.key,'Choose '+g.name))+'</div>':samples||side==='flat'?sheet:mock(paper)
  const printable=$('#bdPrint')
  printable.className=s.stock
  printable.innerHTML=sheet
  for(const b of $$('.bdModes button'))b.setAttribute('aria-pressed',String(b.dataset.id===side))
  for(const b of $$('.bdPick'))b.setAttribute('aria-pressed',String(!samples&&b.dataset.id===paper.key))
  $('#bdMini').innerHTML=samples?'':'<svg viewBox="'+d.front+' 0 '+d.width+' '+d.height+'" aria-hidden="true">'+artwork(s,paper,d)+'</svg><span>Front cover<br><b>Full preview ↑</b></span>'
  $('#bdLegend').textContent=side==='shelf'?'Choose a cover · Current sheet uses '+paper.name:samples?'Six paper samples · Cut around each card':d.width+' × '+d.height+' mm   /   '+s.spine+' mm spine   /   '+d.flap+' mm flaps'
  $('#bdTip').textContent=samples?'Compare the prints at the same scale. Cut out the cards to try their colors beside a fabric or finish.':paper.bindery.tip
  $('#bdHeading').textContent=samples?'Swatch sheet':paper.name
  $('.bdMiniDesk').hidden=samples
  $('#bdOther').hidden=samples
  $('#bdSettings').hidden=samples
  $('#bdNotes').hidden=samples
  $('#bdSampleNote').hidden=!samples
  $('#bdSizes').hidden=s.size!=='custom'
  $('#bdLabelText').hidden=s.label==='none'
  $('#bdWarn').hidden=d.flap>=16
  $('#bdSlide').disabled=s.scale===100
  for(const input of $$('[data-bd]')){
   const output=$('output[for="'+input.id+'"]')
   if(output)output.textContent=s[input.dataset.bd]+(input.type==='range'&&input.id!=='bdSpine'?'%':' mm')
  }
 }
 function choose(key){
  const g=papers.find(g=>g.key===key)
  if(!g)return
  paper=g
  if(side==='swatches'||side==='shelf')side='front'
  history.replaceState({},'','#bindery/'+g.key)
  $('#bdOther').innerHTML=btn('detail','Read guide '+icon('out'),'text',g.key)+route('pair/'+pairs.find(g.key).key,'Compare papers '+icon('arrow'),'text')
  draw()
 }
 function reset(){
  Object.assign(settings,defaults)
  for(const el of $$('[data-bd]'))el.value=settings[el.dataset.bd]
  showSide('front')
 }
 document.addEventListener('input',ev=>{
  const field=ev.target.dataset.bd
  if(!field||page!=='bindery')return
  if(side==='back'&&['label','level','title','line'].includes(field))side='front'
  const input=ev.target
  if(input.type==='number'&&!input.validity.valid)return
  settings[field]=typeof defaults[field]==='number'?Number(input.value):input.value
  draw()
 })
 document.addEventListener('change',ev=>{
  const t=ev.target
  if(t.dataset.bd&&t.type==='number'&&!t.validity.valid)t.value=settings[t.dataset.bd]
 })

 // Replace the six possible local image references with licensed, editable
 // paths. No font, file path, external image or private setting is required.
 async function save(){
  const sheet=$('#bdPrint svg').cloneNode(true)
  const name=side==='swatches'?'swatches':paper.key+'-jacket'
  try{
   const kit=await fetchKit()
   for(const picture of sheet.querySelectorAll('image[data-paper]')){
    const key=picture.dataset.paper
    const source=kit.vectors[key].replaceAll('id="','id="'+key+'-').replaceAll('url(#','url(#'+key+'-')
    const doc=new DOMParser().parseFromString(source,'image/svg+xml')
    const art=doc.documentElement
    if(art.localName!=='svg')throw Error()
    art.setAttribute('overflow','hidden')
    picture.replaceWith(art)
   }
   download('design-style-library-'+name+'.svg',new XMLSerializer().serializeToString(sheet),'image/svg+xml')
  }catch{toast('Could not prepare the sheet. Keep the export kit with the app and try again.')}
 }
 function showSide(id){
  side=id
  history.replaceState({},'','#bindery/'+(side==='swatches'||side==='shelf'?side:paper.key))
  draw()
 }
 const actions={bdChoose:key=>{choose(key);$('.bdPick[aria-pressed=true]').focus({preventScroll:true})},bdPaper:choose,bdReset:reset,bdSave:save,bdSide:showSide,bdZoom:()=>{
  showSide('front')
  $('[data-act=bdSide][data-id=front]').focus({preventScroll:true})
  $('.bdBench').scrollIntoView({block:'start',behavior:'instant'})
 },bdPrint:async()=>{
  try{
   await Promise.all((side==='swatches'?papers:[paper]).map(g=>{const img=new Image();img.src=g.art.vector;return img.decode()}))
   if(page==='bindery')window.print()
  }catch{toast('Wait for the drawing to load before printing.')}
 }}
 function open(key,navigate=false){
  const g=key==='swatches'||key==='shelf'?paper:papers.find(g=>g.key===key)||papers[0]
  hide()
  page='bindery';side='front';queue=papers
  if(navigate&&location.hash!=='#bindery/'+key)history.pushState({},'','#bindery/'+(key||g.key))
  document.body.dataset.view=''
  document.title='Bindery · '+siteName
  header()
  const pick=(field,label,choices)=>'<label>'+label+'<select id="bd'+cap(field)+'" data-bd="'+field+'">'+options(choices,settings[field])+'</select></label>'
  const range=(field,label,min,max,step=1)=>{
   const id='bd'+cap(field)
   return '<label>'+label+'<output for="'+id+'"></output><input type="range" data-bd="'+field+'" id="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+settings[field]+'"></label>'
  }
  const input=(field,label,attrs)=>'<label>'+label+'<input id="bd'+cap(field)+'" data-bd="'+field+'" '+attrs+' value="'+e(String(settings[field]))+'"></label>'
  content.innerHTML=`<section class="bd">
   <div class="title"><div><h1 tabindex="-1">Bindery</h1><p>Make a paper jacket for a notebook, or print six swatches to take with you.</p></div>
    <div class="line">${btn('bdSave',icon('download')+' Save SVG','outline')}${btn('bdPrint',icon('pdf')+' Print sheet','black')}</div>
   </div>
   <div class="bdDesk">
    <div class="bdBench">
     <div class="bdPapers" aria-label="Choose a decorated paper" role="group">
     ${html(papers,g=>btn('bdPaper','<img src="assets/covers/'+g.key+'.webp" alt="">','bdPick',g.key,g.name))}</div>
     <div class="bdModes" role="group" aria-label="View">${html(Object.entries(sides),([k,v])=>btn('bdSide',v,'',k))}</div>
     <div id="bdStage"></div>
     <div id="bdLegend"></div>
    </div>
    <div class="bdEdit">
     <div aria-live="polite"><h2 id="bdHeading"></h2><p id="bdTip"></p></div>
     <div id="bdOther"></div>
     <div class="bdMiniDesk">
      <button data-act="bdZoom" data-id="" id="bdMini"></button>
      <div class="line">${btn('bdSave','Save SVG','outline')}${btn('bdPrint','Print sheet','black')}</div>
     </div>
     <div class="bdChoice">
      ${pick('stock','Print on',[['a4','A4'],['letter','US Letter']])}
      ${btn('bdReset','Reset settings','text')}
     </div>
     <div id="bdSettings">
      ${pick('size','Notebook',[['a6','A6 · 105 × 148 mm'],['pocket','Pocket · 3½ × 5½ in'],['passport','Passport · 88 × 125 mm'],['custom','Custom size']])}
      <div class="bdTwo" id="bdSizes">
       ${input('width','Width in mm','type="number" min="70" max="110" required')}
       ${input('height','Height in mm','type="number" min="100" max="178" required')}
       <small>70–110 mm across and 100–178 mm tall</small>
      </div>
      ${range('spine','Spine',0,14,.5)}
      <small id="bdWarn" role="status">These flaps are narrow. Try A4 for a firmer hold.</small>
      <div class="bdTwo">
       ${range('scale','Pattern size',100,220)}
       ${range('slide','Pan',-100,100)}
      </div>
      <div class="bdLabel">
       ${pick('label','Bookplate',[['cream','Ivory'],['ink','Dark'],['none','None']])}
       <div id="bdLabelText">
        ${pick('level','Position',[['high','Upper'],['middle','Middle'],['low','Lower']])}
        ${input('title','Title','maxlength="42" spellcheck="false"')}
        ${input('line','Small line','maxlength="38" spellcheck="false"')}
       </div>
      </div>
     </div>
     <div class="bdHelp" id="bdNotes"><strong>From sheet to book</strong>
      <p>Measure the closed covers and spine. Print landscape at actual size, headers off. Check the 20 mm line with a ruler.</p>
      <p>Score between matching inner ticks. Trim at the outer corners, wrap around the book and tuck the flaps inside.</p>
      <p>Your label stays in this tab until reload. It prints and exports with the jacket. Lettering may vary by device.</p>
     </div>
     <div class="bdHelp" id="bdSampleNote">Print landscape at actual size. Samples use the original designs without your label or crop. Colors depend on the paper and printer.</div>
    </div>
   </div>
   <div id="bdPrint" aria-hidden="true"></div></section>`
  choose(g.key)
  if(key==='swatches'||key==='shelf')showSide(key)
  window.scrollTo(0,0)
 }
 return {open,actions}
})()
