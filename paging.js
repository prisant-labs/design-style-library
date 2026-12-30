/* One browsing preference, independent feeds for the page and both dialogs.
   Each owner appends only its next batch. No replacement of focused cards. */
const paging=(()=>{
 let main,dialog,picture,peek,visit=0
 const restoration=history.scrollRestoration
 const supported=typeof IntersectionObserver==='function'
 const enabled=()=>supported&&S.infinite===true
 const toggle=()=>'<label class="flowToggle"><input type="checkbox" role="switch" '+(enabled()?'checked':'')+'><i aria-hidden="true"></i>Infinite scroll</label>'
 // Native lazy loading can fetch an entire page of covers on the first screen.
 // Only defer cover images in the initial Explore and Directory grids.
 const reveal=img=>{
  if(!img?.dataset.coverSrc)return
  img.src=img.dataset.coverSrc
  delete img.dataset.coverSrc
 }
 const coverObservers=new WeakMap()
 function paintGrid(host,markup){
  coverObservers.get(host)?.disconnect()
  coverObservers.delete(host)
  if(!supported||!markup.includes('assets/covers/')){
   host.innerHTML=markup
   return
  }
  const template=document.createElement('template')
  template.innerHTML=markup
  const images=[...template.content.querySelectorAll('.card .cover img[src^="assets/covers/"],.lGrid .lOpen img[src^="assets/covers/"]')].slice(12)
  for(const img of images){
   img.dataset.coverSrc=img.getAttribute('src')
   img.removeAttribute('src')
  }
  host.replaceChildren(template.content)
  if(!images.length)return
  const watch=new IntersectionObserver(entries=>{
   for(const {target,isIntersecting} of entries){
    if(isIntersecting||!target.isConnected)watch.unobserve(target)
    if(isIntersecting&&target.isConnected)reveal(target)
   }
  },{rootMargin:'360px 0px'})
  coverObservers.set(host,watch)
  for(const img of images)watch.observe(img)
 }
 window.addEventListener('beforeprint',()=>{
  for(const img of document.querySelectorAll('img[data-cover-src]')){img.loading='eager';reveal(img)}
 })
 document.addEventListener('focusin',ev=>reveal(ev.target.closest?.('.cover,.lOpen')?.querySelector('img[data-cover-src]')))
 function active(){
  const feed=modal.open&&!profiles.split()?dialog:$('#pictureSearch[open]')?picture:main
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
  const skip=inDialog?'':'<button type="button" class="skip" data-flow-end>Skip to end of results</button>'
  first.insertAdjacentHTML('beforebegin','<div class="flowTop">'+skip+switcher+'<progress aria-label="Results shown" max="'+total+'"></progress>'+summary+'</div>')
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
  if(!inDialog)$('[data-flow-end]',start).onclick=()=>{
   const target=endTarget()
   target.focus({preventScroll:true})
   end.scrollIntoView({block:'center'})
  }
  function endTarget(){
   if(feed.count<feed.total)return $(enabled()?'input':'.flowMore button',end)
   const summary=$('[role=status]',end)
   summary.tabIndex=-1
   return summary
  }
  for(const input of [start,end].flatMap(n=>$$('input',n))){
   input.onchange=()=>{
    if(input.checked&&end.contains(input)){
     // Keyboard users need a visible destination when this switch disappears.
     if(input.matches(':focus-visible')){
      preference(true)
      advance(feed,false)
      return
     }
     input.blur()
    }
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
  if(!button)return
  const guide=!!item(key)?.art&&(page==='explore'||page==='library')&&content.contains(button)&&!$('#clues')
  // Short result lists and manual paging need a return step too.
  const results=button.closest('#results,#libList,#indexRows')
  if(!guide&&!results&&(!enabled()||!main?.end.isConnected||!main.start.parentElement.contains(button)))return
  if(modal.open&&!(profiles.split()&&guide&&!history.state?.flowDetail)){
   if(profiles.split()&&peek&&history.state?.flowDetail===peek.id&&content.contains(button)){
    peek.key=key;peek.button=button
   }
   return
  }
  const id=++visit
  peek={id,url:location.href,key,button,top:scrollY,guide,results}
  if(!guide&&results){
   peek.source={page,q,filters:{...filters},limit,section,filterOpen,shuffled,refGroup}
   if(page==='library')peek.source.library=library.position()
  }
  history.replaceState({...history.state,flowAt:id},'')
  // The gallery can move while a guide is open. Restore the latest row
  // ourselves on Back instead of letting the browser revisit the first card.

  if(guide)history.scrollRestoration='manual'
  history.pushState({flowDetail:id},'')
  if(guide)history.scrollRestoration=restoration
 }
 // When a work leads into its guide, the work already has a history entry.
 // Reuse it so Escape returns directly to the result that opened the work.
 function linkWork(key){
  if(!peek?.source||peek.key!==key||history.state?.flowDetail!==peek.id)return false
  if(peek.source.page==='explore'&&location.hash==='#explore'){
   history.replaceState(history.state,'','#style/'+key)
   peek.recordUrl=location.href
  }
  return true
 }
 function atRecord(){
  return !!peek&&history.state?.flowDetail===peek.id&&
   (peek.url===location.href||peek.recordUrl===location.href)
 }
 function restore(){
  if(!peek||peek.url!==location.href&&!atRecord())return false
  // A tool replaced the results behind the record. Rebuild its list in this tab.
  if(peek.source&&!peek.results.isConnected&&history.state?.flowDetail===peek.id){
   const prior=peek.source
   hide()
   page=prior.page
   if(page==='library')library.read(undefined,prior.library)
   if(page==='index')research.read(location.hash.slice(1))
   q=prior.q;filters={...prior.filters};limit=prior.limit;section=prior.section
   filterOpen=prior.filterOpen;shuffled=prior.shuffled;refGroup=prior.refGroup
   draw()
   const host=document.getElementById(peek.results.id)
   if(!host)return false
   const matches=$$('[data-act=detail],[data-lib=select]',host).filter(b=>(b.dataset.id||b.dataset.value)===peek.key)
   peek.button=matches.find(b=>b.className===peek.button?.className)||matches[0]||$('#query,#libSearch')
   peek.results=host
   if(prior.library&&$('#libFacets'))$('#libFacets').scrollTop=prior.library.sidebar
   window.scrollTo(0,peek.top)
  }
  const list=peek.guide?$('#results,#libList'):peek.results||main?.end
  if(!list?.isConnected)return false
  if(history.state?.flowAt===peek.id){
   // A dock can restore the first card even after a second one was opened.
   // Only keep a different target if the reader acted during the return.
   const next=document.activeElement
   const moved=peek.returning&&peek.newInput&&next!==document.body&&!modal.contains(next)
   peek.returning=false
   peek.newInput=false
   hide()
   if(moved&&next.isConnected&&document.activeElement===next)return true
   align()
   if(peek.button?.isConnected)peek.button.focus({preventScroll:true})
   return true
  }
  if(history.state?.flowDetail===peek.id){
   showDetail(peek.key)
   return true
  }
  return false
 }
 // Escape closes the dialog before Back completes. A shortcut, Tab or
 // switch press can reach the list while that traversal is still pending.
 function noteInput(ev){
  if(!modal.open&&atRecord()&&!modal.contains(ev.target))peek.newInput=true
 }
 document.addEventListener('keydown',noteInput,true)
 document.addEventListener('pointerdown',noteInput,true)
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
   // Switching from the dock to a modal queues a close event. A rapid
   // dismissal can deliver both events before the browser traverses history.
   if(atRecord()&&!peek.returning&&!$('#pictureSearch[open]')){
    peek.returning=true
    align()
    history.back()
   }
  }
  if(main?.end.isConnected)sync(main)
 },true)
 function beforeClose(){
  if(!profiles.split()||!peek?.guide||![history.state?.flowDetail,history.state?.flowAt].includes(peek.id))return
  // Anchor a scrolled grid across the change of column width.
  const visible=el=>{
   if(!el?.isConnected)return false
   const r=el.getBoundingClientRect()
   return r.bottom>0&&r.top<innerHeight&&r.width
  }
  const anchor=visible(peek.button)?peek.button:$$('.cover,.lOpen,.rowName',content).find(visible)
  if(!anchor)return
  peek.button=anchor
  peek.row=anchor.getBoundingClientRect().top
 }
 function align(){
  if(peek.row!=null&&peek.button.isConnected){
   peek.top=Math.max(0,scrollY+peek.button.getBoundingClientRect().top-peek.row)
   peek.row=null
  }
  window.scrollTo(0,peek.top)
 }
 function reconnect(card){
  if(peek&&history.state?.flowDetail===peek.id)peek.button=card
 }
 return {paintGrid,mount,inspect,linkWork,atRecord,restore,beforeClose,reconnect}
})()
