const find=s=>stage.querySelector(s)
const keys=[...stage.querySelectorAll('[data-command]')]
const entry=find('#commandInput')
const recent=[]
let tracked=false,scale=1,sequence=0
let seed=71
function next(){seed=(seed*16807)%2147483647;return seed/2147483647}
function drawMoon(){
 const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
 find('.stars').innerHTML=repeat(79,()=>'<use href="#star" transform="translate('+(18+next()*423)+' '+(15+next()*300)+') scale('+(next()*.8+.25)+')"/>')
 find('.rays').innerHTML=repeat(40,i=>'<path transform="rotate('+(9*i+next()*7)+')" d="M0 -18L'+(next()*9-4)+' -'+(31+next()*72)+'"/>')
 const wells=[[0,0,1.18],[56,-61,.73],[-37,-81,.48],[78,-34,.41],[-49,11,.61],[20,73,.8],[79,58,.65],[-41,-40,.35],[43,27,.32]]
 for(let i=0;i<139;i++){
  const angle=next()*6.283,r=29+next()*97
  wells.unshift([r*Math.cos(angle),r*Math.sin(angle),next()*.21+.06])
 }
 find('.craters').innerHTML=wells.map(([x,y,n])=>'<use href="#bowl" transform="translate('+x+' '+y+') rotate('+Math.round(next()*44-22)+') scale('+n+')"/>').join('')
}
function logRow([cmd,reply]){
 const row=document.createElement('li')
 const input=document.createElement('span'),answer=document.createElement('span')
 input.className='typed'
 answer.className='answer'
 input.textContent=cmd
 answer.textContent=reply
 row.classList.toggle('error',reply.startsWith('UNKNOWN '))
 row.append(input,answer)
 return row
}
function refresh(){
 stage.dataset.scale=String(scale)
 stage.dataset.tracked=String(tracked)
 find('.instrumentMode').textContent={w:'Visitor kiosk',m:'Pocket viewer',d:'Operator desk',p:'Observation sheet'}[mode]
 const log=[['OPEN MOON','NORTH VIEW']]
 if(challenge.checked)log.push(['TARK','UNKNOWN TARK'])
 log.push(...recent)
 find('#transcript').replaceChildren(...log.map(logRow))
 find('#entryCount').textContent=log.length+(log.length===1?' entry':' entries')
 find('.world').setAttribute('transform','translate(230 165) scale('+scale+')')
 find('#moonView').textContent=tracked?'MOON 04':'NORTH VIEW'
 find('#moonScale').textContent='SCALE '+scale+'X'
 const summary=(tracked?'Moon 04 with a target ring':'North view')+' at '+scale+'×'
 find('.sky').setAttribute('aria-label',summary+'. Invented crater map with a large hollow near the center.')
 find('.explanation').textContent=mode==='p'?'The frame shows '+summary+'. The log keeps the opening view and up to three recent commands.':
  'The log keeps the opening view and up to three recent commands. Use sample text. Drafts stay off paper.'
 if(challenge.checked){
  document.querySelector('#cue').textContent='TARK fails. Compare its spelling with TRACK. '+guidance[mode]
 }
}
function run(raw){
 const command=raw.trim().toUpperCase()
 if(!command){
  find('.vocal').textContent='Enter a command first.'
  entry.focus()
  return
 }
 let answer
 switch(command){
 case 'OPEN MOON':scale=1;tracked=false;answer='NORTH VIEW';break
 case 'TRACK':tracked=true;answer='MOON 04';break
 case 'ZOOM':scale=2;answer='SCALE 2X';break
 case 'RESET':scale=1;tracked=false;answer='SCALE 1X';break
 default:answer='UNKNOWN '+raw
 }
 recent.push([raw,answer])
 if(recent.length>3)recent.shift()
 refresh()
 find('.vocal').textContent='Step '+(++sequence)+'. '+raw+'. '+answer+'.'
}
function typing(){
 find('.block').hidden=entry.value.length!==0
 find('#send').disabled=!entry.value.trim()
}
function send(){
 const command=entry.value
 if(!command.trim()){entry.focus();return}
 entry.value=''
 typing()
 run(command)
 entry.focus({preventScroll:true})
}
entry.addEventListener('input',typing)
entry.addEventListener('keydown',event=>{
 if(event.key==='Enter'&&!event.isComposing){
  event.preventDefault()
  send()
 }
})
find('#send').addEventListener('click',send)
keys.forEach((button,i)=>{
 button.addEventListener('click',()=>run(button.dataset.command))
 button.addEventListener('keydown',event=>{
  if(event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return
  const index=({ArrowLeft:(i+3)%4,ArrowUp:(i+3)%4,ArrowRight:(i+1)%4,ArrowDown:(i+1)%4,Home:0,End:3})[event.key]
  if(index===undefined)return
  event.preventDefault()
  keys[index].focus()
 })
})
drawMoon()
typing()
