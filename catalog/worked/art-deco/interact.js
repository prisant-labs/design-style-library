const films=[...stage.querySelectorAll('.shows button')]
let chosen=2
function selectFilm(index){
 chosen=index
 films.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)))
 stage.querySelector('.feature').textContent=films[chosen].querySelector('span').textContent
 stage.querySelector('.chosenTime').textContent=films[chosen].querySelector('time').textContent
}
films.forEach((button,i)=>{
 button.addEventListener('click',()=>selectFilm(i))
 button.addEventListener('keydown',ev=>{
  if(ev.altKey||ev.ctrlKey||ev.metaKey||ev.shiftKey)return
  const next=({ArrowDown:(i+1)%4,ArrowUp:(i+3)%4,ArrowRight:(i+1)%4,ArrowLeft:(i+3)%4,Home:0,End:3})[ev.key]
  if(next===undefined)return
  ev.preventDefault()
  films[next].focus()
  selectFilm(next)
 })
})
function refresh(){
 films[2].querySelector('span').textContent=challenge.checked?'The Last Ferry from North Point to the Islands at Dawn':'The Last Ferry'
 selectFilm(chosen)
}
