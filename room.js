/* Pick a mark on a painting, see its effect in the reading room and keep
   the source with the result. Only the public key and pin positions travel. */
const readingRoom=(()=>{
 const paintings=works.filter(g=>g.family==='Painting')
 const materials=['Wall','Chair','Vase']
 const finishes=['Plaster','Upholstery','Glaze']
 // Curated locations in thousandths of each uncropped image, upper left origin.
 const featured=[
  ['cma-680376',[259,145,794,653,551,496],'Try the deep green in a leaf on the chair. Leave the brightest red for the vase.'],
  ['cma-715339',[377,476,811,842,527,626],'Set the blue shard against the pale tabletop. Try the little red triangle as an accent.'],
  ['cma-132924',[633,498,770,759,288,651],'Put a pine shadow on the chair. Compare the paper with a patch of mist on the wall.'],
  ['cma-169253',[905,161,135,331,655,313],'Let the gold architecture move from the vase to the wall. Watch how the frame changes.'],
  ['cma-143247',[357,409,249,210,595,336],'Start in the foliage. Then use a sparrow’s crown to warm the glaze.'],
  ['cma-147607',[137,671,329,269,907,722],'Try the edge of the jug against the dark backdrop. Let the little pot echo itself.']
 ]
 let loading,source,scene,work,points,initial,role=0,revision=0,neutral=false,previous=[]
 const canvas=(w,h)=>{
  const node=document.createElement('canvas')
  node.width=w;node.height=h
  return node
 }
 async function image(src){
  const img=new Image()
  img.src=src
  await img.decode()
  return img
 }
 async function assets(){
  if(!window.FORMA_ROOM)await new Promise((resolve,reject)=>{
   const script=document.createElement('script')
   script.src='assets/room.js?v=1'
   script.onload=resolve;script.onerror=reject
   document.head.append(script)
  })
  const {mask,light,frame,art}=window.FORMA_ROOM
  const [base,ids]=await Promise.all([image(light),image(mask)])
  const w=base.width,h=base.height
  const temp=canvas(w,h).getContext('2d',{willReadFrequently:true})
  const pixels=img=>{temp.drawImage(img,0,0);return temp.getImageData(0,0,w,h).data}
  return {w,h,base:pixels(base),ids:pixels(ids),frame,art}
 }
 const hex=channels=>'#'+channels.map(x=>x.toString(16).padStart(2,'0')).join('').toUpperCase()
 const clamp=n=>Math.max(0,Math.min(999,Math.round(n)))
 function mark(x,y){
  const {w,h,data}=source
  const cx=Math.round(x*(w-1)/999),cy=Math.round(y*(h-1)/999)
  const rgb=[0,0,0]
  let count=0
  for(let j=Math.max(0,cy-1);j<=Math.min(h-1,cy+1);j++){
   for(let i=Math.max(0,cx-1);i<=Math.min(w-1,cx+1);i++){
    for(let c=0;c<3;c++)rgb[c]+=data[4*(j*w+i)+c]
    count++
   }
  }
  return rgb.map(c=>Math.round(c/count))
 }
 const colors=()=>materials.map((_,i)=>mark(points[2*i],points[2*i+1]))
 function suggested(){
  const samples=[]
  for(let x=35;x<980;x+=30)for(let y=35;y<980;y+=30){
   const rgb=mark(x,y)
   const value=rgb[0]*.299+rgb[1]*.587+rgb[2]*.114
   samples.push({x,y,value,chroma:Math.max(...rgb)-Math.min(...rgb)})
  }
  samples.sort((a,b)=>a.value-b.value)
  const rank=r=>samples[Math.floor(samples.length*r)]
  const wall=rank(.86),seat=rank(.14)
  const accent=samples.filter(p=>Math.hypot(p.x-wall.x,p.y-wall.y)>180&&Math.hypot(p.x-seat.x,p.y-seat.y)>180)
   .sort((a,b)=>b.chroma-a.chroma)[0]
  return [wall.x,wall.y,seat.x,seat.y,accent.x,accent.y]
 }
 function contain(ctx,img,x,y,w,h){
  const ratio=Math.min(w/img.width,h/img.height)
  const dw=img.width*ratio,dh=img.height*ratio
  const left=x+(w-dw)/2,top=y+(h-dh)/2
  ctx.drawImage(img,left,top,dw,dh)
  return [left,top,dw,dh]
 }
 function paint(){
  const {w,h,base,ids,frame}=scene
  const ctx=$('#rmStage').getContext('2d')
  const result=ctx.createImageData(w,h)
  const pixels=result.data
  pixels.set(base)
  if(!neutral){
   // Lookup tables preserve the daylight, fabric texture and ceramic highlights.
   const tables=colors().map((rgb,i)=>rgb.map(tone=>Uint8ClampedArray.from({length:256},(_,v)=>{
    const diff=v-[219,212,204][i]
    return tone+diff*(.36+.62*tone/255)+Math.max(0,diff)*(i===2?1.35:.42)
   })))
   for(let i=0;i<pixels.length;i+=4){
    const r=ids[i],g=ids[i+1],b=ids[i+2]
    if(!(r||g||b))continue
    for(let c=0;c<3;c++){
     const v=base[i+c]
     pixels[i+c]=v+((tables[0][c][v]-v)*r+(tables[1][c][v]-v)*g+(tables[2][c][v]-v)*b)/255
    }
   }
  }
  ctx.putImageData(result,0,0)
  const [[x,y],[right,bottom]]=frame
  ctx.globalCompositeOperation='multiply'
  contain(ctx,source.img,x*w,y*h,(right-x)*w,(bottom-y)*h)
  ctx.globalCompositeOperation='source-over'
 }
 function pin(ctx,x,y,i){
  ctx.fillStyle='#161713';ctx.strokeStyle='white';ctx.lineWidth=3
  ctx.beginPath();ctx.arc(x,y,17,0,2*Math.PI);ctx.fill();ctx.stroke()
  ctx.fillStyle='white';ctx.textAlign='center';ctx.font='bold 20px Arial'
  ctx.fillText(i+1,x,y+7)
 }
 function exportBoard(){
  const stage=$('#rmStage'),w=stage.width,h=stage.height
  const board=canvas(w,h+570),ctx=board.getContext('2d')
  ctx.fillStyle='#f8f6ef';ctx.fillRect(0,0,w,board.height)
  ctx.drawImage(stage,0,0)
  const [x,y,aw,ah]=contain(ctx,source.img,48,h+48,400,382)
  const palette=colors()
  palette.forEach((color,i)=>{
   pin(ctx,x+points[2*i]/999*aw,y+points[2*i+1]/999*ah,i)
   const left=498+i*363
   ctx.fillStyle=hex(color);ctx.fillRect(left,h+46,343,140)
   ctx.textAlign='left';ctx.fillStyle='#24221c';ctx.font='bold 27px Arial'
   ctx.fillText((i+1)+'   '+materials[i],left,h+225)
   ctx.font='25px monospace';ctx.fillText(hex(color),left+211,h+225)
  })
  ctx.textAlign='left';ctx.font='32px Georgia'
  let line='',row=h+298
  for(const word of work.name.split(/\s+/)){
   if(ctx.measureText(line+word).width>1060&&line){ctx.fillText(line,498,row,1060);row+=38;line=''}
   line+=word+' '
  }
  ctx.fillText(line,498,row,1060)
  ctx.font='24px Arial'
  ctx.fillText([work.artist||work.place,work.date].filter(Boolean).join(' · '),498,row+41,1060)
  ctx.font='21px Arial'
  ctx.fillText('Cleveland Museum of Art   /   '+work.accession+'   /   CC0   /   '+work.credit,48,h+473,w-96)
  ctx.fillText(work.url,48,h+508,690)
  ctx.fillText('Design Style Library   /   Reading room      •      Screen samples from the painting. Check real finishes in your light.',48,h+542,w-96)
  const file='design-style-library-room-'+work.key+'.png'
  board.toBlob(blob=>blob?download(file,blob,'image/png'):toast('Could not make a PNG.'),'image/png')
 }
 const address=()=>'#room/'+work.key+'/'+points.join('-')
 function select(i){
  role=i
  $$('[data-act="rmSelect"]').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
  $$('.rmPin').forEach((el,j)=>el.classList.toggle('chosen',i===j))
  $('#rmTarget').textContent=materials[i].toLowerCase()
  $('#rmSource').setAttribute('aria-label','Pick a color for the '+materials[role].toLowerCase()+'. Move the pin with arrow keys. Hold Shift for a larger step.')
 }
 function refresh(){
  const palette=colors().map(hex)
  $('#rmStage').setAttribute('aria-label',work.name+' in a reading room. '+(neutral?'Neutral finishes.':materials.map((m,i)=>m+' '+palette[i]).join(', ')))
  $$('.rmPin').forEach((p,i)=>{
   p.style.left=points[i*2]/9.99+'%'
   p.style.top=points[i*2+1]/9.99+'%'
  })
  $$('[data-act="rmSelect"]').forEach((b,i)=>{
   b.style.setProperty('--sample',palette[i])
   $('code',b).textContent=palette[i]
  })
  $('#rmNeutral').setAttribute('aria-pressed',String(neutral))
  $('#rmNeutral').textContent=neutral?'Show my colors':'See neutral room'
  $('#rmUndo').disabled=!previous.length
  $('#rmDownload').disabled=neutral
  if(location.hash!==address())history.replaceState({},'',address())
  paint()
 }
 function setPoints(next){
  if(next.join()!==points.join())previous=[...previous.slice(-39),points]
  points=next;neutral=false;refresh()
 }
 function pick(x,y){
  const next=[...points]
  next.splice(2*role,2,clamp(x),clamp(y))
  setPoints(next)
 }
 function picker(){
  const b=$('#rmSource')
  const position=ev=>{
   const box=$('img',b).getBoundingClientRect()
   return [clamp((Math.floor(ev.clientX)-box.x)*999/box.width),clamp((Math.floor(ev.clientY)-box.y)*999/box.height)]
  }
  const lens=$('#rmLens')
  const zoom=$('canvas',lens).getContext('2d')
  zoom.imageSmoothingEnabled=false
  b.addEventListener('pointermove',ev=>{
   if(ev.pointerType==='touch')return
   const [x,y]=position(ev)
   const color=hex(mark(x,y))
   zoom.fillStyle='#e7e2d9';zoom.fillRect(0,0,100,100)
   zoom.drawImage(source.img,Math.round(x*(source.w-1)/999)-12,Math.round(y*(source.h-1)/999)-12,25,25,0,0,100,100)
   zoom.lineWidth=2;zoom.strokeStyle='black';zoom.strokeRect(43,43,14,14)
   zoom.strokeStyle='white';zoom.strokeRect(45,45,10,10)
   const shift=Math.min(innerWidth-124-ev.clientX,Math.max(-ev.clientX+8,-52))
   lens.style.transform='translate('+shift+'px,'+(ev.clientY<150?'14%':'-114%')+')'
   lens.hidden=false
   lens.style.left=x/9.99+'%';lens.style.top=y/9.99+'%'
   lens.style.setProperty('--sample',color);$('code',lens).textContent=color
  })
  b.addEventListener('pointerleave',()=>lens.hidden=true)
  b.addEventListener('click',ev=>{
   if(ev.detail)pick(...position(ev))
   else toast('Use the arrow keys to move the pin. Hold Shift to move faster.')
  })
  b.addEventListener('keydown',ev=>{
   const direction={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[ev.key]
   if(!direction||ev.altKey||ev.metaKey||ev.ctrlKey)return
   ev.preventDefault()
   const step=ev.shiftKey?35:Math.ceil(1000/(direction[0]?source.w:source.h))
   pick(...direction.map((n,i)=>points[2*role+i]+step*n))
  })
 }
 function layout(entry){
  const label=work.name+' · '+work.date
  const sample=(g,cls)=>btn('rmChoose','<img alt="" src="'+scene.art[g.key].src+'">',cls,g.key,g.name,'aria-pressed="'+(work===g)+'"')
  const roleButton=(name,i)=>btn('rmSelect','<i></i><span><strong>'+(i+1)+' &nbsp;'+name+'</strong><small>'+finishes[i]+'</small><code></code></span>','rmRole',String(i))
  content.innerHTML=`<section class="rm">
   <div class="title">
    <div><h1>Reading room</h1><p>Choose a finish, then pick its color from the painting.</p></div>
    <div class="line">${btn('rmLink',icon('copy')+' Copy link','outline')}${btn('rmBoard',icon('download')+' Save board','black','','Save board as PNG','id="rmDownload"')}</div>
   </div>
   <div class="rmGrid">
    <div class="rmView">
     <canvas role="img" id="rmStage" width="${scene.w}" height="${scene.h}"></canvas>
     <div class="rmBar">
      ${btn('rmNeutral','See neutral room','text','','','id="rmNeutral"')}
      <div class="line">${btn('rmRotate','Rotate colors','text')}${btn('rmUndo','Undo','text','','','id="rmUndo"')}${btn('rmReset','Reset','text')}</div>
     </div>
     <div class="rmRoles" role="group" aria-label="Choose a finish" aria-live="polite">${html(materials,roleButton)}</div>
    </div>
    <div class="rmSource">
     <div class="between"><h2>From the collection</h2>${btn('rmAll','All '+paintings.length+' '+icon('grid'),'text')}</div>
     <div class="rmPicks">${html(featured,([k])=>sample(item(k),'rmChoice'))}</div>
     <div class="rmMat">
      <button id="rmSource" type="button" style="--ratio:${source.w/source.h}">
       <img src="${source.img.src}" alt="" draggable="false">
       ${html(materials,(_,i)=>'<span class="rmPin" aria-hidden="true">'+(i+1)+'</span>')}
       <span id="rmLens" hidden aria-hidden="true"><canvas width="100" height="100"></canvas><code></code></span>
      </button>
     </div>
     <div class="rmHint">Pick a color for the <strong id="rmTarget"></strong> <small>Click or use arrow keys</small></div>
     <p class="rmTip">${entry?e(entry[2]):'The suggested pins find a light area, a dark area and a strong color. Look for a detail you’d like to bring forward.'}</p>
     <div class="rmCredit"><div>${btn('detail',e(label)+' '+icon('out'),'text',work.key)}<p>${e(work.artist||work.place)}</p></div>${saveButton(work.key)}</div>
     <small>${external(work.url,'Cleveland Museum of Art · '+work.accession)} · CC0<br>${e(work.credit)}</small>
    </div>
   </div>
   <small class="rmNote">Each pin averages a small patch of the screen image. This is a color study. Check physical samples in the light of your room.</small>
  </section>`
  const stage=$('#rmStage')
  const materialAt=ev=>{
   const box=stage.getBoundingClientRect()
   const x=Math.floor((ev.clientX-box.left)*scene.w/box.width)
   const y=Math.floor((ev.clientY-box.top)*scene.h/box.height)
   return materials.findIndex((_,i)=>scene.ids[(y*scene.w+x)*4+i]>127)
  }
  stage.addEventListener('pointermove',ev=>{
   const m=materialAt(ev)
   stage.style.cursor=m<0?'default':'pointer'
   stage.title=m<0?'':'Choose '+materials[m].toLowerCase()
  })
  stage.addEventListener('click',ev=>{
   const m=materialAt(ev)
   if(m>=0)actions.rmSelect(m)
  })
  picker();select(0);refresh()
 }
 async function open(path,navigate=false){
  const [,key,locations]=path.split('/')
  const g=paintings.find(g=>g.key===key)||item(featured[0][0])
  const token=++revision
  const chosen=!!$('#rmStage')
  hide()
  page='room';queue=paintings
  document.body.dataset.view='';document.title='Reading room · '+siteName
  if(navigate&&location.hash!=='#'+path)history.pushState({},'','#room/'+g.key)
  header()
  content.innerHTML='<div class="title"><h1>Reading room</h1><p role="status">Preparing the paintings…</p></div>'
  try{
   const data=await (loading??=assets())
   const img=await image(data.art[g.key].src)
   if(token!==revision||page!=='room')return
   const w=img.width,h=img.height,ctx=canvas(w,h).getContext('2d')
   ctx.drawImage(img,0,0)
   scene=data;work=g;source={img,w,h,data:ctx.getImageData(0,0,w,h).data}
   const entry=featured.find(([k])=>k===g.key)
   initial=entry?entry[1]:suggested()
   points=key===g.key&&/^\d{1,3}(-\d{1,3}){5}$/.test(locations)?locations.split('-').map(Number):initial
   previous=[];neutral=false
   layout(entry)
   if(chosen)($('[data-act=rmChoose][aria-pressed=true]')||$('#rmSource')).focus({preventScroll:true})
   if(chosen&&matchMedia('(max-width:560px)').matches)$('#rmStage').scrollIntoView({block:'start'})
   else window.scrollTo(0,0)
  }catch(err){
   if(token!==revision||page!=='room')return
   loading=null
   content.innerHTML='<div class="title"><h1>Reading room</h1></div><p role="alert">The room or painting could not load. Check the offline files and try again.</p>'+btn('rmRetry','Try again','outline')+' '+route('tools','Find another tool','text')
  }
 }
 const actions={
  rmChoose:k=>open('room/'+k,true),
  rmRetry:()=>open(location.hash.slice(1)),
  rmSelect:k=>{
   select(Number(k))
   if(neutral){neutral=false;refresh()}
   if(matchMedia('(max-width:560px)').matches)$('#rmStage').scrollIntoView({block:'start'})
  },
  rmReset:()=>setPoints(initial),
  rmUndo:()=>{if(previous.length){points=previous.pop();neutral=false;refresh()}},
  rmRotate:()=>setPoints([...points.slice(4),...points.slice(0,4)]),
  rmNeutral:()=>{neutral=!neutral;refresh()},
  rmLink:()=>copy(publicLink(address())),
  rmBoard:exportBoard,
  rmAll:()=>{
   current=null
   show('Choose a painting','<div class="rmGallery">'+html(paintings,g=>btn('rmChoose','<img alt="" src="'+scene.art[g.key].src+'"><span>'+e(g.name)+'</span>','',g.key,g.name,'aria-pressed="'+(g===work)+'"'))+'</div>','wide')
  }
 }
 return {open,actions}
})()
