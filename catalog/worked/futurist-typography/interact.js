const plate=stage.querySelector('svg')
const picks=[...stage.querySelectorAll('[data-option]')]
let choice=1
function toggle(id,on){plate.querySelector(id).setAttribute('visibility',on?'visible':'hidden')}
function update(check){
  plate.querySelector('#rise').setAttribute('transform',['translate(163 368) scale(.57 .40)','translate(121 483) rotate(-17)','translate(204 462) rotate(-24) scale(.75 .67)'][choice])
  plate.querySelector('#third').setAttribute('transform',['translate(40 -76)','translate(0 0)','translate(77 11)'][choice])
  toggle('#study-3',!check)
  return 'Tap, skitter, SPLASH, gone. The third word '+['sits level.','rises at 17 degrees.','rises at 24 degrees.'][choice]+(check?' The numbers are hidden.':' Upright numbers show the order.')
}
function refresh(){
  picks.forEach((el,n)=>el.setAttribute('aria-pressed',String(choice===n)))
  const note=update(challenge.checked)
  plate.querySelector('desc').textContent=note
  stage.querySelector('#reading').textContent=note
}
picks.forEach((el,n)=>el.addEventListener('click',()=>{choice=n;refresh()}))
stage.querySelector('#save').addEventListener('click',()=>{
  const file=new Blob([new XMLSerializer().serializeToString(plate)],{type:'image/svg+xml;charset=utf-8'})
  const url=URL.createObjectURL(file)
  const a=document.createElement('a')
  a.href=url
  a.download='futurist-typography-edited.svg'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(url),3000)
})
