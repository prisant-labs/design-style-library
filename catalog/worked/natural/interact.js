const find=selector=>stage.querySelector(selector)
const options=[...stage.querySelectorAll('[role=radio]')]
let chosen=options.findIndex(button=>button.getAttribute('aria-checked')==='true')
function mark(){
 options.forEach((button,i)=>{
  button.setAttribute('aria-checked',String(i===chosen))
  button.tabIndex=i===chosen?0:-1
 })
 stage.dataset.choice=options[chosen].dataset.number
}
function select(index){
 chosen=index
 refresh()
 const button=options[index]
 button.focus({preventScroll:true})
 const bounds=button.getBoundingClientRect()
 if(bounds.top<5||bounds.bottom>innerHeight-5)button.scrollIntoView({block:'center'})
}
options.forEach((button,i)=>{
 button.addEventListener('click',()=>select(i))
 button.addEventListener('keydown',event=>{
  if(event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return
  const n=options.length,next=(i+1)%n,prev=(i+n-1)%n
  const index=({ArrowUp:prev,ArrowLeft:prev,ArrowDown:next,ArrowRight:next,Home:0,End:n-1})[event.key]
  if(index===undefined)return
  event.preventDefault()
  select(index)
 })
})
const sheets=[
 {
  hue:['#49271e','#994025','#c86938','#fae3ae','#fff8e2'],
  rim:'M234 285C113 302 44 236 52 145C58 72 120 25 185 34Q266 41 299 118C352 130 402 190 376 245Q360 273 297 303Q252 324 234 285Z',
  mouth:'M301 130C378 151 405 227 341 264Q264 319 235 278Q215 245 259 211Q292 182 301 130Z',
  top:'M281 141C278 211 220 259 144 246C90 241 53 192 59 134Q68 30 170 35C228 33 269 71 281 141Z',
  side:'A round back meets a short lip that curves up on the right.',
  above:'Fine rust stripes turn into the center.',
  detail:'Broad bands of ochre cross the raised fold.',
  hint:'Find the small hollow where the lip turns back.',
  n:22
 },
 {
  hue:['#35291f','#804734','#c7834b','#efd3a0','#fffae9'],
  rim:'M185 306Q146 302 117 264C70 219 65 127 96 72C118 30 159 9 201 28Q258 57 274 127Q311 146 312 206Q312 282 259 307Q228 325 185 306Z',
  mouth:'M275 142Q316 184 296 241Q275 301 219 298C199 284 178 257 225 226Q259 204 275 142Z',
  top:'M267 148C257 229 221 252 166 252C110 251 67 198 79 133Q95 30 163 30C251 33 270 115 267 148Z',
  side:'A high crown narrows to a deep cup at the base.',
  above:'A dark broken line follows the coil.',
  detail:'Brown flecks sit in rows beside a pale ridge.',
  hint:'Trace the tall crown down to the narrow foot.',
  n:15
 },
 {
  hue:['#1a293a','#255873','#398795','#9bcbca','#fdf7df'],
  rim:'M210 285Q178 275 144 273C63 265 16 173 64 94Q112 21 192 46C231 51 265 71 281 118Q340 130 389 74C389 116 380 185 353 236C332 276 288 311 259 318Q228 327 210 285Z',
  mouth:'M290 142Q329 157 375 106C367 187 327 285 256 299Q223 299 216 272Q206 251 249 226Q286 203 290 142Z',
  top:'M306 129Q255 244 168 240C108 240 38 206 43 131Q66 30 181 48Q236 56 266 105L316 86Z',
  side:'The broad lip sweeps outward to a sharp point.',
  above:'Paired blue strokes fan out from the coil.',
  detail:'Narrow dark lines edge the blue bands.',
  hint:'Compare the point of the lip with the curve below.',
  n:26
 }
]
function seq(n,paint){return Array.from({length:n},(_,i)=>paint(i)).join('')}
function polar(t,r,dy=.92){return `${(171+Math.cos(t)*r).toFixed(1)} ${(145+Math.sin(t)*r*dy).toFixed(1)}`}
function art(label,box,inside){return `<svg viewBox="${box}" width="100%" ${label?'role="img" aria-label="'+label+'"':'aria-hidden="true"'}>${inside}</svg>`}
function conch(i,id,top=false,mini=false,flat=false){
 const s=sheets[i],[ink,deep,mid,light,pale]=s.hue
 const body=top?s.top:s.rim,box=top?'31 18 294 262':'4 4 405 331'
 const alt=mini?'':flat?'Dark silhouette. '+s.side:top?s.above:s.side+' A points to the coil. B points to a ridge below and left of the center.'
 const brush=`<path d="${body}" fill="${flat?'#20363a':light}" stroke="${ink}" stroke-width="2"/>`
 if(flat)return art(alt,box,brush)
 const spiral=Array.from({length:177},(_,u)=>{
  const t=u/176
  return polar(-11.92+t*18.26,2+113*t*t, .94)
 }).join(' ')
 const daubs=seq(s.n,j=>{
  const a=Math.PI*2*j/s.n,d=.3*Math.PI*2/s.n
  const fan=(theta,w)=>`M171 145Q${polar(theta+.66,75)} ${polar(theta-.28,280)}L${polar(theta+w-.28,280)}Q${polar(theta+w+.74,75)} 171 145Z`
  return `<path d="${fan(a,d*1.7)}" fill="${j%3===0?deep:mid}" opacity="${i===1?.19:.84}"/>
   <path d="${fan(a+d*1.6,d*.35)}" fill="${deep}" opacity=".68"/>
   <path d="${fan(a+d*2.23,d*.4)}" fill="${pale}" opacity=".9"/>
   ${i===2?'<path d="'+fan(a-.07,d*.45)+'" fill="'+ink+'"/>':''}`
 })
 const grain=mini?'':seq(i===1?670:330,j=>{
  const r=18+(j*31)%198,t=i===1?(.82*Math.sin(j*.16)+j*2.183):j*2.399
  const [x,y]=polar(t,r).split(' ')
  return `<ellipse cx="${x}" cy="${y}" rx="${i===1?2.7:1.3}" ry="${i===1?1.94:.72}" transform="rotate(${j*37%180} ${x} ${y})" fill="${j%4?ink:pale}" opacity="${i===1?.81:.38}"/>`
 })
 const grooves=mini?'':seq(85,j=>`<path d="M${polar(j*.07392+.6,18)}Q${polar(j*.07392+.7,83)} ${polar(j*.07392-.27,255)}" stroke="${j%2?ink:pale}" stroke-width=".8" fill="none" opacity=".33"/>`)
 const opening=top?'':`<path d="${s.mouth}" fill="url(#${id}lip)" stroke="${ink}" stroke-width="19" opacity=".54"/>
  <path d="${s.mouth}" fill="url(#${id}lip)" stroke="${pale}" stroke-width="14"/>
  <path d="${s.mouth}" fill="none" stroke="${deep}" stroke-width="1.7"/>
  <path d="${s.mouth}" fill="none" stroke="${ink}" stroke-dasharray="1.4 5" stroke-width="4" opacity=".32"/>`
 const marks=top||mini?'':`<g aria-hidden="true">
 <g fill="none" stroke-linejoin="round">
  <path d="M172 145L104 27H42M134 233L91 305H42" stroke="#fffdf3" stroke-width="6"/>
  <path d="M172 145L104 27H42M134 233L91 305H42" stroke="#213b3e" stroke-width="2"/>
 </g>
 <g fill="#213b3e" stroke="#fffdf3" stroke-width="2"><circle cx="172" cy="145" r="5"/><circle cx="134" cy="233" r="5"/><circle cx="28" cy="27" r="20"/><circle cx="28" cy="305" r="20"/></g>
 <g fill="#fffdf3" text-anchor="middle" font-family="monospace" font-size="23" font-weight="bold"><text x="28" y="35">A</text><text x="28" y="313">B</text></g></g>`
 return art(alt,box,`<defs>
 <clipPath id="${id}cut"><path d="${body}"/></clipPath>
 <radialGradient id="${id}finish" cx=".4" cy=".29" r=".68"><stop stop-color="${pale}" stop-opacity=".65"/><stop offset=".46" stop-color="${pale}" stop-opacity="0"/><stop offset=".84" stop-color="${ink}" stop-opacity=".41"/><stop offset=".94" stop-color="${mid}" stop-opacity=".34"/><stop offset="1" stop-color="${light}" stop-opacity=".52"/></radialGradient>
 <linearGradient id="${id}lip" x1="0" y1=".2" x2=".86" y2=".7"><stop stop-color="${ink}"/><stop offset=".46" stop-color="${ink}"/><stop offset=".75" stop-color="${mid}"/><stop offset="1" stop-color="${pale}"/></linearGradient>
 </defs>
 ${brush}
 <g clip-path="url(#${id}cut)">
 ${daubs}${grooves}${grain}
 <path d="${body}" fill="url(#${id}finish)" stroke="${ink}" stroke-width="4.5"/>
 <g fill="none" stroke-linecap="round">
  <path d="M${spiral}" stroke="${pale}" opacity=".65" stroke-width="9" transform="translate(-3 -3)"/>
  <path d="M${spiral}" stroke="${deep}" opacity=".58" stroke-width="6"/>
  <path d="M${spiral}" stroke="${ink}" stroke-width="2.5"/>
  ${i===1?'<path d="M'+spiral+'" stroke="'+ink+'" stroke-width="4" stroke-dasharray="2 9" transform="translate(-3 -4)"/>':''}
 </g>
 ${opening}
 </g>${marks}`)
}
function ridge(i){
 const s=sheets[i],[ink,deep,mid,light,pale]=s.hue
 const xBands=seq(9,k=>{
  const x=k*29-24
  return `<path d="M${x} -8q27 70 8 98t0 128" fill="none" stroke="${k%3?mid:deep}" stroke-width="${i===1?3:13}" opacity="${i===1?.4:1}"/>
  <path d="M${x+8} -8q27 70 8 98t0 128" fill="none" stroke="${i===2?ink:deep}" stroke-width="${i===2?4:1.5}"/>`
 })
 return art('Circular view. '+s.detail,'0 0 208 208',`<defs><clipPath id="roundCut"><circle cx="104" cy="104" r="98"/></clipPath>
 <linearGradient id="relief" x1="0" y1="0" x2="0" y2="1">
 ${[[0,ink,.32],[.2,pale,.28],[.33,ink,.48],[.46,pale,.67],[.52,mid,.11],[.65,ink,.68],[.72,pale,.39],[1,ink,.4]].map(([p,hue,a])=>`<stop offset="${p}" stop-color="${hue}" stop-opacity="${a}"/>`).join('')}
 </linearGradient></defs>
 <circle cx="104" cy="104" r="102" fill="none" stroke="${ink}" stroke-width="1.5"/>
 <g clip-path="url(#roundCut)"><g transform="rotate(-24 104 104)">
 <rect x="-4" y="-4" width="216" height="216" fill="${light}"/>${xBands}
 ${seq(260,k=>`<circle cx="${(k*37)%201}" cy="${(k*k*73)%213}" r="${i===1?2.65:1}" fill="${k%4?deep:pale}" opacity="${i===1?.94:.49}"/>`)}
 <rect y="0" width="208" height="208" fill="url(#relief)"/>
 ${seq(43,j=>`<path d="M-4 ${j*5}q108 -6 218 1" fill="none" stroke="${j%2?pale:ink}" stroke-width=".8" opacity=".32"/>`)}
 </g></g>`)
}
function refresh(){
 mark()
 const s=sheets[chosen],button=options[chosen],flat=challenge.checked,name=button.querySelector('.specName').textContent
 stage.dataset.silhouette=String(flat)
 if(flat)document.querySelector('#cue').textContent=mode==='p'?'Print the silhouette with its two color details. Use the lines below for a sketch or a note.':'Only the outline remains in the main drawing. Compare it with the two color details. Turn silhouettes off to see where A and B point.'
 const put=(sel,text)=>{find(sel).textContent=text}
 put('#use',({w:'Reference collection',m:'Pocket card',d:'Drawing index',p:'Classroom plate'})[mode])
 put('#sheetNumber',button.dataset.number)
 put('#shellName',name)
 put('#aspect',flat?'Whole shell in silhouette':'Whole shell and opening')
 put('#profile',s.side)
 put('#coilText',s.above)
 put('#ridgeText',s.detail)
 put('#activity',flat?'Trace the outline. Use the two colored details to identify the shell.':s.hint)
 find('#drawing').innerHTML=conch(chosen,'shell',false,false,flat)
 find('#coil').innerHTML=conch(chosen,'plan',true)
 find('#ridge').innerHTML=ridge(chosen)
 options.forEach((btn,j)=>{btn.querySelector('.mini').innerHTML=conch(j,'tab'+j,false,true,flat)})
 put('.vocal',button.dataset.number+' '+name+'. '+find('#aspect').textContent+'. '+s.side)
}
