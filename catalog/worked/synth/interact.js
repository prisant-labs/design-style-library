const part=s=>stage.querySelector(s)
let frame=4
const digits=i=>String(i).padStart(2,'0')
const many=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const views=[
 ['First light','Two hills open onto pink morning light behind a boathouse.','#756890','#f9c6a1','#e5a98d','#ab807e','#574a60','#2d3445',158,103,'M0,108L50,88 134,134 188,115 250,124 314,89 411,109 480,68V190H0Z'],
 ['Reed cove','A low wooded island crosses a green cove. Reeds frame the near shore.','#389699','#dbf6d0','#79c6b6','#72a6a0','#377784','#143f4a',350,63,'M0,93L90,134 158,113 180,136 298,73 361,118 480,56V190H0Z'],
 ['Rock arch','A dark arch frames the lake and terraced red cliffs beyond it.','#517890','#ffe4b7','#59959f','#d88c63','#984935','#4a2b32',211,102,'M0 81H80V116H168L205 155 273 130 315 72H410L421 50H480V190H0Z'],
 ['Sunset inlet','The low sun disappears behind warm ridges. Pines flank the orange reflection.','#763342','#ffa55b','#ef9a50','#b25332','#693e39','#102f31',289,114,'M0,116L48,126 100,91 141,102 207,56 237,73 302,129 399,61 442,76 480,60V190H0Z'],
 ['Snow ridge','A pale snowcap catches the last light above two dark foothills and a blue lake.','#4c7996','#efceb2','#78a1b1','#52677c','#2c4557','#112a37',360,78,'M0,112L48,67 111,103 181,30 225,67 245,54 302,112 366,88 438,135 480,116V190H0Z'],
 ['Moonrise','Stars cross a violet sky above a full moon and a small tent by the water.','#17204b','#936aa4','#504878','#4e4077','#2d315d','#111b35',337,58,'M0,78L109,48 223,130 257,114 300,149 410,95 480,107V190H0Z']
]
function picture(n,uid,preview=false){
 const [name,desc,top,bottom,lake,far,mid,near,sx,sy,peak]=views[n-1]
 const sun=n===6?'#f5f2d8':'#ffecb2'
 const rnd=i=>Math.abs(Math.sin((i+3)*(n+71))*4531)%1
 const gradient=(id,a,b)=>`<linearGradient id="${uid+id}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`
 const pine=(x,y,h)=>`<path transform="translate(${x} ${y}) scale(${h/100})" d="M-2 0V-14L-24 -10L-13 -29L-19 -25L-11 -47L-15 -43L-6 -67L-8 -64L0 -100L8 -64L6 -66L15 -42L10 -46L20 -23L12 -29L24 -11L2 -14V0Z"/>`
 const trees=(start,len,y,count,height)=>many(count,i=>pine(+(start+len*i/count).toFixed(1),y,Math.round(height*(.18+.82*rnd(i+7)))))
 const details=([
  `<path d="M0 208L126 213 153 217H0Z" fill="${near}"/><path d="M39 211V185H100V213ZM104 210V184H128V212Z" fill="${mid}"/><path d="M31 187L68 166 99 166 137 187ZM49 191H70V213H49Z" fill="${near}"/><path d="M79 192H92V201H79Z" fill="${sun}"/>`,
  `<g fill="${near}"><ellipse cx="217" cy="201" rx="117" ry="7"/>${trees(116,206,202,46,53)}${many(42,i=>'<path d="M'+Math.round(rnd(i)*120)+' 300q-4 -42 '+Math.round(35*rnd(i+1)-15)+' -'+Math.round(20+80*rnd(i+2))+'" fill="none" stroke="'+near+'" stroke-width="3"/>')}</g>`,
  `<path d="M0,0H480V50L378,39 316,52 290,45 186,56 136,92 97,161 116,237 155,278 137,300H0Z" fill="${near}"/><path d="M0,0H237L150,23 87,92 59,180 82,215 57,270 0,294Z" fill="${mid}"/>`,
  `<g fill="${near}"><path d="M0 179L138 212 210 237 0 259ZM480 209L429 226 374 266 397 300H480Z"/>${trees(0,144,219,24,94)+pine(53,220,173)+pine(105,223,111)+trees(393,95,267,16,77)+pine(453,265,119)}</g>`,
  `<g fill="${near}"><path d="M0 258Q110 237 210 279L384 300H0Z"/>${trees(0,146,271,26,64)+pine(28,266,128)+pine(78,263,96)}</g>`,
  `<g fill="${near}"><path d="M480 202L418 217 320 262 190 300H480Z"/>${trees(359,133,243,26,97)}</g><path d="M297 267L329 229 347 267Z" fill="#ffd89a"/><path d="M329 229L366 236 385 263 347 267Z" fill="#ed8841"/>`
 ])[n-1]
 return `<svg viewBox="0 0 480 300" class="landscape" ${preview?'aria-hidden="true"':'role="img" aria-label="'+desc+'"'}>
 <defs>${gradient('sky',top,bottom)}${gradient('water',lake,mid)}<radialGradient id="${uid}glow"><stop stop-color="${sun}" stop-opacity=".84"/><stop offset="1" stop-color="${sun}" stop-opacity="0"/></radialGradient></defs>
 <rect width="480" height="186" fill="url(#${uid}sky)"/>
 ${n===6?many(65,i=>'<circle cx="'+Math.round(rnd(2*i)*480)+'" cy="'+Math.round(rnd(2*i+1)*110)+'" r="'+(.55+rnd(i)*.9).toFixed(1)+'" fill="#f9ebcf"/>'):''}
 <circle cx="${sx}" cy="${sy}" r="104" fill="url(#${uid}glow)"/>
 <circle cx="${sx}" cy="${sy}" r="${n===4?50:28}" fill="${sun}"/>
 <path d="${peak}" fill="${far}"/>
 ${n===5?'<path d="M130,83L181,30 225,67 245,54 277,87 246,73 231,92 194,59 192,88 178,56 156,86 157,70Z" fill="#fff3db"/>':''}
 <path d="M0,127L78,109 170,152 226,133 281,157 335,144 387,115 480,144V190H0Z" fill="${mid}"/>
 <path d="M0,157L98,136 212,175 318,169 406,143 480,162V190H0Z" fill="${near}" opacity=".72"/>
 <g fill="${near}">${trees(0,480,185,82,19)}</g>
 <rect y="185" width="480" height="115" fill="url(#${uid}water)"/>
 <g stroke="${sun}" stroke-width="1.4">
 ${many(53,i=>'<path d="M'+Math.round(sx+(rnd(i)-.6)*74)+' '+Math.round(186+(i*7)%112)+'h'+Math.round(6+rnd(i+7)*35)+'" opacity="'+(.25+rnd(i)*.68).toFixed(2)+'"/>')}
 </g>
 <path d="M0 199H75M86 201H131M340 231H441M337 200H393M87 230H176M197 278H267M124 259H195M409 267H480" stroke="${near}" opacity=".43"/>
 ${n!==6?'<path d="M361 33q5 -4 9 1q4 -4 10 -2M334 46q4 -4 7 1q3 -3 8 -1M384 41q4 -3 6 1q4 -4 9 -1" fill="none" stroke="'+near+'" stroke-width="1.6"/>':''}
 ${details}</svg>`
}
function dial(){
 const angle=-130+(frame-1)*52
 return `<div class="bank">
 <div class="readout"><b>Frame</b><span id="number">${digits(frame)}</span></div>
 <div id="dial" role="slider" tabindex="0" aria-label="Frame dial" aria-valuemin="1" aria-valuemax="6" aria-valuenow="${frame}" aria-valuetext="Frame ${frame} of 6 · ${views[frame-1][0]}">
 <svg viewBox="-120 -120 240 240" aria-hidden="true">
 <defs><linearGradient id="steel" x2=".7" y2="1"><stop stop-color="#576067"/><stop offset=".35" stop-color="#eee8db"/><stop offset=".53" stop-color="#989893"/><stop offset=".77" stop-color="#deddd6"/><stop offset="1" stop-color="#646763"/></linearGradient></defs>
 ${many(26,i=>'<path transform="rotate('+(-130+i*10.4)+')" d="M0 -79V-'+(i%5?83:91)+'" stroke="currentColor" stroke-width="'+(i%5?1.5:3)+'"/>')}
 ${many(6,i=>{const t=(-130+i*52)*Math.PI/180;return '<text x="'+104*Math.sin(t)+'" y="'+(6-104*Math.cos(t))+'" text-anchor="middle" font-size="17" font-family="monospace" fill="currentColor">'+digits(i+1)+'</text>'})}
 <circle r="74" stroke="#050606" stroke-width="4" fill="#252828"/>
 <circle r="68" stroke="#87847a" stroke-dasharray="2.6 3.2" stroke-width="8" fill="none"/>
 <circle r="60" fill="url(#steel)" stroke="#171818" stroke-width="2"/>
 ${many(20,i=>'<circle r="'+(i*2.8+2)+'" stroke="#462f18" stroke-opacity=".13" fill="none"/>')}
 <g id="pointer" transform="rotate(${angle})"><path d="M0 -18V-76" stroke="#141614" stroke-width="9" stroke-linecap="round"/><path d="M0 -18V-76" stroke="#ff952c" stroke-width="4.5" stroke-linecap="round"/></g></svg>
 </div>
 <div class="steps"><button type="button" data-adjust="-1" aria-disabled="${frame===1}" aria-label="Previous frame">−</button><span>1 – 6</span><button type="button" data-adjust="1" aria-disabled="${frame===6}" aria-label="Next frame">+</button></div>
 </div>`
}
function keys(){
 return '<div class="keys" role="group" aria-label="Frame keys">'+many(6,i=>`<button type="button" data-key="${i+1}" aria-pressed="${frame===i+1}" aria-label="Frame ${i+1} · ${views[i][0]}"><i aria-hidden="true"></i><b>${digits(i+1)}</b></button>`)+'</div>'
}
function full(){
 return `<figure class="full">${picture(frame,'large')}<figcaption><b>${digits(frame)} · ${views[frame-1][0]}</b><span>${views[frame-1][1]}</span></figcaption>${mode==='m'?`<div class="thumbNav"><button data-thumb-move="-1" aria-disabled="${frame===1}">‹ Previous<small>${views[frame-2]?.[0]||'First frame'}</small></button><button data-thumb-move="1" aria-disabled="${frame===6}">Next ›<small>${views[frame]?.[0]||'Last frame'}</small></button></div>`:''}</figure>`
}
function sheet(){
 return '<section class="roll" aria-label="Contact sheet">'+many(6,i=>`<button type="button" data-thumb="${i+1}" aria-pressed="${frame===i+1}" aria-label="Choose ${views[i][0]}">${picture(i+1,'frame'+i,true)}<span>${digits(i+1)} · ${views[i][0]}</span>${frame===i+1?'<b>Selected</b>':''}</button>`)+'</section>'
}
function refresh(){
 part('#frameStatus').textContent='Frame '+frame+' of 6'
 stage.classList.toggle('covered',challenge.checked)
 const consolePanel='<div class="panel">'+full()+dial()+keys()+'</div>'
 part('#banks').innerHTML=mode==='d'?sheet()+consolePanel:mode==='p'?consolePanel+sheet():consolePanel
}
function setFrame(n,focus){
 if(n<1||n>6)return
 frame=n
 refresh()
 if(focus)part(focus)?.focus({preventScroll:true})
}
function aim(e){
 const box=part('#dial').getBoundingClientRect(),x=e.clientX-box.left-box.width/2,y=e.clientY-box.top-box.height/2
 if(Math.hypot(x,y)<box.width*.09)return
 const a=Math.atan2(x,-y)*180/Math.PI
 setFrame(1+Math.round((Math.max(-130,Math.min(130,a))+130)/52),'#dial')
}
stage.addEventListener('click',e=>{
 if(e.target.closest('#dial')){aim(e);return}
 const touch=e.target.closest('[data-thumb-move]')
 if(touch){setFrame(frame+Number(touch.dataset.thumbMove),'[data-thumb-move="'+touch.dataset.thumbMove+'"]');return}
 const b=e.target.closest('[data-key],[data-thumb],[data-adjust]')
 if(!b)return
 const k=b.dataset
 if(k.adjust)setFrame(frame+(+k.adjust),'[data-adjust="'+k.adjust+'"]')
 else if(k.thumb)setFrame(+k.thumb,'[data-thumb="'+k.thumb+'"]')
 else setFrame(+k.key,'[data-key="'+k.key+'"]')
})
document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||e.repeat||e.target.isContentEditable)return
 const el=e.target.closest('#dial,[data-key],[data-adjust],[data-thumb],[data-thumb-move]')
 const dialFocus=el?.id==='dial'
 let n
 if(/^[1-6]$/.test(e.key)&&part('#shortcuts').checked)n=+e.key
 else if(el)n=({ArrowRight:frame+1,ArrowLeft:frame-1,ArrowUp:frame+(dialFocus?1:-1),ArrowDown:frame+(dialFocus?-1:1),Home:1,End:6})[e.key]
 if(!n||n>6)return
 e.preventDefault()
 const target=dialFocus?'#dial':el?.dataset.thumbMove?'[data-thumb-move="'+el.dataset.thumbMove+'"]':el?.dataset.thumb?'[data-thumb="'+n+'"]':el?.dataset.adjust?'[data-adjust="'+el.dataset.adjust+'"]':el?'[data-key="'+n+'"]':null
 setFrame(n,target)
 if(target)document.activeElement.scrollIntoView({block:'nearest'})
})
