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
const routes=[
 ['The nearest boat','Low on the left, the largest sail clears the orange lantern. A narrow band of open water separates the two.',241,552],
 ['The middle boat','Just below the hills, the smallest sail lies near the middle of the bay. Its hull sits closest to the horizon.',329,428],
 ['The boat in the light','On the right, a sail crosses the warm reflection. The tip of its mast stays below the dark line of the hills.',457,492]
]
function refresh(){
 showChoice()
 const title=challenge.checked?'Three Boats Home Before the Lanterns Go Out':'Three Boats Home'
 const [name,description,x,y]=routes[chosen]
 stage.querySelectorAll('.bookTitle').forEach(t=>t.textContent=title)
 stage.querySelectorAll('.view').forEach(picture=>{
  picture.setAttribute('aria-label','A large orange lantern hangs in the foreground on the left. Three boats cross the bay beyond it, below the distant hills. A diamond marks '+name.toLowerCase()+'.')
  const diamond=picture.querySelector('.target')
  diamond.setAttribute('x',x)
  diamond.setAttribute('y',y)
 })
 part('.boatTitle').textContent=name
 part('.boatNote').textContent=description
}
