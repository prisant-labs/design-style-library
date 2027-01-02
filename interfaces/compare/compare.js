'use strict'
const {roles, systems} = window.componentViews
const byId = id => document.getElementById(id)
const rolePicker = byId('role'), statePicker = byId('state')
const left = byId('left').querySelector('select')
const right = byId('right').querySelector('select')
const drawer = document.querySelector('details')
const fallback = ['check', 'checked-focus', 'liquid-glass', 'fluent-2']
const labels = {
  'checked-focus':'Checked + focus', none:'No results', rest:'At rest',
  alternate:'Other tab', other:'Other section', mixed:'Partly selected',
  busy:'Saving', unavailable:'Unavailable', invalid:'Invalid entry'
}
const prompts = {
  nav:'Can you tell the current section from keyboard focus?',
  action:'How can you tell when the action is available?',
  search:'Where would you clear the search?',
  row:'What makes this row stand out from its neighbors?',
  check:'How does the control show selection and keyboard focus?',
  status:'What tells you the report’s status besides color?',
  chart:'Can you distinguish a missing value from a zero?',
  filter:'Where can you check the current filter?',
  notice:'What should you do after this message?',
  field:'How does the label help you recover from a mistake?',
  tabs:'Which tab owns the visible content?',
  dialog:'Where does your attention go when the dialog changes?'
}
let selection
const stateText = key => labels[key] || key[0].toUpperCase()+key.slice(1)
const roleList = Object.entries(roles)
for(const [key, role] of roleList) rolePicker.add(new Option(role.name,key))
for(const [key, system] of Object.entries(systems)){
  for(const picker of [left,right]) picker.add(new Option(system.name,key))
}
function picture(host,key,slot){
  const image=host.querySelector('img')
  const file = key+'-'+Math.floor(slot/12)+'.webp'
  if(image.getAttribute('src')!==file) image.src=file
  image.style.left=-(slot%4)*100+'%'
  image.style.top=-Math.floor(slot%12/4)*100+'%'
}
function render(){
  const hash = location.hash.slice(1)
  if(hash==='live' && selection) return
  const [role,state,a,b,...rest] = hash.split('/')
  const valid = Object.hasOwn(roles,role) && roles[role].states.includes(state) &&
    Object.hasOwn(systems,a) && Object.hasOwn(systems,b) && a!==b && !rest.length
  byId('invalid').hidden = !hash || valid || hash==='live'
  selection = valid ? [role,state,a,b] : fallback.slice()
  const [r,s,x,y]=selection
  const record=roles[r], i=record.states.indexOf(s)
  rolePicker.value=r
  statePicker.replaceChildren(...record.states.map(v=>new Option(stateText(v),v)))
  statePicker.value=s
  left.value=x
  right.value=y
  const offset=roleList.slice(0,roleList.findIndex(([id])=>id===r)).reduce((n,[,v])=>n+v.states.length,0)+i
  byId('place').textContent=(i+1)+' of '+record.states.length
  byId('cue').textContent=prompts[r]
  byId('total').textContent=record.name+' · '+stateText(s)
  byId('special').textContent=r==='filter'&&['open','cancelled'].includes(s)?
    'The native popup is outside the page. These views show its closed edge. Open the live study to try the menu.':''
  for(const [id,key] of [['left',x],['right',y]]){
    const host=byId(id), d=systems[key]
    const src='../'+d.group+'/index.html#inspect/'+key+'/'+r+'/'+s+'/two'
    const link=host.querySelector('.picture')
    picture(link,key,offset)
    link.href=src
    link.setAttribute('aria-label','Inspect '+d.name+' · '+record.name+' · '+stateText(s))
    host.querySelector('.observation').textContent=record.name+' · '+stateText(s)
    const open=host.querySelector('.open')
    open.href=src
    open.textContent='Inspect in '+d.name+' →'
  }
  byId('all').replaceChildren()
  if(drawer.open) fillAll()
  drawer.ontoggle=()=>{if(drawer.open&&!byId('all').children.length)fillAll()}
  function fillAll(){
    for(const [key,d] of Object.entries(systems)){
      const button=document.createElement('button')
      button.innerHTML='<span class="picture"><img alt=""></span>'
      picture(button,key,offset)
      button.append(d.name)
      button.setAttribute('aria-label','Compare '+d.name+' with '+systems[key===x?y:x].name)
      button.onclick=()=>{
        change([r,s,key===x?y:x,key])
        right.focus()
        byId('pick').scrollIntoView()
      }
      byId('all').append(button)
    }
  }
}
function change(parts){
  if(location.hash==='#'+parts.join('/'))render()
  else location.hash=parts.join('/')
}
function move(delta){
  const [r,s,x,y]=selection, states=roles[r].states
  change([r,states[(states.indexOf(s)+delta+states.length)%states.length],x,y])
}
rolePicker.onchange=()=>change([rolePicker.value,roles[rolePicker.value].states[0],left.value,right.value])
statePicker.onchange=()=>change([rolePicker.value,statePicker.value,left.value,right.value])
left.onchange=()=>change([selection[0],selection[1],left.value,left.value===right.value?selection[2]:right.value])
right.onchange=()=>change([selection[0],selection[1],left.value===right.value?selection[3]:left.value,right.value])
byId('previous').onclick=()=>move(-1)
byId('next').onclick=()=>move(1)
byId('reset').onclick=()=>change(fallback)
byId('swap').onclick=()=>change([selection[0],selection[1],selection[3],selection[2]])
window.addEventListener('hashchange',render)
render()
