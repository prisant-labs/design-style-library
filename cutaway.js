/* Three independent interpretations. The small plates use only fictional
   sample copy so a printed set can travel without the reader's project. */
const cutaway=(()=>{
 const order=['news','map','synth']
 const labels={news:'A',map:'B',synth:'C'}
 const target={news:'.proofTitle',map:'.routeStrip',synth:'.analog'}
 const supports=mix=>defaultMix.every((key,i)=>mix[i]===key)
 const stroke=(d,ink='#28251f',w=1)=>'<path d="'+d+'" fill="none" stroke="'+ink+'" stroke-width="'+w+'"/>'
 function masthead(){
  return '<rect width="320" height="173" fill="#f6eedb"/>'+
   times(27,j=>stroke('M0 '+(j*7)+'h320','#ecdfc8',.65))+
   stroke('M15 19H305M15 24H305M15 90H305M15 94H305M15 113H305')+
   '<text x="160" y="75" font-family="Grenze,serif" font-size="59" text-anchor="middle" fill="#1b1a16">Hidden Flora</text>'+
   '<g fill="#262520" font-family="DMMono,monospace" font-size="9">'+
   '<text x="15" y="107">NO. 06</text><text x="160" y="107" text-anchor="middle">THE RIVER EDITION</text><text x="305" y="107" text-anchor="end">ONE LEAF</text></g>'+
   times(4,i=>times(9,j=>stroke('M'+(16+i*74)+' '+(121+j*6)+'h'+(j%5===4?42:65),'#514b41',1.7)))+
   '<circle cx="270" cy="88" r="30" fill="none" stroke="#d24d2b" stroke-width="2" transform="rotate(9 270 88) scale(1 .95)"/>'
 }
 function stops(){
  const stops=[[25,110],[79,110],[149,110],[205,54],[258,54],[300,54]]
  return '<rect width="320" height="173" fill="#dbe8e0"/>'+
   times(11,j=>stroke('M'+(j*32)+' 0V173M0 '+(j*32)+'H320','#b8cdc3',.8))+
   stroke('M-6 110H149L205 54H326','#006653',10)+
   html(stops,([x,y],i)=>'<g transform="translate('+x+' '+y+')">'+
    (i===2?'<circle r="22" fill="#f9f7e8" stroke="#1f241e" stroke-width="3"/>':'')+
    '<circle r="14" fill="'+(i===2?'#f3a43a':'#fffdf7')+'" stroke="#182e28" stroke-width="3"/>'+
    '<text y="4" text-anchor="middle" fill="#142420" font-family="DMMono,monospace" font-size="12">'+pad(i)+'</text></g>')+
   '<g font-family="DM,sans-serif" font-weight="700" font-size="14" fill="#143e31">'+
   '<text x="14" y="82">Moss garden</text><text x="103" y="151">Sedge meadow</text><text x="306" y="24" text-anchor="end">Salt marsh</text></g>'+
   stroke('M30 32H108l-7-7M108 32l-7 7','#006653',3)
 }
 function panel(){
  return '<rect width="320" height="173" fill="#874826"/><rect x="10" width="300" height="173" fill="#292924"/>'+
   times(4,i=>'<circle cx="'+(i%2?298:22)+'" cy="'+(i<2?12:161)+'" r="4" fill="#77736a"/>')+
   '<g transform="translate(75 82)">'+
   times(29,j=>'<path d="M0 -53v'+(j%7?5:11)+'" transform="rotate('+(-140+j*10)+')" stroke="#eee4cd" stroke-width="2"/>')+
   '<circle cy="5" r="40" fill="#13130f"/>'+
   times(36,i=>'<circle r="'+(37-i)+'" fill="none" stroke="'+(i%2?'#d8cdb6':'#bcb6a5')+'" stroke-width="1.5"/>')+
   stroke('M0 0L-22-28','#1c1c18',6)+'</g>'+
   '<g fill="#eee4cd" font-family="DMMono,monospace" font-size="10"><text x="44" y="149">POSITION</text><text x="144" y="42">SELECT ENTRY</text></g>'+
   stroke('M143 52H284M143 126H284','#918c79',1)+
   times(6,i=>'<g transform="translate('+(143+24*i)+' 65)"><rect y="5" width="20" height="46" rx="2" fill="#13130f"/><rect y="2" width="20" height="46" rx="2" fill="#817867"/><rect width="20" height="44" rx="2" fill="'+(i===1?'#f4873e':'#f3e5ca')+'"/><text x="10" y="27" text-anchor="middle" font-size="12" font-family="DMMono,monospace" fill="#171715">'+pad(i)+'</text></g>')
 }
 function plate(key){
  return '<svg class="cutPlate" viewBox="0 0 320 173" aria-hidden="true">'+({news:masthead,map:stops,synth:panel})[key]()+'</svg>'
 }
 let visible,focus,observer
 const mark=key=>'<span class="cutMark" aria-hidden="true">'+labels[key]+'</span>'
 function begin(key){
  focus=order.includes(key)?key:'news'
  visible=new Set(order.includes(key)?[key]:order)
 }
 function row(key){
  const g=item(key),study=g.recipeStudy
  const legend='<span class="cutSwatch">'+plate(key)+'</span><span class="cutLabel">'+
   '<small>'+mark(key)+study.role+'</small><strong>'+e(g.name)+'</strong></span>'+
   '<span class="cutSwitch"><span></span></span>'
  return '<div class="cutLayer" data-key="'+key+'">'+
   btn('cutToggle',legend,'cutToggle',key,'Show '+g.name,'aria-pressed="true"')+
   btn('cutOnly','Only','cutOnly',key,'Show only '+g.name)+'</div>'
 }
 function note(){
  const g=item(focus),study=g.recipeStudy,ref=g.refs[0]
  const count=project().records.length
  let message=visible.has(focus)?study.on:study.off
  if(focus!=='news'){
   if(!count)message='There are no entries yet. Add a few in Mixer to try the keys and follow the route.'
   else if(count===1)message=focus==='map'?'One stop makes a point. Add a second entry in Mixer to draw a connection.':'With a single entry the dial stays still. Add a second entry in Mixer to see how the needle follows the keys.'
  }
  return '<div class="cutExplain"><small>'+mark(focus)+e(study.part)+' · '+(visible.has(focus)?'On':'Off')+'</small>'+
   '<h2>'+e(study.title)+'</h2><p>'+e(message)+'</p></div>'+
   '<div class="cutReading"><p>'+e(ref.note)+'</p>'+external(ref.url,ref.name)+'</div>'+
   '<div class="cutDo">'+btn('detail','Read guide '+icon('out'),'text',focus,'Open '+g.name+' guide')+
   (parts.missing(S.mix)?'':btn('audition','Borrow '+study.role.toLowerCase()+' '+icon('arrow'),'text',focus+'|'+defaultMix.indexOf(focus)))+'</div>'
 }
 function card(mix,media){
  document.title='Inside the mix · Forma'
  const palette=mix[3]?btn('detail','Color from '+e(item(mix[3]).name)+' '+icon('out'),'cutPalette',mix[3]):''
  return `<section class="sharedRecipe cutDesk">
   <div class="title"><h1 tabindex="-1">Inside the mix</h1><div class="line">
    ${btn('copyRecipe',icon('copy')+' Copy recipe link','outline')}
    ${btn('brief','Get brief','outline','recipe')}${btn('useRecipe','Open in Mixer '+icon('arrow'),'black')}</div></div>
   <p>Switch a part off or try it alone. The link and exports keep the full recipe. Opening in Mixer replaces your ingredients and clears their locks.</p>
   <div class="recipeBench">
    <div class="cutBench">
     <div class="cutTools"><strong>Ingredients</strong>${btn('cutAll','All off','text')}${btn('cutCards',icon('pdf')+' Field cards','outline')}</div>
     <div class="cutControls">${html(order,row)}</div>
     <div class="cutConstant">${palette||'Paper and ink colors stay fixed.'}</div>
     <div class="cutNote" aria-live="polite" aria-atomic="true"></div>
    </div>
    <div class="recipeDemo">
     <div class="between"><div class="seg media">${media}</div>
      ${ib('expand','expand','Enlarge full recipe','recipe')}</div>
     <div class="cutFrame">
      <div class="stage" data-proof="recipe">${proof(mix)}</div>
      <div class="cutLeaders">${html(order,key=>btn('detail',mark(key)+'<b>'+item(key).recipeStudy.part+'</b>','cutPin',key,'Open '+item(key).name+' guide','data-key="'+key+'"'))}</div>
     </div>
    </div>
   </div></section>`
 }
 function invite(g){
  const same=page==='recipe'&&supports(parts.recipe())
  return btn(same?'cutFocus':'cutStart',plate(g.key)+'<span><small>Inside the mix</small>Try the '+g.recipeStudy.part.toLowerCase()+' on its own</span>'+icon('arrow'),'cutInvite',g.key)
 }
 // Anchor the marks to the real type, line and controls, including the
 // second page of a spread. Never cover the artwork or intercept a tap.
 function align(){
  const frame=$('.cutFrame')
  if(!frame)return
  const rect=frame.getBoundingClientRect(),left=rect.left
  for(const key of order){
   const pin=$('.cutPin[data-key="'+key+'"]',frame),part=$(target[key],frame)
   pin.hidden=!part?.getClientRects().length||!visible.has(key)
   if(pin.hidden)continue
   const box=part.getBoundingClientRect()
   const right=!!part.closest('.m-p .page:last-child,.m-d .lead')&&box.left-left>rect.width*.38
   const edge=part.closest('.proof').getBoundingClientRect()
   const space=right?rect.right-edge.right:edge.left-left
   pin.classList.toggle('fromRight',right)
   pin.classList.toggle('withLabel',space>156)
   pin.style.top=box.top-rect.top+box.height/2+'px'
   pin.style.width=Math.max(24,space-8)+'px'
  }
 }
 function update(){
  const desk=$('.cutDesk')
  if(!desk)return
  for(const key of order){
   const row=$('.cutLayer[data-key="'+key+'"]',desk),active=visible.has(key),only=active&&visible.size===1
   row.classList.toggle('reading',key===focus)
   $('.cutToggle',row).setAttribute('aria-pressed',String(active))
   const button=$('.cutOnly',row)
   row.classList.toggle('solo',only)
   button.textContent=only?'All':'Only'
   button.title=only?'Show all ingredients':'Show only '+item(key).name
   button.setAttribute('aria-label',button.title)
   desk.classList.toggle('without-'+key,!active)
  }
  $('[data-act=cutAll]',desk).textContent=visible.size===3?'All off':'Show all'
  const reading=$('.cutNote',desk)
  reading.dataset.key=focus
  reading.innerHTML=note()
  align()
 }
 function release(){observer?.disconnect();observer=null}
 function mount(){
  const frame=$('.cutFrame')
  if(!frame)return
  update()
  observer=new ResizeObserver(align)
  for(const node of [frame,...$$('.proofTitle,.routeStrip,.analog,.proofDeck,.lead',frame)])observer.observe(node)
  document.fonts.ready.then(align)
 }
 function alone(key){
  focus=key
  visible=visible.size===1&&visible.has(key)?new Set(order):new Set([key])
  update()
 }
 function cards(){
  const body=html(order,key=>{
   const g=item(key),study=g.recipeStudy,ref=g.refs[0]
   return '<article class="cutCard" data-key="'+key+'"><div>'+plate(key)+
    '<small>Forma · '+study.role+' / '+labels[key]+'</small><strong>'+e(g.name)+'</strong></div>'+
    '<div><h3>'+e(study.title)+'</h3><p>'+e(study.transfer)+'</p>'+
    '<p class="cutTask">'+e(study.test)+'</p>'+external(ref.url,ref.name)+'</div></article>'
  })
  show('Three field cards','<div class="cutPrint"><p>Print one A4 sheet at actual size with backgrounds on. Cut along the dotted lines. The examples use fictional content.</p>'+
   '<div class="cutSheet">'+body+'</div></div>','cutSheets',btn('print','Print cards','black'))
 }
 function start(key){
  // Search text and filters remain local to this document's visit history.
  toolbox.origin()
  history.replaceState({...history.state,cutGuide:key},'')
  parts.openCard(defaultMix.join(','),true,key)
 }
 function resume(){
  const key=history.state?.cutGuide
  if(!order.includes(key))return false
  const {cutGuide,...previous}=history.state
  history.replaceState(previous,'')
  if(!toolbox.resume())urlChange()
  showDetail(key)
  $('.cutInvite',modal)?.focus()
  return true
 }
 const actions={
  cutToggle:key=>{
   focus=key
   if(visible.has(key))visible.delete(key);else visible.add(key)
   update()
  },
  cutOnly:alone,
  cutAll:()=>{visible=visible.size===3?new Set():new Set(order);update()},
  cutStart:start,
  cutFocus:key=>{
   hide();focus=key;visible=new Set([key]);update()
   $('.cutLayer[data-key="'+key+'"] .cutToggle').focus()
  },
  cutCards:cards
 }
 return {actions,begin,supports,card,invite,mount,align,release,resume}
})()
