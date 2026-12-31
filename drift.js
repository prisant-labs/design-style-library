/* Visual neighbors are measured similarities. A bridge is a design experiment. */
function studyFor(work){
 const match=guides.find(g=>g.art.work===work.key)
 return match?'<div class="observation"><small>OBJECT STUDY</small><p>'+e(match.look)+'</p>'+btn(parts.textile(work.key)?'visitTextile':'detail','Read '+e(match.name)+' '+icon('arrow'),'text',match.key)+'</div>':''
}
const visualDeck=[...guides,...works.filter(w=>!guides.some(g=>g.art.work===w.key))]
const measured=g=>g.metrics||LIBRARY.vision[g.key]
const inks=g=>g.colors||g.palette
const lensNames={balance:'All cues',mono:'Ignore color',hue:'Color',form:'Composition',grain:'Texture',surprise:'Contrast'}
const lensNotes={
 balance:'Similar color, light, edges and detail.',
 mono:'Light, contrast and edges only. Palette matching is off.',
 hue:'A related palette in a different setting.',
 form:'Where light and shadow fall across the picture.',
 grain:'Edge direction, small details and contrast.',
 surprise:'Related colors with a different arrangement of light.'
}
const samplePairs=[['swan','y2k'],['night-rain','synth'],['iznik','radar'],['lighthouse','de-stijl'],['motion-study','pixel-art'],['ikat','new-wave-typo'],['stipple','cyano'],['mola','map']]
let driftFrom='swan',driftTo='',lens='balance',driftFilter='all',driftLimit=18,choice='from'
icons.drift='<circle cx="10" cy="10" r="8"/><circle cx="14" cy="14" r="8"/><circle cx="10" cy="10" r="2" fill="currentColor"/>'
icons.focus='<circle cx="11" cy="11" r="8"/><path d="m17 17 5 5M7 11h8m-4-4v8"/>'
const rms=(a,b)=>Math.sqrt(a.reduce((acc,v,i)=>acc+(v-b[i])**2,0)/a.length)
// Compare displayed positions in the same pool. A position is relative to
// the other pictures present and says nothing about authorship or lineage.
const resemblance=(()=>{
 const lessonPairs=[
  ['swiss-style','bauhaus','Red and black',
   'Red and black link the covers. In the first, black bars narrow in a diagonal run. In the second, circles overlap a triangle above the title. The title moves from top to bottom.'],
  ['tubular-seating','imari-porcelain','Blue disc or border?',
   'The chair sits in front of a blue disc. Blue surrounds the jar and repeats along its rim. Look at the open angles under the seat beside the jar’s closed, rounded outline.'],
  ['tape','split-flap','Keys and tiles',
   'Orange keys and dark tiles repeat in rows. The meter panel breaks that rhythm with one large dial. The board carries its grid all the way across.'],
  ['synth','map','Dials and transfer rings',
   'Circles punctuate a dark control panel and a pale network. A row of dials sits above the keys. The larger station rings connect routes that bend across the map.'],
  ['organic','psychedelic-posters','Furniture and type',
   'Round table edges echo the swollen letters, despite the jump from beige to hot pink. The room builds depth with overlapping furniture. The word presses against the flat page.'],
  ['press','neo','Letters and a face',
   'Dark strokes cut through a pale field in the poster and a bright window in the interface. Two rows of heavy letters divide the poster. A single round face interrupts the window frame.']
 ]
 const boundary='Visual resemblance alone cannot establish influence.'
 const readable=m=>!!(m&&[m.tone,m.edge,m.angle,m.texture].every(a=>Array.isArray(a)&&a.every(Number.isFinite))&&
  m.tone.length===16&&m.edge.length===16&&m.angle.length===6&&m.texture.length>=4&&m.angle.some(v=>v>0))
 function positions(g,all,gray){
  const pos=(label,list)=>{
   const i=list.indexOf(g)
   return '<span>'+label+' <b>'+(i<0?'Unavailable':number(i+1)+' of '+number(list.length))+'</b></span>'
  }
  return '<div class="cuePositions" role="group" aria-label="List positions for '+e(g.name)+'">'+pos('All cues',all)+pos('Ignore color',gray)+'</div>'
 }
 function shift(all,gray){
  const g=all[0]
  if(!g||!gray.length)return ''
  if(all.length===1)return 'Only one picture meets these filters. Its position cannot show how much color matters.'
  const spot=gray.indexOf(g)
  return 'With all cues, '+g.name+' is first. '+(spot<0?'It has no usable edge map.':spot===0?'It stays first without color.':'Without color it moves to position '+number(spot+1)+'.')
 }
 function gray(on=false){
  return '<label class="cueGray"><input type="checkbox" '+(on?'checked':'')+'>View pictures in gray</label>'
 }
 function nearest(left,right){
  const pairs=left.flatMap(a=>right.map(b=>[a,b]))
  const distance=([a,b])=>colorGap(colorSpace(a),colorSpace(b))
  return pairs.sort((a,b)=>distance(a)-distance(b))[0]
 }
 function lesson(pair){
  const [first,second,,words]=pair,a=item(first),b=item(second)
  const pool=guides.filter(g=>!sameImage(a,g))
  const ranked=mode=>scoreImages(a,pool,mode).map(v=>v.g)
  const figure=g=>'<figure>'+thumb(g)+'<figcaption>'+e(g.name)+'</figcaption></figure>'
  return '<div class="cuePictures">'+figure(a)+figure(b)+'</div>'+
    '<p>'+e(words)+'</p><small>Position of the second cover in Drift’s Style guides list, starting from the first</small>'+
    positions(b,ranked('balance'),ranked('mono'))
 }
 function examples(){
  return '<details class="cueExamples"><summary>Six counterexamples</summary>'+
   '<div class="cueStudy"><label>Compare guide covers<select class="cueSelect">'+
    options(lessonPairs.map((r,i)=>[String(i),r[2]]),'0')+'</select></label>'+gray()+
   '<div class="cueStory" aria-live="polite"></div><small>These are observations about the covers. Edge and light measurements alone cannot identify objects or trace history.</small></div></details>'
 }
 function fill(el){
  const host=el.closest('.cueExamples')
  const i=$('.cueSelect',host).selectedIndex
  $('.cueStory',host).innerHTML=lesson(lessonPairs[i])
 }
 document.addEventListener('toggle',ev=>{
  if(ev.target.open&&ev.target.matches('.cueExamples'))fill(ev.target)
 },true)
 document.addEventListener('change',ev=>{if(ev.target.matches('.cueSelect'))fill(ev.target)})
 function meters(m){
  if(!readable(m))return '<small>No usable edge map</small>'
  const clamp=(v,min,max)=>Math.min(max,Math.max(min,v))
  const value=html(m.tone,v=>'<i style="background:hsl(0 0% '+clamp(50+v*.9,3,97)+'%)"></i>')
  const bars=html(m.angle,(v,i)=>'<i style="height:'+clamp(2*v,4,100)+'%"><b style="transform:rotate('+(90+30*i)+'deg)"></b></i>')
  return '<div class="picMeters" aria-hidden="true"><div class="picTone">'+value+'</div><div class="picEdges">'+bars+'</div></div>'
 }
 function light(m){
  const x=m.tone.reduce((sum,v,i)=>sum+(i%4<2?-v:v),0)/8
  const y=m.tone.reduce((sum,v,i)=>sum+(i<8?-v:v),0)/8
  if(Math.max(Math.abs(x),Math.abs(y))<8)return 'roughly balanced'
  return 'lighter toward the '+(Math.abs(x)>Math.abs(y)?(x<0?'left':'right'):(y<0?'top':'bottom'))
 }
 function angle(m){
  const peak=Math.max(...m.angle)
  if(m.angle.filter(v=>v===peak).length!==1)return 'tied'
  return ['vertical','diagonal','diagonal','horizontal','diagonal','diagonal'][m.angle.indexOf(peak)]
 }
 function cues(a,b){
  if(!readable(a)||!readable(b))return '<p class="picFact">One picture has no usable edge map. Try a wider frame or match a color.</p>'
  const compare=(what,f)=>{
   const left=f(a),right=f(b)
   const sentence=left===right?'Both '+left:cap(left)+' on the left, '+right+' on the right'
   return '<div><dt>'+what+'</dt><dd>'+sentence+'.</dd></div>'
  }
  return '<dl class="cueReading">'+compare('Strongest edges',angle)+compare('Light distribution',light)+'</dl>'+
   '<small>Squares map relative light. Taller bars show stronger edges in that direction. Repeated edges can suggest a shape without identifying it.</small>'
 }
 function driftProof(key){
  const a=item(driftFrom),b=item(key)
  if(!a||!b||page!=='drift')return
  const picture=g=>{
   const work=g.art?.work?item(g.art.work):g
   return '<article><h3>'+e(g.name)+'</h3><div class="picExample">'+(work.image?artView(work):thumb(g))+'</div>'+
    '<div class="picBand">'+html(inks(g),c=>btn('color','','',c,'Copy '+c,'style="background:'+c+'"'))+'</div>'+meters(measured(g))+'</article>'
  }
  const pair=nearest(inks(a),inks(b))
  const example=lessonPairs.find(([x,y])=>x===a.key&&y===b.key)
  current=null
  show('Why this match?',`<section class="cueProof">
   <p>List position of ${e(b.name)} with this filter. ${boundary}</p>
   ${positions(b,driftList('balance'),driftList('mono'))}
   <div class="picMatchPair"><span>Closest pair</span><div class="picBand">${html(pair,c=>btn('color','','',c,'Copy '+c,'style="background:'+c+'"'))}</div><small>${pair.join(' → ').toUpperCase()}</small></div>
   ${gray(lens==='mono')}
   <div class="picCompare">${picture(a)}${picture(b)}</div>
   ${example?'<p class="cueObservation"><b>Look closely.</b> '+e(example[3])+'</p>':''}
   ${cues(measured(a),measured(b))}
   <p>The strips show guide palettes or sampled colors. Even the first result can be a weak match.</p>
   <div class="between">${btn('close',icon('back')+' Matches','text')}${btn('detail',b.image?'View record':'Read guide','black',b.key)}</div>
  </section>`,'picProof')
 }
 return {boundary,readable,positions,shift,examples,meters,cues,driftProof,gray,nearest}
})()
function scoreImages(a,list,method){
 const x=measured(a),mono=method==='mono'
 if(mono&&!resemblance.readable(x))return []
 // Keep the original light and edge weights. Missing measurements
 // cannot fall back to a palette-only match in this mode.
 const pool=mono?list.filter(b=>resemblance.readable(measured(b))):list
 const distances=mono?null:paletteDistances(inks(a),pool)
 return pool.map(b=>{
  const y=measured(b),hue=mono?0:distances.get(b)*3
  if(!x||!y)return {g:b,score:hue}
  const form=rms(x.tone,y.tone)/40+rms(x.edge,y.edge)/16
  const grain=rms(x.angle,y.angle)/16+Math.abs(x.texture[1]-y.texture[1])/85+
    Math.abs(x.texture[2]-y.texture[2])/50+Math.abs(x.texture[3]-y.texture[3])/60
  const scores={balance:hue+.48*form+.48*grain,mono:.48*form+.48*grain,hue,form,grain,surprise:hue-.53*form-.2*grain}
  return {g:b,score:scores[method]}
 }).sort((a,b)=>a.score-b.score)
}
const sameImage=(a,b)=>(a.art?.work||a.key)===(b.art?.work||b.key)
function closestGuide(g){
 if(!g.image)return g
 return guides.find(d=>d.art.work===g.key)||scoreImages(g,guides,'balance')[0].g
}
function driftList(mode=lens){
 const a=item(driftFrom)
 let list=driftFilter==='all'?visualDeck:driftFilter==='works'?works:guides
 return scoreImages(a,list.filter(g=>!sameImage(g,a)),mode).map(x=>x.g)
}
// Interpolate a path through actual objects. Penalize a long detour from either end.
function crossfade(a,b,mode){
 const eligible=g=>mode!=='mono'||resemblance.readable(measured(g))
 const pool=visualDeck.filter(g=>!sameImage(a,g)&&!sameImage(b,g)&&eligible(g))
 if(!eligible(a)||!eligible(b)||pool.length<3)return null
 const scores=(g,group)=>new Map(scoreImages(g,group,mode).map(x=>[x.g.key,x.score]))
 const left=scores(a,pool.concat(b)),right=scores(b,pool)
 const span=Math.max(.01,left.get(b.key))
 const taken=new Set([a.family,b.family]),picks=[]
 for(const fraction of [.25,.5,.75]){
  let winner,cost=Infinity
  for(const g of pool){
   if(picks.includes(g))continue
   const l=left.get(g.key),r=right.get(g.key)
   const loss=Math.abs(l-r-span*(2*fraction-1))+.38*(l+r)+(taken.has(g.family)?.11:0)
   if(loss<cost){winner=g;cost=loss}
  }
  picks.push(winner);taken.add(winner.family)
 }
 return [a,...picks,b]
}
function driftRoute(from,to='',mode=lens,filter='all',push=true){
 const a=item(from),b=item(to)
 if(!a||a.group||!Object.hasOwn(lensNames,mode))return
 driftFrom=a.key;driftTo=b&&!b.group&&!sameImage(a,b)?b.key:''
 lens=driftTo&&mode==='surprise'?'balance':mode
 driftFilter=['all','guides','works'].includes(filter)?filter:'all'
 driftLimit=18
 hide();page='drift';q='';filters={};filterOpen=false;shuffled=null;section='guides';limit=32
 const target='#drift/'+[driftFrom,driftTo,lens,driftFilter].join('/')
 if(location.hash!==target)history[push?'pushState':'replaceState']({},'',target)
 draw();window.scrollTo(0,0)
}
function lensControl(){
 return '<div class="seg lenses">'+html(Object.entries(lensNames).filter(([k])=>!driftTo||k!=='surprise'),([k,label])=>btn('lens',label,lens===k?'on':'',k,'','aria-pressed="'+(lens===k)+'"'))+'</div>'
}
function driftCard(g,i){
 return `<article class="driftCard">
  ${btn('drift',artView(g),'driftTile',g.key,'Follow '+g.name)}
  <div>${btn('detail',e(g.name),'dName',g.key,'Read about '+g.name)}${saveButton(g.key)}</div>
  <div class="dReason"><small>${e(g.image?g.family+' · '+g.date:g.family)}</small>
   ${btn('driftWhy','Why?','text',g.key,'Why '+g.name+'?')}</div>
 </article>`
}
function studioLink(g){
 return g.image?btn('borrow','Borrow palette '+icon('mix'),'outline',g.key):btn('remix','Try in mixer '+icon('mix'),'outline',g.key)
}
function drift(){
 const g=item(driftFrom),to=item(driftTo)
 const path=to?crossfade(g,to,lens):null
 const matches=to?[]:driftList()
 queue=path||[g,...matches.slice(0,driftLimit)]
 const projectLink=btn('copyDrift',icon('copy')+' Copy link','text','','Copy link')
 const intro=`<div class="driftHead between"><h1>Drift</h1><div class="line">${projectLink}${btn('driftRandom',icon('shuffle')+(to?'New pair':'New start'),'outline')}${btn('endpoint',icon('plus')+(to?'Change end':'Bridge two images'),'black','to')}</div></div>`
 if(to){
  if(!path)return intro+'<div class="between bridgeControls">'+lensControl()+btn('leaveBridge','End bridge','text')+'</div><p>Too few usable edge maps for a bridge. Choose All cues or change the endpoints.</p>'
  const mix=bridgeRecipe(path)
  return intro+`<div class="between bridgeControls">${lensControl()}${btn('leaveBridge',icon('close')+' End bridge','text')}</div>
   <p>${lensNotes[lens]} Choose an endpoint to change it. ${resemblance.boundary}</p>
   <div class="crossing">${html(path,(w,i)=>`<article>
    <div class="between">${i===0||i===4?btn('endpoint',(i?'End':'Start')+' '+icon('edit'),'text',i?'to':'from'):'<span>'+pad(i)+'</span>'}${saveButton(w.key)}</div>
    ${btn('detail',artView(w),'cover',w.key,w.name)}
    ${colorBands(inks(w))}${btn('detail',e(w.name),'dName',w.key)}
    ${btn('drift','Follow '+icon('arrow'),'text',w.key)}</article>`)}</div>
    <div class="between bridgeMix"><div><small>TYPE &nbsp; / &nbsp; MATERIAL &nbsp; / &nbsp; STRUCTURE</small><h2>${e(mixName(mix))}</h2>
    <p>The middle picture supplies the palette. Museum endpoints use the closest guide for type or structure.</p></div>
    <div class="line">${btn('saveCross','Save five','outline')}${btn('mixCross',icon('mix')+' Try this mix','black')}</div></div>`
 }
 const source=g.art?.work?item(g.art.work):g
 const str=g.look||g.rule||[g.technique,g.place].filter(Boolean).join(' · ')
 const report=lens==='mono'?resemblance.shift(driftList('balance'),matches):''
 return intro+`<section class="dHero" style="--tint:${inks(g)[0]}">
  ${btn('inspect',artView(g)+'<span>'+icon('focus')+' Inspect</span>','dPortrait',g.key,'Inspect '+g.name)}
  <div class="dWords"><div class="between"><small>${source.image?'CLEVELAND MUSEUM OF ART · CC0':'ILLUSTRATED GUIDE'}</small>${btn('endpoint',icon('edit')+' Change image','text','from')}</div>
   <h2>${btn('detail',e(g.name),'dTitle',g.key)}</h2>
   <p>${e(str)}</p>
   <div class="line">${btn('detail',g.image?'View record':'Read guide','black',g.key)}${studioLink(g)}${saveButton(g.key)}</div>
  </div></section>
  <div class="between driftTools">${lensControl()}<select id="driftSource" aria-label="Limit visual matches">${options([['all','Whole collection'],['guides','Style guides'],['works','Museum works']],driftFilter)}</select></div>
  <p class="dHelp">${lensNotes[lens]} Pick a picture to follow it. Choose <b>Why?</b> to compare.</p>
  ${report?'<p role="status" class="cueShift">'+e(report)+'</p>':''}
  <div class="cueIntro"><span>${resemblance.boundary}</span>${resemblance.examples()}</div>
  ${matches.length?'':'<p role="status">No comparable pictures in this selection. Try another lens or collection.</p>'}
  <div class="dGrid">${html(queue.slice(1),driftCard)}</div>
  ${driftLimit<matches.length?'<div class="load">'+btn('moreDrift','More matches','outline')+'</div>':''}`
}
const bridgeRecipe=path=>[closestGuide(path[0]).key,path[2].key,closestGuide(path[4]).key]
function endpointOptions(s=''){
 const preferred=uniq([...S.saved.map(item).filter(g=>g&&!g.group),...samplePairs.flat().map(item),...guides,...orderedWorks])
 const other=item(choice==='to'?driftFrom:driftTo)
 const picks=(s?[...rank(s).map(v=>v.g),...queryCollection(works,s)]:preferred).filter(g=>!other||!sameImage(g,other))
 $('#endpoints').innerHTML=html(picks.slice(0,50),g=>btn('setEndpoint',artView(g)+'<span>'+e(g.name)+'</span>','pick',g.key))||'<p>Try a material, title or artist.</p>'
}
function openEndpoint(which){
 current=null;choice=which
 show(which==='from'?'Start from a picture':'Pick a destination',`<input id="endpointSearch" type="search" autocomplete="off" placeholder="Find styles, works or artists…" aria-label="Find an endpoint"><p>Saved images appear first. Search the full collection above.</p><div class="picks" id="endpoints"></div>`,'wide')
 endpointOptions();$('#endpointSearch').focus()
}
function inspectArt(key){
 const g=item(key),w=g.art?.work?item(g.art.work):g
 const x=g.art?.x||50,y=g.art?.y||50
 current=null
 show(g.name,`<div class="magnifier">${w.image?'<img draggable="false" alt="'+e(w.name)+'" src="'+w.image+'">':artView(g)}</div>
 <div class="between magnifyTools"><label>Zoom <input id="zoom" type="range" min="1" max="4" step=".1" value="${g.look?2:1}"></label>${btn('original','Fit picture','outline')}${btn('detail','Read '+(g.image?'record':'guide'),'black',key)}</div>
 <p>${e(g.look||g.rule||w.technique)}</p>
 <small>Move over the picture or use arrow keys to pan. ${w.image?external(w.url,w.name+' · Cleveland Museum of Art · CC0'):g.art.vector?'Original vector study · Forma contributors · MIT':'AI illustration · original interpretation'}</small>`,'wide loupe')
 const viewport=$('.magnifier'),art=viewport.firstElementChild,slider=$('#zoom')
 let cx=x,cy=y
 function update(){art.style.transformOrigin=cx+'% '+cy+'%';art.style.transform='scale('+slider.value+')'}
 viewport.tabIndex=0;viewport.setAttribute('aria-label','Inspect picture. Arrow keys pan, plus and minus zoom.')
 viewport.onpointermove=ev=>{
  const rect=viewport.getBoundingClientRect()
  cx=Math.min(100,Math.max(0,(ev.clientX-rect.left)/rect.width*100))
  cy=Math.min(100,Math.max(0,(ev.clientY-rect.top)/rect.height*100))
  update()
 }
 viewport.onkeydown=ev=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-'].includes(ev.key))return
  ev.preventDefault()
  const bound=n=>Math.max(0,Math.min(100,n))
  cx=bound(cx+(ev.key==='ArrowLeft'?-8:ev.key==='ArrowRight'?8:0))
  cy=bound(cy+(ev.key==='ArrowDown'?8:ev.key==='ArrowUp'?-8:0))
  if('+=-'.includes(ev.key))slider.value=+slider.value+(ev.key==='-'?-.5:.5)
  update()
 }
 slider.oninput=update
 $('[data-act=original]',modal).onclick=()=>{slider.value=1;cx=50;cy=50;update()}
 update();viewport.focus({preventScroll:true})
}
const publicLink=hash=>'https://projects.prisantlabs.com/design-style-library/'+hash
const driftActions={
 share:k=>copy(publicLink('#style/'+k+profiles.fragment(k))),
 drift:k=>driftRoute(k),inspect:inspectArt,
 driftWhy:resemblance.driftProof,
 lens:k=>{
  const button=()=>$('[data-act=lens][data-id='+k+']')
  const top=button().getBoundingClientRect().top
  driftRoute(driftFrom,driftTo,k,driftFilter)
  button().focus({preventScroll:true})
  window.scrollBy(0,button().getBoundingClientRect().top-top)
 },
 driftRandom:()=>driftTo?driftRoute(...sample(samplePairs.filter(([k])=>k!==driftFrom))):driftRoute(sample(visualDeck).key),
 endpoint:openEndpoint,setEndpoint:k=>choice==='from'?driftRoute(k,driftTo):driftRoute(driftFrom,k),
 leaveBridge:()=>driftRoute(driftFrom),moreDrift:()=>{const n=driftLimit;driftLimit+=18;draw();$$('.driftTile')[n]?.focus({preventScroll:true})},
 copyDrift:()=>copy(publicLink(location.hash)),mixCross:()=>setMix(bridgeRecipe(crossfade(item(driftFrom),item(driftTo),lens))),
 saveCross:()=>{S.saved=uniq([...crossfade(item(driftFrom),item(driftTo),lens).map(g=>g.key),...S.saved]);persist();draw();saveFeedback('Five pictures saved','Added five pictures')},
 tryBridge:()=>driftRoute('swan','y2k','balance')
}
document.addEventListener('input',ev=>{if(ev.target.id==='endpointSearch')endpointOptions(ev.target.value)})
document.addEventListener('change',ev=>{if(ev.target.id==='driftSource'){
 const top=ev.target.getBoundingClientRect().top
 driftRoute(driftFrom,'',lens,ev.target.value)
 $('#driftSource').focus({preventScroll:true})
 window.scrollBy(0,$('#driftSource').getBoundingClientRect().top-top)
}})
