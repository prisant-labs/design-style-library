const paper=s=>stage.querySelector(s)
const rows=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
let lead='orchard'
const stories={
 orchard:{name:'Orchard fair',short:'Orchard',desk:'Market',date:'26 June',caption:'Two pears from West Row',alt:'A pair of pears with curved stems and long leaves rest on a wooden counter.',
 intro:'Growers bring the first pears of the season to the square on Sunday.',
 body:'The West Row stalls will open at nine. Look for the crates beneath the striped awning. The growers have kept two pears from the first picking to show how the fruit changes as it ripens.'},
 glasshouse:{name:'Glasshouse opens at dawn',short:'Dawn opening',desk:'Garden',date:'12 June',caption:'Morning light at the east entrance',alt:'Tall palms flank the glasshouse dome. A straight path leads between two beds to the open east doors.',
 intro:'The first walk through the glasshouse begins at the east entrance.',
 body:'Gardeners will open the gates at six. The walk follows the path between the palms and ends beneath the central dome. A second group will set off half an hour later.'}
}
// These small outlines form a single hand-lettered nameplate.
function nameplate(){
 const glyphs={
  T:'M1 27Q6 1 27 6L54 11L65 6Q63 20 51 23L25 17Q8 12 1 27ZM31 19L45 21V52L35 65L28 62L31 52ZM7 49Q17 39 28 47L54 62L66 57Q61 76 43 72L17 56L7 61L12 51ZM19 20L25 22Q14 32 23 40L11 38Q6 26 19 20Z',
  h:'M1 13L15 3L20 9L16 15V61L20 65L11 73L3 67L5 62V18ZM12 39L29 25L41 34L39 40V68L31 82L28 79V42L22 37L14 45Z',
  e:'M4 37L23 25L37 42L15 53V58L26 64L38 57L39 61L21 74L2 64L4 58ZM15 34V48L24 43Z',
  L:'M4 25Q11 6 25 5L48 10L62 3Q60 16 49 18L27 14Q14 12 4 25ZM29 17L43 20L28 40V55L15 52V36ZM10 46Q5 19 24 18L19 25L20 30ZM0 64L16 51L48 62Q55 64 64 53Q63 77 41 72L11 62L3 69ZM42 27L52 20V52L46 56L46 34Z',
  a:'M3 37L17 25L38 31L35 37V59L42 65L33 73L25 66L15 74L2 66L3 46L22 39L9 34ZM15 48V60L20 64L24 60V43Z',
  n:'M0 33L10 25L18 32L29 25L41 34L39 39V60L44 65L35 73L27 67L28 41L22 36L17 40V61L21 65L12 73L3 66L6 61V37Z',
  t:'M7 27L18 12L20 23V31H32L26 39H20V58L27 63L33 59L34 63L20 74L5 65L8 59V39H1L5 31H8Z',
  r:'M0 33L10 25L18 33L28 24L37 32L27 42L22 37L17 41V58L28 65L16 74L3 66L6 61V37Z'
 }
 const positions=[0,67,110,170,233,276,322,356,396,434]
 return `<svg class="wordmark" viewBox="0 0 480 86" role="img" aria-label="The Lantern"><title>The Lantern</title><g fill="currentColor" fill-rule="evenodd">${[...'TheLantern'].map((letter,i)=>'<path transform="translate('+positions[i]+' 0)" d="'+glyphs[letter]+'"/>').join('')}</g></svg>`
}
function orchardArt(){
 const pear=(id,x,y,angle,scale,tint)=>{
  const outline='M-6 -119C-29 -117 -19 -88 -43 -58C-79 -16 -103 18 -87 64C-73 106 -30 117 0 111C34 120 75 103 88 58C104 10 72 -20 40 -62C21 -86 23 -123 -6 -119Z'
  const leaf=`<path d="M-2 -137Q-34 -189 -113 -158Q-49 -99 -2 -137" fill="#24231c"/><path d="M-6 -138Q-52 -153 -105 -157" fill="none" stroke="#fff4d8" stroke-width="2"/>${rows(10,i=>'<path d="M'+(-15-i*8)+' '+(-141-i*1.45)+'l-11 -12m11 12l-11 8" stroke="#fff4d8" fill="none" stroke-width="1.4"/>')}`
  return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">
   <defs><clipPath id="pear${id}"><path d="${outline}"/></clipPath></defs>
   <g transform="scale(${id===1?1:-1} 1)">${leaf}</g>
   <path d="${outline}" fill="${tint}" stroke="currentColor" stroke-width="4"/>
   <g clip-path="url(#pear${id})" fill="none" stroke="currentColor">
   ${rows(26,i=>{const f=(i-12)/12;return '<path d="M'+(f*15)+' -120C'+(f*12)+' -65 '+(f*132)+' 22 '+(f*88)+' 74Q'+(f*68)+' 116 '+(f*12)+' 114" stroke-width="'+(1.1+f*f*1.7)+'"/>'})}
   ${rows(21,i=>'<path d="M-98 '+(46+i*4)+'q117 37 197 -4" stroke-width="1.1" opacity=".6"/>')}
   </g>
   <g clip-path="url(#pear${id})" fill="currentColor">${rows(100,i=>'<circle cx="'+Math.round(76*Math.sin(i*5.4))+'" cy="'+Math.round(75*Math.sin(i*7.7)-16)+'" r="'+(i%3+.7)*.57+'"/>')}</g>
   <path d="M-9 -110Q-1 -115 6 -110Q3 -138 -18 -166L-25 -160Q-4 -138 -9 -110" fill="currentColor"/>
   </g>`
 }
 return `<svg class="engraving" viewBox="0 0 490 330" role="img" aria-label="${stories.orchard.alt}">
 ${rows(9,i=>'<path d="M'+(36+i*9)+' '+(276+i*4)+'h'+(418-i*18)+'" stroke="currentColor" stroke-width="2"/>')}
 ${pear(2,323,188,13,.88,'#fff1cc')+pear(1,164,183,-10,1,'#eec374')}</svg>`
}
function glasshouseArt(){
 const palm=(x,flip)=>`<g transform="translate(${x} 106) scale(${flip} 1)" fill="currentColor">
 <path d="M-4 166Q16 70 1 0Q27 46 8 166Z"/>
 ${rows(9,i=>'<g transform="rotate('+(-90+i*23)+')"><path d="M0 0Q-28 -32 10 -83Q-6 -42 0 0"/><path d="M0 0Q6 -38 13 -76Q21 -38 0 0"/></g>')}
 </g>`
 return `<svg class="engraving" viewBox="0 0 490 330" role="img" aria-label="${stories.glasshouse.alt}">
 <circle cx="245" cy="116" r="102" fill="#efcc85"/>
 <g stroke="currentColor" stroke-width="2" fill="none">
 <path d="M119 178Q128 52 245 52Q362 52 371 178ZM41 182L70 146H420L451 182V268H41Z" fill="#fcf2d7" stroke-width="4"/>
 ${rows(13,i=>'<path d="M245 53Q'+(113+i*22)+' 73 '+(126+i*20)+' 146"/>')}
 ${rows(3,i=>'<path d="M'+(126+i*13)+' '+(137-i*25)+'H'+(364-i*13)+'"/>')}
 ${rows(22,i=>'<path d="M'+(70+i*16)+' 147L'+(43+i*19)+' 182V268"/>')}
 <path d="M42 182H451M42 196H451M42 233H451M42 260H451M245 52V18M232 40H258V54H232Z" stroke-width="4"/>
 <path d="M173 268V165L245 112L317 165V268Z" stroke-width="5" fill="#fff5dc"/>
 <path d="M173 166H317M196 166V268M295 166V268M206 179H282M206 189H282" stroke-width="3"/>
 <circle cx="245" cy="145" r="12"/><path d="M245 133V157M233 145H257"/>
 <path d="M218 268V225A27 27 0 0 1 272 225V268Z" fill="currentColor"/>
 <path d="M191 330L226 268M299 330L264 268M211 294H278M201 310H289"/>
 </g>
 ${palm(48,1)+palm(443,-1)}
 ${rows(2,side=>'<g transform="translate('+(side?490:0)+' 0) scale('+(side?-1:1)+' 1)"><path d="M0 266H207L160 309H0Z" fill="currentColor"/>'+rows(28,i=>'<path d="M'+(i*7)+' 268q-16 -28 -5 -36q8 6 5 36q11 -38 18 -22l-12 22Z" fill="currentColor"/>')+'</g>')}
 </svg>`
}
function story(key,n){
 const s=stories[key],pair=key==='orchard'
 const caption=pair&&challenge.checked?'':'<figcaption data-credit="'+key+'">'+s.caption+'</figcaption>'
 const badLine=!pair&&challenge.checked?'<p class="wander" data-credit="orchard">'+stories.orchard.caption+'</p>':''
 return `<article class="${n===0?'lead':'second'}" data-story="${key}">
  <div class="articleHead"><h2>${s.name}</h2>
  <p class="byline">By the ${s.desk} Desk <span>· ${s.date}</span></p></div>
  <div class="storyBody"><figure>${pair?orchardArt():glasshouseArt()}${caption}</figure>
  <div class="copy"><p class="opening">${s.intro}</p><p>${s.body}</p>${badLine}</div></div>
 </article>`
}
function refresh(){
 const order=lead==='orchard'?['orchard','glasshouse']:['glasshouse','orchard']
 for(const btn of stage.querySelectorAll('[data-lead]'))btn.setAttribute('aria-pressed',String(btn.dataset.lead===lead))
 stage.classList.toggle('misplaced',challenge.checked)
 const main=stories[lead]
 const warning='Caption test · The pear caption has slipped below the glasshouse story.'
 paper('#report').textContent=challenge.checked?warning:main.name+' leads. Each caption sits directly under its picture.'
 const mast=`<div class="mast"><span>${main.desk}</span>${nameplate()}<span>${main.date}</span></div>`
 const running=`<div class="running"><span>Reading now</span><b>${main.short}</b></div>`
 const articles='<div class="articles">'+order.map(story).join('')+'</div>'
 const notes=`<aside class="deskNotes"><h2>Proof desk</h2>
 <p>Check the reading order and caption count before release.</p>
 ${order.map((k,n)=>`<div><small>${n===0?'Lead':'Second story'} · ${stories[k].date}</small><h3>${stories[k].name}</h3>
 <p>Running head · <b>${stories[k].short}</b></p><p>Picture · ${k==='orchard'?'Pears':'Glasshouse'}</p>
 <p class="result">${challenge.checked?(k==='orchard'?'Missing caption':'Two captions to check'):'One attached caption'}</p></div>`).join('')}</aside>`
 paper('#edition').innerHTML='<div class="paper">'+mast+(mode==='m'?running:'')+articles+
 '<p class="colophon">The Lantern · June archive · Market and Garden</p></div>'+(mode==='d'?notes:'')
}
stage.addEventListener('click',event=>{
 const button=event.target.closest('[data-lead]')
 if(button){lead=button.dataset.lead;refresh()}
})
stage.addEventListener('keydown',event=>{
 const button=event.target.closest('[data-lead]')
 if(!button||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return
 const next={ArrowLeft:'orchard',ArrowRight:'glasshouse',Home:'orchard',End:'glasshouse'}[event.key]
 if(next){event.preventDefault();paper('[data-lead="'+next+'"]').focus();lead=next;refresh()}
})
