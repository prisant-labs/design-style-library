const part=selector=>stage.querySelector(selector)
const picks=[...stage.querySelectorAll('[role="radio"]')]
let chosen=Number(stage.querySelector('[role="radio"][aria-checked="true"]').dataset.pick)
function showChoice(){
 stage.dataset.choice=chosen
 stage.dataset.test=challenge.checked?'yes':'no'
 picks.forEach((button,index)=>{
  button.tabIndex=chosen===index?0:-1
  button.setAttribute('aria-checked',String(chosen===index))
 })
}
function choose(index){
 chosen=index
 refresh()
 picks[index].focus({preventScroll:true})
 const box=picks[index].getBoundingClientRect()
 if(box.top<0||box.bottom>innerHeight)picks[index].scrollIntoView({block:'nearest'})
}
picks.forEach((button,i)=>{
 button.addEventListener('click',()=>choose(i))
 button.addEventListener('keydown',event=>{
  if(event.altKey||event.metaKey||event.shiftKey||event.ctrlKey)return
  const n=picks.length,prev=(i+n-1)%n,next=(i+1)%n
  const j=({ArrowLeft:prev,ArrowUp:prev,ArrowRight:next,ArrowDown:next,Home:0,End:n-1})[event.key]
  if(j===undefined)return
  event.preventDefault()
  choose(j)
 })
})
function refresh(){
 showChoice()
 const wing='East wing'+(challenge.checked?', courtyard entrance':'')
 part('.wing').textContent=wing
 picks[1].setAttribute('aria-label','28 August, Forum Hall, '+wing)
 part('.which').textContent='Selected · '+(chosen?'28 August':'12 June')
 const place=part('.place')
 place.textContent=chosen?'Forum Hall':'Open studio'
 if(chosen){
  const sub=document.createElement('span')
  sub.textContent=wing
  place.append(sub)
 }
}
