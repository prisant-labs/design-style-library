/* One browsing preference, independent feeds for the page and both dialogs.
   Each owner appends only its next batch. No replacement of focused cards. */
const paging=(()=>{
 let main,dialog,picture,peek,visit=0
 const supported=typeof IntersectionObserver==='function'
 const enabled=()=>supported&&S.infinite===true
 const toggle=()=>'<label class="flowToggle"><input type="checkbox" role="switch" '+(enabled()?'checked':'')+'><i aria-hidden="true"></i>Infinite scroll</label>'
 function active(){
  const feed=modal.open?dialog:$('#pictureSearch[open]')?picture:main
  return feed?.end.isConnected?feed:null
 }
 function stop(feed){
  feed?.watch?.disconnect()
  if(feed?.dock)feed.dock.hidden=true
 }
 function dock(){
  const feed=active()
  if(!feed)return
  const top=feed.start.getBoundingClientRect().bottom
  const edge=feed.inDialog?modal.getBoundingClientRect().top:0
  feed.dock.hidden=!enabled()||top>edge-100||feed.inDialog||feed.end.getBoundingClientRect().top<innerHeight
 }
 function sync(feed){
  const {start,end,dock:bar,count,total}=feed
  const complete=count>=total
  const text=number(count)+' of '+number(total)
  for(const node of [start,end,bar]){
   const input=$('input',node)
   if(input)input.checked=enabled()
   $('[data-flow-count]',node).textContent=text
  }
  $('progress',start).value=count
  $('.flowMore',end).hidden=complete||enabled()
  $('[data-flow-done]',end).hidden=!complete
  $('.flowToggle',end)?.toggleAttribute('hidden',complete)
  stop(feed)
  if(!complete&&enabled()&&active()===feed)feed.watch.observe(end)
  dock()
 }
 function advance(feed,automatic){
  if(active()!==feed||feed.count>=feed.total)return
  const old=feed.count
  feed.count=Math.min(old+feed.batch,feed.total)
  const first=feed.append(old,feed.count)
  sync(feed)
  if(!automatic)first?.focus()
 }
 function mount(host,first,total,count,initial,manual,append,batch=initial){
  const panel=host.closest("dialog"),inDialog=!!panel,photo=panel?.id==='pictureSearch'
  stop(photo?picture:inDialog?dialog:main)
  if(photo)picture=null
  else if(inDialog)dialog=null
  else main=null
  if(!first||total<=initial)return
  const summary='<span data-flow-count></span>'
  const switcher=supported?toggle():''
  first.insertAdjacentHTML('beforebegin','<div class="flowTop">'+switcher+'<progress aria-label="Results shown" max="'+total+'"></progress>'+summary+'</div>')
  host.insertAdjacentHTML('beforeend','<div class="load flowEnd"><div class="flowMore">'+manual+'</div><span role="status">'+summary+'<span data-flow-done> · All shown</span></span>'+switcher+'</div>'+
   '<div class="flowDock" hidden>'+summary+'<button type="button" data-flow-pause>Pause</button><button type="button" aria-label="Back to results" data-flow-top>↑</button></div>')
  const start=first.previousElementSibling,end=$('.flowEnd',host),bar=$('.flowDock',host)
  const feed={start,end,dock:bar,inDialog,count,total,batch,append}
  if(supported)feed.watch=new IntersectionObserver(entries=>{
   if(!enabled()||active()!==feed||!entries.at(-1).isIntersecting)return
   if(end.contains(document.activeElement)||document.activeElement.closest('footer'))return
   advance(feed,true)
  },{root:panel,rootMargin:'0px 0px 360px 0px'})
  if(photo)picture=feed
  else if(inDialog)dialog=feed
  else main=feed
  function preference(checked){
   S.infinite=checked
   persist()
   for(const current of [main,dialog,picture])if(current?.end.isConnected)sync(current)
  }
  for(const input of [start,end].flatMap(n=>$$('input',n))){
   input.onchange=()=>{
    if(input.checked&&end.contains(input))input.blur()
    preference(input.checked)
   }
  }
  $('.flowMore button',end).onclick=()=>advance(feed,false)
  $('[data-flow-pause]',bar).onclick=()=>{
   preference(false)
   toast('Infinite scroll paused. Use Show more at the end.')
  }
  $('[data-flow-top]',bar).onclick=()=>{
   start.scrollIntoView({block:'center'})
   $('input',start)?.focus({preventScroll:true})
  }
  end.addEventListener('focusout',()=>requestAnimationFrame(()=>{
   if(active()===feed&&enabled()&&!end.contains(document.activeElement))sync(feed)
  }))
  sync(feed)
 }
 window.addEventListener('scroll',dock,{passive:true})
 window.addEventListener('resize',dock)
 // Keep Back local to an inspected card. Only a transient number goes into
 // history. The live grid, unsaved filters and scroll position stay in this tab.
 function inspect(key,button){
  if(!enabled()||!button||modal.open||!main?.end.isConnected||!main.start.parentElement.contains(button))return
  const id=++visit
  peek={id,feed:main,url:location.href,key,top:scrollY}
  history.replaceState({...history.state,flowAt:id},'')
  history.pushState({flowDetail:id},'')
 }
 function restore(){
  if(!peek||peek.url!==location.href||peek.feed!==main||!main?.end.isConnected)return false
  if(history.state?.flowAt===peek.id){
   hide()
   window.scrollTo(0,peek.top)
   return true
  }
  if(history.state?.flowDetail===peek.id){
   showDetail(peek.key)
   return true
  }
  return false
 }
 document.addEventListener('close',ev=>{
  if(ev.target.id==='pictureSearch'){
   if(!ev.target.open){stop(picture);picture=null}
   if(main?.end.isConnected)sync(main)
   return
  }
  if(ev.target.id!=='modal')return
  if(!modal.open){
   stop(dialog);dialog=null
   if(picture?.end.isConnected)sync(picture)
   if(peek&&peek.url===location.href&&history.state?.flowDetail===peek.id&&!$('#pictureSearch[open]'))history.back()
  }
  if(main?.end.isConnected)sync(main)
 },true)
 return {mount,inspect,restore}
})()
