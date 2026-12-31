const $c=s=>stage.querySelector(s)
const pad=(n,l=3)=>String(n).padStart(l,'0')
const mounts=['A1','A2','A3','B1','B2','B3']
const reference='Bluefin Palewing Clayeye Inkshell Reed Lantern Rill Veil Cinder Empty Goldtail Ferncap'.split(' ')
const stems='Amber Pine Dawn Ice Rust Mint Birch Ash Fern Moss Coal Sky Wave Rain Bay Elm Pearl Dune Rose Sun'.split(' ')
const tails='bell tip dot crest glow silk rim dust leaf bolt'.split(' ')
const specimens=Array.from({length:200},(_,i)=>{
 const n=i+1, name=reference[n-33]||stems[i%20]+tails[Math.floor(i/20)]
 const kind=n===42?'Empty mount':([37,39,41].includes(n)||(![38,40].includes(n)&&i%3===0))?'Beetle':'Moth'
 const drawer=pad(Math.floor(i/6)+1,2),mount=mounts[i%6]
 return {n,no:pad(n),drawer,mount,name,kind,address:drawer+' · '+mount}
})
const stock=n=>specimens[n-1]
let picked=38,start=33
const grid=$c('#inside'),lookup=$c('#lookup'),err=$c('#feedback')
$c('#inventory').innerHTML=specimens.map(r=>'<option value="'+r.name+'">'+r.no+' · '+r.address+'</option>').join('')
const paints=[
 ['#164345','#429387','#f6cb74','#c15526'],['#224259','#8caec7','#f3c875','#812f23'],
 ['#3a2950','#8675a5','#fbd092','#af5c48'],['#5a3020','#bd7043','#f5cf83','#412227'],
 ['#194039','#4d9c6b','#efcf7b','#934125'],['#42636d','#bdd8bd','#fff2c8','#864837']
]
function palette(n){return paints[({33:1,34:5,35:3,36:2,37:4,38:0,39:1,40:5,41:3,43:3,44:4})[n]??(n*7+Math.floor(n/4))%6]}
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
function describe(r){
 if(r.n===42)return 'A vacant mount with a dashed frame and a central pin mark.'
 const hues=['teal','blue','violet','copper','green','pale blue']
 const hue=hues[paints.indexOf(palette(r.n))]
 if(r.kind==='Moth')return 'A '+hue+' moth with a ringed eyespot on each forewing and gold markings on its smaller hindwings.'
 const pattern=({37:1,39:0,41:2})[r.n]??Math.floor(r.n/3)%3
 return 'A '+hue+' beetle with six jointed legs and '+['gold spots','lengthwise stripes','dark bands'][pattern]+' on its shell.'
}
function plate(r,large=false){
 const [a,b,c,d]=palette(r.n)
 const svg='<svg class="drawing" viewBox="0 0 360 220" '+(large?'role="img" aria-label="'+describe(r)+'"':'aria-hidden="true"')+'>'
 if(r.n===42)return svg+'<g fill="none" stroke="#dfbc79" stroke-width="2.5"><rect x="59" y="36" width="242" height="148" stroke-dasharray="8 6"/><circle cx="180" cy="110" r="6"/><path d="M180 88v16m-22 6h16m6 6v16m6-22h16"/></g></svg>'
 const id=large?'focus':'mount'+r.n
 const refs=(name)=>'url(#'+id+name+')'
 const defs='<defs><linearGradient id="'+id+'h"><stop stop-color="'+a+'"/><stop offset=".43" stop-color="'+b+'"/><stop offset="1" stop-color="'+a+'"/></linearGradient><linearGradient id="'+id+'g" x1="0" x2=".7" y2="1"><stop stop-color="#fff1bd"/><stop offset=".52" stop-color="#c8853b"/><stop offset="1" stop-color="#704023"/></linearGradient></defs>'
 const eye=(x,y,s)=>'<g transform="translate('+x+' '+y+') scale('+s+')"><ellipse rx="23" ry="19" fill="#071925" stroke="'+c+'" stroke-width="1.5"/><ellipse rx="19" ry="16" fill="'+d+'"/><ellipse rx="16" ry="13" fill="'+c+'"/><ellipse rx="12" ry="10" fill="#13262a"/><circle cx="-5" cy="-4" r="2.8" fill="#fff6d6"/><path d="M-14 5Q-9 15 5 12" fill="none" stroke="#fff3bf" stroke-width="2"/></g>'
 const moth=r.kind==='Moth'
 let half='',body=''
 if(moth){
  const long=r.n===40||r.n%5===2
  const band=(r.n*7+Math.floor(r.n/8))%3
  half=`<g stroke="#edc77f" stroke-linejoin="round">
   ${long?'<path d="M93 149Q76 184 77 213Q96 198 106 154" fill="'+b+'" stroke-width="2"/>':''}
   <path d="M179 114C131 93 84 93 55 117Q39 152 77 175Q99 200 119 190Q134 197 148 181Q169 184 179 139Z" fill="${a}" stroke-width="2"/>
   <path d="M173 124Q123 108 64 139Q81 185 126 181Q154 182 173 149" fill="${d}" stroke-width="2"/>
   ${repeat(12,i=>'<ellipse cx="'+(65+i*8.6)+'" cy="'+(150+36*Math.sin(i*.266))+'" rx="3.5" ry="5.6" fill="'+c+'" stroke="none"/>')}
   ${eye(116,158,.71)}
   <path d="M175 83C138 49 64 17 14 ${21+band*4}Q3 38 28 93Q47 149 82 148C120 156 152 135 177 103Z" fill="${refs('h')}" stroke-width="2"/>
   <path d="M18 32Q71 23 163 78Q85 44 55 43L39 106Q22 72 18 32" fill="${d}" stroke="none"/>
   <path d="M22 38Q77 36 124 62Q81 42 47 111Q52 79 77 52Z" fill="${c}" stroke-width="1.6"/>
   <path d="M35 101C67 175 138 144 169 107Q82 181 35 101" fill="${c}"/>
   ${large?repeat(12,i=>'<path d="M174 94 Q112 '+(55+8*i)+' '+(24+5*i)+' '+(33+i*9)+'" stroke="#302720" stroke-opacity=".55" stroke-width=".85" fill="none"/>'):''}
   <path d="M18 35Q38 109 74 132Q115 149 157 119" fill="none" stroke="${c}" stroke-width="3.2" stroke-dasharray="3 5"/>
   ${eye(104+band*4,90,1.05)}
   <path d="M176 79Q152 39 115 11" fill="none" stroke="${c}" stroke-width="2"/>
   ${large?repeat(20,i=>'<path d="M'+(171-i*2.6)+' '+(70-i*2.9)+'l-7 -2m7 2l-1 -8" stroke-width=".9"/>'):''}
   </g>`
  body=`<ellipse cx="180" cy="130" rx="12" ry="56" fill="${refs('g')}" stroke="#40291c" stroke-width="2"/>${repeat(7,i=>'<path d="M'+(169+i*.7)+' '+(130+i*7)+'q'+(11-i*.7)+' 6 '+(22-i*1.4)+' 0" fill="none" stroke="#402318" stroke-width="3"/>')}<circle cx="180" cy="79" r="10" stroke="${c}" fill="#0d2222"/><ellipse cx="180" cy="104" rx="15" ry="24" fill="${refs('g')}" stroke="#553320" stroke-width="2"/>${repeat(6,i=>'<path d="M168 '+(93+i*5)+'l12 -5 12 5" fill="none" stroke="#683619"/>')}`
 }else{
  const pattern=({37:1,39:0,41:2})[r.n]??Math.floor(r.n/3)%3
  half=`<g stroke-linecap="round" stroke-linejoin="round">
   <path d="M167 40Q141 8 108 12" fill="none" stroke="#e8c370" stroke-width="2.8"/>
   <ellipse cx="108" cy="12" rx="8" ry="3" fill="#b98753"/>
   ${['M150 70L113 51L104 30L91 24','M143 93L102 84L73 112L57 107','M137 149L108 159L91 192L77 196'].map(d=>'<path d="'+d+'" stroke="#3d281d" stroke-width="6" fill="none"/><path d="'+d+'" stroke="#e5b663" stroke-width="2.5" fill="none"/>').join('')}
   <path d="M178 81C111 71 118 193 178 205Z" fill="${refs('h')}" stroke="#f0c67e" stroke-width="2"/>
   ${large?repeat(8,i=>'<path d="M'+(141+5*i)+' 90Q'+(114+7*i)+' 148 176 201" fill="none" stroke="'+c+'" stroke-opacity=".27"/>'):''}
   ${pattern===0?repeat(6,i=>'<circle cx="'+(i%2?164:141)+'" cy="'+(106+i*13)+'" r="'+(i%2?8:5)+'" fill="'+c+'" stroke="#805832" stroke-width="1"/>'):pattern===1?'<path d="M147 92Q119 146 173 199M167 96Q154 144 176 191" fill="none" stroke="'+c+'" stroke-width="3"/>':'<path d="M131 111Q159 120 178 110V126Q145 134 130 125ZM139 158Q157 167 178 154V172Q159 180 146 174Z" fill="#3f221e"/>'}
   </g>`
  body=`<ellipse cx="180" cy="42" rx="26" ry="17" fill="#102524" stroke="${c}" stroke-width="2"/><path d="M140 82Q137 46 174 45H186Q223 46 220 82L180 90Z" fill="${refs('h')}" stroke="${c}" stroke-width="2"/><path fill="${c}" d="M166 80H194L180 97Z"/><path d="M146 65Q154 50 176 51" stroke="#fff1b6" stroke-width="2.5" fill="none"/>`
 }
 return svg+defs+half+'<g transform="translate(360 0) scale(-1 1)">'+half+'</g>'+body+'</svg>'
}
function positionLabel(r){
 return r.no+' · '+r.name+' · Drawer '+r.drawer+' · '+r.mount
}
function skipButton(dir,word,count){
 return `<button type="button" data-step="${dir*count}" aria-disabled="${dir<0?picked<=count:picked+count>200&&Math.floor((picked-1)/count)===Math.floor(199/count)}">${dir<0?'‹ ':''}${word}${dir>0?' ›':''}</button>`
}
function areaHead(title,unit,step){
 return `<div class="areahead"><h2>${title}</h2><div class="steps noPrint">${skipButton(-1,'Previous '+unit,step)}${skipButton(1,'Next '+unit,step)}</div></div>`
}
function focusPanel(r){
 return `<section class="viewpane" aria-label="Selected mount">
 <div class="focushead"><b>Selected · ${r.no}</b><span>${r.address}</span></div>
 <div class="portrait">${plate(r,true)}</div>
 <h2>${r.name}</h2>
 <p>${r.kind==='Empty mount'?'Empty mount · place reserved':r.kind+' · fictional specimen'}</p>
 <div class="gauge" aria-hidden="true"><span>001</span><i style="--pct:${100*(r.n-1)/199}%"></i><span>200</span></div>
 </section>`
}
function cell(n,format){
 if(n>200)return `<div class="barred" aria-hidden="true">Outside series</div>`
 const r=stock(n),selected=picked===n,isPrint=format==='printed'
 const graphics=format==='record'?'' :plate(r)
 const address=format==='mount'?r.mount:r.address
 return `<button type="button" class="slot ${format}" data-slot="${n}" aria-label="${positionLabel(r)}${r.n===42?' · reserved': ' · '+r.kind}" aria-pressed="${selected}" tabindex="${selected?'0':'-1'}">
 <span class="code">${r.no}</span>
 <span class="slip">${address}</span>
 <span class="name">${r.name}</span>${graphics}
 ${isPrint&&selected?'<span class="mark">Selected</span>':''}</button>`
}
function cabinet(r){
 const first=(+r.drawer-1)*6+1, loose=first===199
 return `<div class="tray"><div class="lid">${areaHead('Drawer '+r.drawer,'drawer',6)}</div>
 <div class="${mode==='w'?'mounts':'phoneList'}" role="group" aria-label="Drawer ${r.drawer} · ${pad(first)} to ${pad(Math.min(200,first+5))}">
 ${repeat(loose&&mode==='m'?2:6,i=>cell(first+i,mode==='w'?'mount':'phoneSlot'))}</div>
 ${loose?'<p class="boundary">The register ends here. Only A1 and A2 are numbered in drawer 34.</p>':''}</div>`
}
function desk(r){
 if(picked<start||picked>start+11)start=Math.min(189,Math.max(1,picked-5))
 return `<div class="desk"><section class="ledger" aria-label="Register">
 <div class="areahead"><h2>Register</h2><span>200 places</span></div>
 <div class="columns" aria-hidden="true"><span>No.</span><span>Address</span><span>Mount</span></div>
 <div class="records" role="group" aria-label="Visible places">${repeat(12,i=>cell(start+i,'record'))}</div>
 <div class="legend"><span>${pad(start)} – ${pad(start+11)} of 200</span><span>↑ ↓ to move</span></div>
 </section>${focusPanel(r)}</div>`
}
function pages(r){
 const current=Math.floor((r.n-1)/30)
 return `<div class="proofbar noPrint">${areaHead('Sheet '+(current+1)+' of 7','sheet',30)}</div>`+repeat(7,p=>{
  const first=p*30+1,last=Math.min(first+29,200)
  return `<section class="leaf ${p===current?'shown':''}" aria-label="Sheet ${p+1}">
   <div class="sheethead"><h2>Lantern register</h2><b>Sheet ${p+1} / 7</b></div>
   <div class="sheetnote"><span>Places ${pad(first)} – ${pad(last)}</span><span>Selected on sheet ${current+1} · ${positionLabel(r)}</span></div>
   ${repeat(Math.ceil((last-first+1)/6),j=>{
      const n=first+6*j
      return `<section class="printtray"><h3>Drawer ${stock(n).drawer}</h3><div class="printrow">${repeat(6,i=>cell(n+i,'printed'))}</div></section>`
   })}
   ${p===6?'<p class="endnote">The register ends at 200. Only A1 and A2 in drawer 34 have addresses in this collection.</p>':''}
   <p class="imprint">Forma contributors · Museum After Hours · Lantern collection · Original fictional designs and names · MIT where rights exist.</p>
  </section>`
 })
}
function refresh(){
 const r=stock(picked)
 const changed=stage.dataset.format!==mode
 if(changed&&mode==='d')start=Math.min(189,Math.max(1,picked-5))
 stage.dataset.format=mode
 stage.classList.toggle('dim',challenge.checked)
 $c('#address').innerHTML='<span>'+r.no+' · '+r.name+'</span><i> · </i><span>Drawer '+r.drawer+' · '+r.mount+'</span>'
 for(const b of stage.querySelectorAll('.movement [data-step]'))b.setAttribute('aria-disabled',String(picked+Number(b.dataset.step)<1||picked+Number(b.dataset.step)>200))
 if(mode==='p'&&!changed){
  const page=Math.floor((picked-1)/30)
  const old=$c('.printed[aria-pressed=true]')
  old.setAttribute('aria-pressed','false');old.tabIndex=-1
  const mark=old.querySelector('.mark')
  const next=$c('.printed[data-slot="'+picked+'"]')
  next.setAttribute('aria-pressed','true');next.tabIndex=0;next.append(mark)
  stage.querySelectorAll('.leaf').forEach((sheet,i)=>{
   sheet.classList.toggle('shown',i===page)
   sheet.querySelector('.sheetnote span:last-child').textContent='Selected on sheet '+(page+1)+' · '+positionLabel(r)
  })
  $c('.proofbar').innerHTML=areaHead('Sheet '+(page+1)+' of 7','sheet',30)
  return
 }
 grid.innerHTML=mode==='w'?'<div class="website">'+cabinet(r)+focusPanel(r)+'</div>':mode==='m'?'<div class="phone">'+focusPanel(r)+cabinet(r)+'</div>':mode==='d'?desk(r):pages(r)
}
function choose(n,focus=false){
 picked=Math.max(1,Math.min(200,n))
 err.hidden=true
 lookup.removeAttribute('aria-invalid')
 lookup.value=''
 refresh()
 if(focus){
  const sel=$c('[data-slot="'+picked+'"]')
  sel.focus({preventScroll:true})
  const rect=sel.getBoundingClientRect()
  const inset=mode==='m'?$c('.movement').offsetHeight:0
  if(rect.bottom>innerHeight||rect.top<inset)sel.scrollIntoView({block:'center',behavior:'instant'})
 }
}
$c('#finder').addEventListener('submit',e=>{
 e.preventDefault()
 const raw=lookup.value.trim().toLowerCase()
 const match=raw.match(/^(\d{1,2})\s*[·./ -]?\s*([ab][123])$/)
 const result=specimens.find(r=>r.name.toLowerCase()===raw||(/^\d{1,3}$/.test(raw)&&r.n===Number(raw))||(match&&+r.drawer===+match[1]&&r.mount===match[2].toUpperCase()))
 if(result){choose(result.n,true);return}
 err.textContent='No place found. Enter 1 to 200, a full name such as Lantern, or an address such as 07 A2.'
 err.hidden=false
 lookup.setAttribute('aria-invalid','true')
 lookup.focus()
})
lookup.addEventListener('input',()=>{err.hidden=true;lookup.removeAttribute('aria-invalid')})
stage.addEventListener('click',e=>{
 const key=e.target.closest('button')
 if(!key||key.getAttribute('aria-disabled')==='true')return
 const k=key.dataset
 if(k.slot)choose(+k.slot,true)
 if(k.go)choose(+k.go,true)
 if(k.step){
  const internal=grid.contains(key)
  choose(picked+Number(k.step))
  if(internal)$c('#inside button[data-step="'+k.step+'"]').focus({preventScroll:true})
 }
})
stage.addEventListener('keydown',e=>{
 if(!e.target.closest('[data-slot]')||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return
 const by=mode==='w'?3:mode==='p'?(stage.clientWidth>720?6:3):1
 const next={ArrowLeft:picked-1,ArrowRight:picked+1,ArrowUp:picked-by,ArrowDown:picked+by,Home:1,End:200,PageUp:picked-6,PageDown:picked+6}[e.key]
 if(next==null)return
 e.preventDefault();choose(next,true)
})
