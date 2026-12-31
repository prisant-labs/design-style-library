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
const palette=[
 ['#452044','#68325c','#de5739','#faaa54','#ffedc7'],
 ['#063e41','#126461','#d85c31','#56c1a6','#ffefca'],
 ['#7a2d23','#b0482c','#13394c','#f2a152','#fff0cb'],
 ['#142444','#274675','#ca5246','#c8d5ed','#fff5d4'],
 ['#354325','#556030','#aa3721','#e2bc5e','#fff0c9']
]
const shifts=[3,-4,12,3,-6,5,1,-7,2,9,-3,6,-11,-4,2,7,-4,4,-7,8,-3,4,-9,3,5,-5,7,-1,4,-7,3,7]
function times(n,fn){return Array.from({length:n},(_,i)=>fn(i)).join('')}
function weave(i,id,straight){
 const [shadow,base,detail,accent,cream]=palette[i]
 // Each mark belongs to a single three-unit strand. Its x never changes.
 const marks=times(32,j=>{
  const r=Math.abs(15.5-j),x=3*j
  const shift=straight?0:shifts[j]
  const extent=Math.round((84-5.25*r)/3)*3
  const layers=[[extent,cream],[extent-33,base],[extent-39,detail],[extent-66,accent]]
  return `<g transform="translate(${x} ${96+shift})">${layers.map(([h,fill])=>h>0?`<path fill="${fill}" d="M0 -${h}h3.25v${h*2}H0Z"/>`:'').join('')}</g>`
 })
 return `<pattern id="${id}tile" width="96" height="192" patternUnits="userSpaceOnUse">
 <rect width="96" height="192" fill="${base}"/>${marks}
 </pattern>
 <pattern id="${id}yarn" width="12" height="6" patternUnits="userSpaceOnUse">
 <path d="M.7 0v6M3.7 0v6M6.7 0v6M9.7 0v6" stroke="${cream}" opacity=".26" stroke-width=".73"/>
 <path d="M2.5 0v6M5.5 0v6M8.5 0v6M11.5 0v6" stroke="${shadow}" opacity=".42" stroke-width=".78"/>
 <path d="M0 1h3m3 0h3M3 4h3m3 0h3" stroke="${cream}" opacity=".32" stroke-width=".87"/>
 <path d="M3 1h3m3 0h3M0 4h3m3 0h3" stroke="${shadow}" opacity=".3" stroke-width=".75"/>
 </pattern>`
}
function fillets(i,dist,height){
 const [shadow,base,detail,accent,cream]=palette[i]
 return `<g class="sideBands" fill="${accent}"><rect x="3" y="0" width="7" height="${height}"/><rect x="${dist-10}" y="0" width="7" height="${height}"/></g>
 <path d="M13 0v${height}M${dist-13} 0v${height}" stroke="${cream}" stroke-width="1.5"/>`
}
function sample(i,id,straight,close,name){
 const [shadow,base]=palette[i]
 const desc=close?`role="img" aria-label="Tip of a cream diamond between two continuous vertical stripes on ${name}. ${straight?'The color follows a regular staircase.':'The color ends at uneven heights from one thread to the next.'}"`:'aria-hidden="true"'
 return `<svg width="100%" viewBox="0 0 132 ${close?78:192}" ${desc}>
 <defs>${weave(i,id,straight)}</defs>
 <rect width="132" height="192" fill="${shadow}"/>
 <svg aria-hidden="true" x="18" width="96" height="192"><rect height="192" width="96" fill="url(#${id}tile)"/></svg>
 ${fillets(i,132,192)}
 <rect width="132" height="192" fill="url(#${id}yarn)"/>
 </svg>`
}
function bindery(thread){
 return `<rect width="548" height="636" fill="#dbccb5"/>
 <rect width="548" height="636" fill="url(#wood)"/>
 <g transform="translate(61 72) rotate(9)">
 <path d="M-8 0H8V218L0 251L-8 218Z" fill="#f1dec2"/>
 <path d="M-2 242H2L0 251Z" fill="#181916"/>
 <path d="M-8 0H8V218H-8Z" fill="#9d3c20"/>
 <path d="M-3 0H4V218H-3Z" fill="#ce5c27"/>
 <rect x="-8" width="16" height="22" fill="#523529"/><path d="M-8 21H8M-8 32H8" stroke="#ddb269" stroke-width="4"/>
 </g>
 <g transform="translate(507 172) rotate(-18)">
 <path d="M-37 -52H37V52H-37Z" fill="${thread}"/>
 ${times(43,j=>`<path d="M-37 ${-49+j*2.3}q40 ${4*Math.sin(j*.7)} 74 0" stroke="${j%2?'#fff9db':'#25120c'}" fill="none" opacity=".4"/>`)}
 <rect x="-37" y="-52" width="74" height="104" fill="url(#wrap)"/>
 <rect x="-46" y="-61" width="92" height="14" rx="6" fill="#955d36"/>
 <rect x="-46" y="47" width="92" height="14" rx="6" fill="#98582e"/>
 <path d="M-39 -56H36M-39 52H36" stroke="#d79f67" stroke-width="5"/>
 <path d="M-14 18C78 57 -92 128 -20 172S33 255 -12 290" stroke="${thread}" stroke-width="3.7" fill="none"/>
 </g>
 <g transform="translate(38 462) rotate(9)">
 <path d="M-11 34Q-17 -81 14 -151Q9 2 2 34ZM13 34Q20 -74 -14 -151Q-11 -58 -4 34Z" stroke="#4c574f" fill="#9d9f93" stroke-width="1.8"/>
 <path d="M-11 34L-18 68M13 34L19 68" fill="none" stroke="#835827" stroke-width="8"/>
 <g fill="none" stroke="#99692b" stroke-width="8"><ellipse cx="-23" cy="100" rx="21" ry="35"/><ellipse cx="23" cy="100" rx="21" ry="35"/></g>
 <g fill="none" stroke="#f0c578" stroke-width="2"><ellipse cx="-23" cy="100" rx="21" ry="35"/><ellipse cx="23" cy="100" rx="21" ry="35"/></g>
 <circle r="7" fill="#ecc475" stroke="#473523" stroke-width="2"/><path d="M-2 -3L2 3" stroke="#473523" stroke-width="2"/>
 </g>`
}
function book(i,straight,name){
 const [shadow,base,detail,accent,cream]=palette[i]
 const photo=mode==='w'||mode==='m'
 const label=`Warp Notes in dark type on a cream label. ${name} cover. ${straight?'Regular stepped edges.':'Staggered dye edges.'} Vertical side stripes run parallel to the spine.`
 const box=mode==='w'?'0 0 548 636':mode==='m'?'53 24 443 592':'80 48 388 530'
 return `<svg width="100%" role="img" aria-label="${label}" viewBox="${box}">
 <defs>
 ${weave(i,'book',straight)}
 <pattern id="wood" patternUnits="userSpaceOnUse" width="282" height="78">
 ${times(15,j=>`<path d="M0 ${j*5}Q136 ${j*5-19+23*Math.cos(j*70)} 282 ${j*5}" stroke="${j%2?'#fffdf1':'#624125'}" stroke-width="${j%3?1:2.2}" fill="none" opacity=".1"/>`)}
 </pattern>
 <linearGradient id="wrap"><stop stop-opacity=".3"/><stop offset=".37" stop-color="white" stop-opacity=".2"/><stop offset=".7" stop-opacity=".02"/><stop offset="1" stop-opacity=".47"/></linearGradient>
 <linearGradient id="hinge"><stop stop-opacity=".75"/><stop offset=".32" stop-color="${cream}" stop-opacity=".12"/><stop offset=".73" stop-opacity=".27"/><stop offset=".88" stop-opacity=".55"/><stop offset="1" stop-opacity="0"/></linearGradient>
 <clipPath id="clothCut"><rect width="384" height="528" rx="10"/></clipPath>
 </defs>
 ${photo?bindery(detail):''}
 <g transform="translate(82 49)">
 ${photo?`${times(10,k=>`<rect x="${k*1.55}" y="${19+k*2.4}" width="390" height="529" rx="16" fill="#53341b" opacity=".055"/>`)}
 <rect x="1" y="22" width="384" height="525" rx="11" fill="${shadow}"/>
 <rect x="8" y="29" width="372" height="512" rx="5" fill="#f4e6c2"/>
 ${times(4,j=>`<path d="M15 ${527+j*3}h361" stroke="#a39070" stroke-width="1"/>`)}
 <path d="M323 533h23v43l-12 -9 -11 9Z" fill="${detail}"/>`:''}
 <g clip-path="url(#clothCut)">
 <rect width="384" height="528" fill="${shadow}"/>
 <g transform="translate(60 0)">
 <rect width="96" height="528" fill="url(#booktile)"/>
 <rect x="96" y="-96" width="96" height="650" transform="translate(0 96)" fill="url(#booktile)"/>
 <rect x="192" width="96" height="528" fill="url(#booktile)"/>
 </g>
 <g transform="translate(42)">${fillets(i,324,528)}</g>
 <rect width="384" height="528" fill="url(#bookyarn)"/>
 <rect width="34" height="528" fill="url(#hinge)"/>
 <path d="M12 0v528" stroke="${cream}" stroke-opacity=".33" stroke-dasharray="4 4" stroke-width="1.7"/>
 <path d="M375 0v528" stroke="${shadow}" stroke-opacity=".53" stroke-width="5"/>
 </g>
 <g class="paperTitle" transform="translate(79 135)">
 <rect x="3" y="6" width="250" height="205" fill="#190e0c" opacity=".32"/>
 <rect width="250" height="205" fill="#fff6dc"/>
 <rect x="8" y="8" width="234" height="189" stroke="#202321" stroke-width="1.7" fill="none"/>
 <g fill="#202321" font-family="system-ui,sans-serif" text-anchor="middle">
 <text x="125" y="84" font-size="63" font-weight="750" letter-spacing="-3">Warp</text>
 <text x="125" y="142" font-size="63" font-weight="750" letter-spacing="-3">Notes</text>
 <path d="M62 169h38m50 0h38" stroke="#202321" stroke-width="2"/>
 <path d="M125 155l8 14 -8 14 -8 -14Z"/>
 </g></g>
 </g></svg>`
}
function refresh(){
 mark()
 const straight=challenge.checked,button=options[chosen]
 const name=button.querySelector('.swatchName').textContent
 const title=button.dataset.number+' '+name
 stage.dataset.aligned=String(straight)
 find('#format').textContent=({w:'Cover workshop',m:'Pocket proof',d:'Swatch desk',p:'Cover proof'})[mode]
 find('#swatchTitle').textContent=mode==='p'?'Cover samples':'Choose cloth'
 find('#clothTitle').textContent=title
 find('#notebook').innerHTML=book(chosen,straight,name)
 find('#loupe').innerHTML=sample(chosen,'detail',straight,true,name)
 options.forEach((btn,i)=>{btn.querySelector('.sample').innerHTML=sample(i,'swatch'+i,straight,false)})
 const edge=straight?'Aligned dye edges':'Staggered dye edges'
 const caption=straight?'The cream follows regular steps up to the tip. Turn off alignment to let the ends vary along the warp.':'On neighboring strands, the cream ends a little higher or lower. Follow the same tip up the cover.'
 find('#edgeState').textContent=edge
 find('#edgeCaption').textContent=mode==='p'&&straight?'The cream follows even steps. Compare the regular outline with the two straight stripes.':caption
 find('.vocal').textContent=title+' cover. '+edge+'. The title stays on a plain label.'
}
