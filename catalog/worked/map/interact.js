const stations=['Mill','Park','Market','Elm','Ridge']
let loc=2,dir=1
const onMap=s=>stage.querySelector(s)
const order=()=>dir===1?[0,1,2,3,4]:[4,3,2,1,0]
const code=i=>'B'+(i+1)
const nextStop=()=>stations[loc+dir]?'Next · '+stations[loc+dir]:'End of the line'
function symbol(x,y,n,change,now){
 return `<g transform="translate(${x} ${y})">
 ${change?'<circle data-interchange="Market" r="23" fill="var(--sheet)" stroke="var(--navy)" stroke-width="4"/>':''}
 <circle r="16" fill="var(--sheet)" stroke="var(--navy)" stroke-width="3.8"/>
 <text y="7" font-weight="780" font-size="20">${n}</text>
 ${now?'<path data-triangle="'+code(n-1)+'" d="M-13 -50H13L0 -29Z" fill="var(--flag)" stroke="var(--navy)" stroke-width="2"/>':''}
 </g>`
}
function network(){
 const b=[[51,72],[151,72],[280,159],[409,246],[509,246]]
 const tide=[[51,246],[151,246],[409,72],[509,72]]
 const words=['Pier','Arts','Yard','Cove']
 return `<section class="network">
 <div class="subhead"><h2>Port Glass</h2><span>Network map</span></div>
 <svg viewBox="0 0 560 316" class="diagram" role="img" aria-label="Port Glass. Solid Tide runs Pier, Arts, Market, Yard, Cove. Dashed Hill runs Mill, Park, Market, Elm, Ridge. Double ring at Market. Current stop is ${stations[loc]}.">
 <defs><pattern id="mesh" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M28 0H0V28" stroke="#a5afac" opacity=".26" fill="none"/></pattern></defs>
 <rect width="560" height="316" fill="url(#mesh)"/>
 <path d="M-6 191C62 166 99 218 166 185S286 109 377 145S485 185 567 147" stroke="var(--water)" stroke-width="22" fill="none"/>
 <g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="14">
 <path d="M51 246H193L367 72H509" stroke="var(--tide)"/>
 <path d="M51 72H193L367 246H509" stroke="var(--hill)"/>
 <path d="M51 72H193L367 246H509" stroke="var(--sheet)" stroke-width="5" stroke-linecap="butt" stroke-dasharray="13 10"/>
 </g>
 ${tide.map(([x,y],i)=>symbol(x,y,i<2?i+1:i+2,false,false)+'<text x="'+x+'" y="'+(y+47)+'">'+words[i]+'</text>').join('')}
 ${b.map(([x,y],i)=>symbol(x,y,i+1,i===2,loc===i)+'<text x="'+x+'" y="'+(y+(i===2?85:47))+'">'+stations[i]+'</text>').join('')}
 </svg>
 <p class="tideInfo"><b>A · Tide</b> Pier, Arts, Market, Yard, Cove</p>
 </section>`
}
function strip(){
 return `<section class="strip"><div class="subhead"><h2>Hill line</h2><span>To ${stations[order()[4]]} →</span></div>
 <svg viewBox="0 -18 560 202" class="diagram" role="img" aria-label="Hill route to ${stations[order()[4]]}. Current stop ${stations[loc]}. Change for Tide at Market.">
 <path d="M280 74V121L310 151H361" stroke="var(--tide)" stroke-width="9" fill="none" stroke-linejoin="round"/>
 <path d="M49 74H511" stroke="var(--hill)" stroke-width="15"/>
 <path d="M49 74H511" stroke="var(--sheet)" stroke-width="5" stroke-dasharray="12 9"/>
 ${order().map((i,j)=>symbol(48+j*116,74,i+1,i===2,loc===i)+'<text x="'+(48+j*116)+'" y="'+(i===2?13:124)+'">'+stations[i]+'</text>').join('')}
 <text x="438" y="159" fill="var(--tide)" style="font-size:22px">A · Tide</text>
 </svg></section>`
}
function stops(){
 return `<section class="stoplist"><div class="subhead"><h2>Choose a stop</h2><span>To ${stations[order()[4]]}</span></div>
 <ol>${order().map(i=>`<li><button type="button" data-stop="${i}" aria-pressed="${i===loc}" aria-label="${code(i)} ${stations[i]}${i===2?', change for Tide':''}${i===loc?', current stop':''}">
 <span class="id">${code(i)}</span><span class="track" aria-hidden="true"><i class="${i===2?'ring':'spot'}"></i></span>
 <span class="stopname">${stations[i]}${i===2?'<small>Change here · A Tide</small>':''}</span>
 ${loc===i?'<b class="now"><i class="here"></i>Now</b>':''}
 </button></li>`).join('')}</ol></section>`
}
function refresh(){
 const end=order()[4],left=Math.abs(end-loc),market=(2-loc)*dir
 const change=market>0?'Change at Market for Tide.':market===0?'Change here for Tide.':'You have passed Market.'
 stage.classList.toggle('oneInk',challenge.checked)
 onMap('#journey').innerHTML=`<div class="route"><b>B</b><span>Hill to ${stations[end]}</span></div>
 <div class="where"><span>Now · ${code(loc)}</span><strong>${stations[loc]}</strong></div>
 <div class="next"><strong>${nextStop()}</strong><span>${left} ${left===1?'stop':'stops'} left · ${change}</span></div>`
 for(const b of stage.querySelectorAll('[data-move]'))b.setAttribute('aria-disabled',String(!stations[loc+dir*Number(b.dataset.move)]))
 onMap('#atlas').innerHTML=mode==='w'?network()+stops():mode==='m'?stops():mode==='d'?strip()+'<div class="dispatch">'+stops()+network()+'</div>':strip()+'<div class="crease">Fold here</div><div class="pocket">'+network()+stops()+'</div>'
}
function setStop(n,focus=false){
 if(!stations[n])return
 loc=n;refresh()
 if(focus)onMap('[data-stop="'+loc+'"]').focus({preventScroll:true})
}
stage.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b||b.getAttribute('aria-disabled')==='true')return
 if(b.id==='turn'){dir=-dir;refresh()}
 else if(b.hasAttribute('data-move'))setStop(loc+dir*Number(b.dataset.move))
 else if(b.hasAttribute('data-stop'))setStop(Number(b.dataset.stop),true)
})
stage.addEventListener('keydown',e=>{
 const b=e.target.closest('[data-stop]')
 if(!b||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return
 const i=Number(b.dataset.stop)
 const n={ArrowRight:i+dir,ArrowDown:i+dir,ArrowLeft:i-dir,ArrowUp:i-dir,Home:order()[0],End:order()[4]}[e.key]
 if(n===undefined)return
 e.preventDefault()
 if(stations[n]){setStop(n,true);document.activeElement.scrollIntoView({block:'nearest'})}
})
