const sightings=[
 {id:'moth',name:'Silk moth',time:'21:30',shape:'Broad wings, long tails and dark eyespots',note:'The moth settled on the canvas below the porch lamp. Its feathery antennae tipped forward. I could see four rings on the open wings and a pair of long, curved tails.'},
 {id:'bird',name:'Ladybird',time:'21:42',shape:'A spotted beetle with six jointed legs',note:'A ladybird paused at the tip of a grass blade, one front leg raised. A fine seam divided its spotted wing covers. The largest spots sat halfway down its back.'},
 {id:'fly',name:'Firefly',time:'22:05',shape:'A flying beetle with open wing covers and a flashing tail',note:'A flash rose above the hedge. Against the pale wall I could make out two dark wing covers, thin veined wings beneath them and a flicker of light at the tip of the abdomen.'}
]
let marked=0
const node=selector=>stage.querySelector(selector)
const tick='<svg class="tick" viewBox="0 0 26 26" aria-hidden="true" focusable="false"><circle cx="13" cy="13" r="11.4" stroke="currentColor" stroke-width="2"/><path d="M7 13l4 4 8-8" fill="none" stroke-width="3"/></svg>'
const stamp=(s,plate,pink,thumb=false)=>{
 const blue=plate!=='pink',rose=plate!=='blue'&&pink
 const alt=blue?s.shape+(rose?' over a pink moon':' in indigo'):rose?'Pink moon without lettering':'The pink plate is off'
 return '<svg class="study" viewBox="0 0 460 320" '+(thumb?'aria-hidden="true"':'role="img" aria-label="'+alt+'"')+' focusable="false">'+
  (rose?'<use href="#moon" class="pinkPass"/>':'')+
  (blue?'<use href="#study-'+s.id+'" class="bluePass" fill="currentColor"/>':'')+
  '</svg>'
}
const ticket=s=>'<b>'+s.name+'</b><time datetime="'+s.time+'">'+s.time+'</time>'+tick
const list=node('.roster')
list.innerHTML=sightings.map((s,i)=>
 '<button type="button" role="radio" data-row="'+i+'" aria-label="'+s.name+', '+s.time+'">'+
 '<span class="thumb"></span>'+ticket(s)+'<span class="rowNote">'+s.note+'</span></button>'
).join('')
const rows=[...list.children]
function refresh(){
 const s=sightings[marked],pink=!challenge.checked
 stage.dataset.ink=pink?'both':'indigo'
 if(!pink)document.getElementById('cue').textContent={
  w:'The moon has gone. Move the check with ↑ or ↓. Can you still follow the selected name?',
  m:'Cover the pictures. The check should point to one row, and the times should still line up.',
  d:'Compare the proof with the indigo plate. The marks should match even where the colors once overlapped.',
  p:'The pink panel is blank. The indigo plate and proof should still agree on the marked sighting.'
 }[mode]
 rows.forEach((row,i)=>{
  row.setAttribute('aria-checked',String(i===marked))
  row.tabIndex=i===marked?0:-1
  row.querySelector('.thumb').innerHTML=stamp(sightings[i],'proof',pink&&i===marked,true)
 })
 const block=(plate,label,selector)=>{
  const blue=plate!=='pink'
  node(selector).innerHTML='<figcaption>'+label+'</figcaption><div class="printBlock">'+
   stamp(s,plate,pink)+'<div class="imprint" aria-hidden="true">'+(blue?ticket(s):'')+'</div></div>'
 }
 block('blue','1 · Indigo plate','.keyInk')
 block('pink',pink?'2 · Pink plate':'2 · Pink plate off','.pinkInk')
 block('proof',pink?'Two-ink proof':'Indigo proof','.fullProof')
 node('.annotation').innerHTML='<h3>'+s.name+' <time datetime="'+s.time+'">'+s.time+'</time></h3><p>'+s.note+'</p>'
 node('.explain').textContent=pink?'The pink plate leaves a clear strip for type. Only the indigo plate carries the name, time and mark.':'With the pink plate off, the proof matches the indigo plate. The selected name, time and mark are still legible.'
 node('#inkState').textContent=s.name+' at '+s.time+' selected. '+(pink?'Both inks visible.':'Indigo ink only.')
}
function mark(i){
 marked=i
 refresh()
 rows[i].focus({preventScroll:true})
 const box=rows[i].getBoundingClientRect()
 if(box.top<0||box.bottom>innerHeight)rows[i].scrollIntoView({block:'nearest'})
}
rows.forEach((row,i)=>{
 row.addEventListener('click',()=>mark(i))
 row.addEventListener('keydown',event=>{
  if(event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return
  const n=rows.length,prev=(i+n-1)%n,next=(i+1)%n
  const target=({ArrowUp:prev,ArrowLeft:prev,ArrowDown:next,ArrowRight:next,Home:0,End:n-1})[event.key]
  if(target===undefined)return
  event.preventDefault()
  mark(target)
 })
})
