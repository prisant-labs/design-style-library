const plate=stage.querySelector('svg')
const picks=[...stage.querySelectorAll('[data-option]')]
let choice=1
function toggle(id,on){plate.querySelector(id).setAttribute('visibility',on?'visible':'hidden')}
function update(check){
  const h=[12,23,106][choice],band=plate.querySelector('#band')
  band.setAttribute('height',h)
  band.setAttribute('y',432-h)
  toggle('#hard',check)
  toggle('#stop',check)
  return 'An orange stripe '+h+' units high ends 432 units down a 600-unit picture. The rose field meets violet at a '+(check?'sharp boundary.':'soft seam.')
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
  a.download='color-field-painting-edited.svg'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(url),3000)
})
