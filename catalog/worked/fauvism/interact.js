const plate=stage.querySelector('svg')
const picks=[...stage.querySelectorAll('[data-option]')]
let choice=1
const swatches=[["#81bad3", "#cce1ed", "#408db7", "#366899", "#633c23", "#402417", "#308a4e", "#4fc179", "#f0e7d5", "#f8f3eb", "#c87e63", "#b6c964"], ["#ff9a28", "#ffdb67", "#ef4374", "#bd2167", "#692780", "#302255", "#1d80bc", "#11c1aa", "#ffe886", "#fff3d6", "#fc593d", "#a5ce3b"], ["#b2b2b2", "#dedede", "#858585", "#656565", "#454545", "#2b2b2b", "#7a7a7a", "#acacac", "#e8e8e8", "#f4f4f4", "#919191", "#c0c0c0"]]
const marks=[]
for(const node of plate.querySelectorAll('path,rect'))for(const attr of ['fill','stroke']){
  const n=swatches[1].indexOf(node.getAttribute(attr))
  if(n>=0)marks.push([node,attr,n])
}
function update(check){
  const colors=swatches[choice]
  for(const [node,attr,n] of marks)node.setAttribute(attr,colors[n])
  plate.querySelector('#hull').setAttribute('fill',colors[check?2:5])
  return ['A brown tree at the left of a blue bay frames pale houses.','A violet tree crosses an orange sky above pink water and yellow houses.','In gray, the house is lighter than the water and the tree is darker.'][choice]+(check?' The hull merges into the water.':' A dark hull stands clear against the bay.')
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
  a.download='fauvism-edited.svg'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(url),3000)
})
