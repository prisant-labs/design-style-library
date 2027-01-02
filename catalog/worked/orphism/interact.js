const plate=stage.querySelector('svg')
const picks=[...stage.querySelectorAll('[data-option]')]
let choice=1
const [left,right]=plate.querySelector('#study-3').children
const paths=[[59,398],[398,59],[398,398]]
function update(check){
  const [y1,y2]=check?[235,235]:paths[choice]
  left.setAttribute('transform','translate(237 '+y1+') rotate(-45)')
  right.setAttribute('transform','translate(637 '+y2+') rotate(90)')
  const direction=['Falling','Rising','Valley'][choice]
  return direction+(check?
    ' with the centers aligned. Three hubs run across the middle. The small wheels hide both edges of the central hub.':
    '. '+['The left center is high and the right one low.','The left center is low and the right one high.','Both small wheels sit below the middle center.'][choice]+
    ' A black and cream disc is visible between the wheels.')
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
  a.download='orphism-edited.svg'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(url),3000)
})
