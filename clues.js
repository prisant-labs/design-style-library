/* Pick by eye first. A result is a ranking of other pictures in the current
   directory, with no profile, uploads, requests or external inference. */
const threeClues=(()=>{
 const modes=['hue','form','grain']
 function slate(pool,mode,recent=[],seed=0,shown=[]){
  const choices=pool.filter(x=>!recent.some(y=>sameImage(y,x)))
  const unseen=choices.filter(g=>!shown.includes(g))
  const free=unseen.length>=Math.min(4,choices.length)?unseen:choices
  const count=Math.min(4,free.length)
  if(!count)return []
  // Start anywhere, then fill the hand with pictures far from every previous choice.
  const selected=[free[seed%free.length]]
  const spread=new Map(free.map(g=>[g,Infinity]))
  while(selected.length<count){
   const ranked=scoreImages(selected.at(-1),free,mode)
   const scale=ranked[Math.floor(.9*(ranked.length-1))].score||1
   for(const {g,score} of ranked)spread.set(g,Math.min(spread.get(g),score/scale))
   const score=g=>Math.min(spread.get(g),1)-.11*selected.some(s=>s.family===g.family)
   const next=free.filter(g=>!selected.includes(g)).sort((a,b)=>score(b)-score(a))[0]
   selected.push(next)
  }
  return selected
 }
 function combine(pool,selected){
  const candidates=pool.filter(g=>!selected.some(s=>s&&sameImage(g,s)))
  const axes=selected.map((s,i)=>{
   if(!s)return null
   let rank=0,last
   return new Map(scoreImages(s,candidates,modes[i]).map(({g,score},k)=>{
    if(score!==last)rank=k+1
    last=score
    return [g,rank]
   }))
  })
  // Ranks put the three distance scales on equal footing. Penalize a weak clue.
  const rows=candidates.map(g=>{
   const ranks=axes.map(map=>map?.get(g)||null)
   const active=ranks.filter(Boolean)
   const mean=active.reduce((a,b)=>a+b,0)/Math.max(1,active.length)
   return {g,ranks,score:.68*mean+.32*Math.max(0,...active)}
  }).sort((a,b)=>a.score-b.score)
  const top=[]
  while(top.length<5&&rows.length){
   const cost=row=>row.score+candidates.length*(.11*top.some(x=>x.g.family===row.g.family)+.035*top.some(x=>x.g.layout&&x.g.layout===row.g.layout))
   const best=rows.reduce((a,b)=>cost(a)<=cost(b)?a:b)
   top.push(best)
   rows.splice(rows.indexOf(best),1)
  }
  return top
 }

 const names=['Palette','Light','Texture']
 const titles=['Which colors draw you in?','Where should the light fall?','How much detail feels right?']
 const notes=['Pick a palette, then follow two more clues to discover new pictures.',
  'Choose a pattern of light and shadow. Each map shows the whole picture.',
  'Pick a close-up. We compare edges, detail and contrast across the full picture.']
 const studyModes=['Colors only','Light maps only','Zoom out']
 let context,step,selected,hands,answered,editing,matches,mix,lead,isolated
 const active=()=>selected.filter(Boolean)
 const remaining=()=>context.pool.length-active().length
 const photo=g=>`<img src="${e(g.image||'assets/covers/'+g.key+'.webp')}" alt="">`
 const bars=g=>'<span class="clueBars">'+html(inks(g),c=>`<i style="background:${c}"></i>`)+'</span>'
 const action=(name,text,cls='',extra='')=>`<button data-clue="${name}" class="${cls}" ${extra}>${text}</button>`
 const mark='<i class="clueMark" aria-hidden="true"></i>'
 const ordinal=i=>pad(i)
 const exit=()=>action('exit',icon('back')+' Directory','text')
 const level=v=>Math.max(0,Math.min(255,Math.round(128+2.7*v)))
 const lightMap=g=>'<span class="clueMatrix">'+html(measured(g).tone,v=>`<i style="background:rgb(${level(v)} ${level(v)} ${level(v)})"></i>`)+'</span>'
 function bright(g){
  const {tone}=measured(g),peak=Math.max(...tone),k=tone.indexOf(peak)
  if(peak-Math.min(...tone)<12)return 'Even light'
  return 'Light at '+['top','upper','lower','bottom'][k>>2]+' '+['left','center','center','right'][k%4]
 }
 function clue(g,i){
  if(!g)return '<span class="clueTile"></span>'
  return `<span class="clueTile">${i===0?bars(g):i===1?lightMap(g):photo(g)}</span>`
 }
 function details(g){
  const {Hue,Contrast,Detail}=context.describe(g)
  if(!step)return Hue.join(', ')+' palette, '+context.describe(g).Light[0].toLowerCase()+' image'
  if(step===1)return bright(g)+', '+Contrast[0].toLowerCase()+' contrast'
  return Detail[0]+' detail, '+Contrast[0].toLowerCase()+' contrast'
 }
 function option(g,i){
  const letter=String.fromCharCode(65+i)
  const {edge}=measured(g)
  const k=edge.indexOf(Math.max(...edge))
  const position=`${(k%4+.5)*25}% ${((k>>2)+.5)*25}%`
  const detail=step===0?bars(g):step===1?lightMap(g)+'<span>'+bright(g)+'</span>':
   photo(g)+'<span>'+context.describe(g).Detail[0]+' detail</span>'
  return action('pick',`<span class="clueArt" style="--center:${position}">${photo(g)}${step===1?lightMap(g):''}</span>
    <span class="clueSignal">${detail}</span><span class="clueLetter">${letter}</span>`,
   'clueOption',`data-key="${g.key}" aria-label="Choose ${letter}. ${e(details(g))}"`)
 }
 function progress(){
  return '<ol class="clueProgress">'+html(names,(name,i)=>`<li ${step===i?'aria-current="step"':''}>
   ${selected[i]?clue(selected[i],i):'<b>'+ordinal(i)+'</b>'}
   <span>${name}</span>${i<step&&!selected[i]?'<small>Skipped</small>':''}</li>`)+'</ol>'
 }
 function deal(more=false){
  const pinned=selected.filter((x,i)=>x&&i!==step)
  const shown=hands.flat()
  // Do not make the reader choose a picture twice if a fresh hand is possible.
  const skip=more||editing?hands[step]||[]:[]
  const spare=context.pool.length-pinned.length
  const avoid=spare-skip.length>=4?skip:[]
  const seed=Math.floor(Math.random()*(context.pool.length||1))
  const options=slate(context.pool,modes[step],[...pinned,...avoid],seed,shown)
  if(more&&spare>4&&!options.some(g=>!skip.includes(g))){
   const fresh=context.pool.find(g=>!pinned.includes(g)&&!skip.includes(g))
   if(fresh)options[0]=fresh
  }
  hands[step]=options
 }
 function round(){
  if(!hands[step])deal()
  const keep=selected.filter((x,i)=>x&&step!==i).length
  const canSkip=keep>0||(!editing&&step<2)
  const back=editing?action('cancel','Cancel','outline'):step?action('back',icon('back')+' Back','outline'):''
  return `<div class="clueIntro"><div>
   <h1 tabindex="-1">${titles[step]}</h1><div class="clueInstructions"><p>${remaining()<=3&&!step?'Choose a palette. We’ll keep one picture in reserve for you to discover.':notes[step]}</p>
   ${action('isolate','<i></i>'+studyModes[step],'clueSwitch','aria-pressed="'+isolated[step]+'"')}</div></div>${progress()}</div>
   <div class="clueGrid clue-${modes[step]}${isolated[step]?' isolating':''}">${html(hands[step],option)}</div>
   <div class="clueControls">${back}
   ${hands[step].length<context.pool.length-keep?action('more',icon('shuffle')+' More choices','outline'):''}
   ${canSkip?action('skip',editing?'Remove clue':'Skip '+names[step].toLowerCase(),'text'):''}</div>`
 }
 function sources(){
  return '<div class="clueSources">'+html(names,(name,i)=>{
   const g=selected[i]
   return `<div>${clue(g,i)}<span><small>${name}</small>
    ${g?btn('detail',e(g.name),'',g.key,'Open '+g.name):'<b>Skipped</b>'}</span>
    ${!g&&remaining()===1?'':action('change',icon('edit')+(g?'Change':'Add'),'text',`data-i="${i}" aria-label="${g?'Change':'Add'} ${name.toLowerCase()}"`)}</div>`
  })+'</div>'
 }
 function result({g,ranks},i){
  const n=remaining()
  return `<article>
   ${btn('detail',photo(g)+'<span>'+ordinal(i)+'</span>','clueCover',g.key,'Open '+g.name)}
   ${bars(g)}<div class="clueInfo"><div><small>${e(g.family)}</small>
   <h3>${btn('detail',e(g.name),'',g.key)}</h3></div>
   ${g.image?'':cmpButton(g.key)}${saveButton(g.key)}</div>
   <div class="clueRanks">${html(ranks,(r,j)=>r?`<div class="clueRank">
   <span>${names[j]}</span><i style="--strength:${100*(n+1-r)/n}%"></i><span>${r} of ${n}</span></div>`:'')}</div>
   </article>`
 }
 function recipePanel(){
  mix=[closestGuide(lead).key,(selected[0]||lead).key,closestGuide(selected[1]||lead).key]
  const objects=lead.image||selected[1]?.image
  const leads=html(matches,({g},i)=>action('lead',photo(g)+'<span>'+ordinal(i)+'</span>','',
   `data-key="${g.key}" aria-pressed="${lead===g}" aria-label="Try ${e(g.name)}" title="${e(g.name)}"`))
  const ingredients=html(mix,(id,i)=>btn('detail',photo(item(id))+'<span><small>'+roleNames[i]+'</small>'+e(allName(id))+'</span>','',id))
  return `<div class="clueBench"><h2>Try the combination</h2>
   <p>Take type from a match, color from the palette and structure from the light study. Texture helps find the matches. Your chosen match fills in any missing clues.</p>
   <div class="clueLeads" role="group" aria-label="Choose a match">${leads}</div>
   <strong class="clueLeadName" aria-live="polite">${e(lead.name)}</strong>
   <div class="clueIngredients">${ingredients}</div>
   ${objects?'<p>A related guide supplies type or structure for museum works.</p>':''}
   <div class="line">${btn('brief','Get brief','outline','clues')}${action('mix','Open in Mixer '+icon('arrow'),'black')}</div>
   <small>Opening replaces all three ingredients and clears locks.</small></div>
   <div class="clueSample"><div class="between"><strong>${e(mediumNames[S.medium])} preview</strong>
    <div class="line">${btn('edit',icon('edit')+' Edit content','text')}${ib('expand','expand','Enlarge preview','clues')}</div></div>
    <div class="stage" data-proof="clues">${proof(mix)}</div></div>`
 }
 function updateProof(){
  const panel=$('.clueMix')
  panel.innerHTML=recipePanel()
  revealRecord($('[data-proof=clues]',panel))
  $('[data-clue=lead][aria-pressed=true]',panel).focus({preventScroll:true})
  sync()
 }
 function reveal(){
  matches=combine(context.pool,selected)
  queue=matches.map(x=>x.g)
  if(!queue.includes(lead))lead=queue[0]
  const count=matches.length
  const title=count===1?'One picture to explore':['','','Two','Three','Four','Five'][count]+' pictures to explore'
  return `<div class="clueIntro"><div><h1 tabindex="-1">${title}</h1>
    <p>${active().length} of 3 clues used. Change one to see how the pictures shift.</p>${context.privateView?'':context.scope}</div>
    <div class="line">${context.privateView?'<small>Private filter · replay unavailable</small>':action('share',icon('copy')+' Copy link','outline','title="Includes search terms, filters and chosen pictures. Project text stays here."'+(context.scope?' aria-describedby="viewScope"':''))}
    ${action('restart',icon('shuffle')+' Start over','outline')}
    ${action('save',icon('book')+' Save '+(count===1?'match':'all'),'black')}</div></div>
    ${sources()}<div class="clueMatches">${html(matches,result)}</div>
    <details class="clueMethod"><summary>How to read these ranks</summary><p>Each row ranks a picture against the ${remaining()} remaining after removing your choices. First is closest. We compare colors, a four-by-four map of light and edges, and patterns of detail and contrast. The order favors pictures that rank well across your clues and makes room for different families and layouts. These ranks measure visual similarity. Look to the source notes for historical context.</p></details>
    <section class="clueMix">${recipePanel()}</section>`
 }
 function sync(navigate=false){
  const v=new URLSearchParams(context.params)
  const publicResult=step===3&&!context.privateView
  v.set('clues',publicResult?selected.map(g=>g?.key||'_').join(','):'1')
  if(publicResult&&lead!==matches[0].g)v.set('lead',lead.key)
  const hash='#view?'+v
  if(location.hash!==hash)history[navigate?'pushState':'replaceState']({},'',hash)
 }
 function render(navigate=false){
  const {pool,source}=context
  queue=[]
  const done=step===3
  const body=pool.length<2?`<div class="clueEmpty"><h1 tabindex="-1">We need two pictures.</h1>
    <p>One for a clue, another to discover. Return to the directory and widen your filters.</p></div>`:done?reveal():round()
  document.title='Three clues · '+siteName
  content.innerHTML=`<section id="clues"><div class="clueTop">${exit()}<strong>${mark}Three clues</strong>
    <span>${source} · ${pool.length}</span></div>${body}</section>`
  if(done)revealRecord($('[data-proof=clues]'))
  sync(navigate)
  $('#clues h1').focus({preventScroll:true})
  window.scrollTo(0,0)
 }
 function start(ids=[]){
  editing=false
  hands=[];answered=[];lead=null;isolated=[false,false,false]
  selected=[null,null,null]
  step=0
  const picks=ids.map(key=>key==='_'?null:item(key))
  if(picks.length===3&&picks.every(g=>g===null||context.pool.includes(g))){
   const valid=picks.filter(Boolean)
   if(valid.length&&valid.length<context.pool.length&&uniq(valid).length===valid.length){
    selected=picks
    step=3
   }
  }
 }
 function open(options){
  context=options
  start(options.privateView?[]:options.request.split(',',4))
  if(!options.privateView)lead=item(options.lead)
  render(options.navigate)
 }
 function choose(g){
  if(!editing&&answered[step]!==g)hands.length=step+1
  answered[step]=g
  lead=null
  selected[step]=g
  step=editing||remaining()===1?3:step+1
  editing=false
  render()
 }
 document.addEventListener('click',ev=>{
  // A color search inside a detail panel can temporarily take over the arrow keys.
  if(ev.target.closest('#clues [data-act=detail]'))queue=matches.map(({g})=>g)
  const b=ev.target.closest('#clues [data-clue]')
  if(!b)return
  const {clue:act,key,i}=b.dataset
  switch(act){
   case 'exit':return context.exit()
   case 'isolate':
    isolated[step]=!isolated[step]
    $('.clueGrid').classList.toggle('isolating',isolated[step])
    b.setAttribute('aria-pressed',String(isolated[step]))
    return
   case 'restart':start();break
   case 'back':step--;selected[step]=null;break
   case 'cancel':editing=false;step=3;break
   case 'more':deal(true);break
   case 'pick':return choose(item(key))
   case 'skip':return choose(null)
   case 'change':
    editing=true;step=Number(i);hands=[];hands[step]=[selected[step]].filter(Boolean);deal();break
   case 'lead':lead=item(key);return updateProof()
   case 'mix':return setMix(mix)
   case 'share':return copy(publicLink('directory.html'+location.hash))
   case 'save':
    S.saved=uniq([...matches.map(({g})=>g.key),...S.saved])
    persist();header()
    for(const b of $$('#clues .bookmark'))b.outerHTML=saveButton(b.dataset.id)
    return saveFeedback('Matches saved to your collection','Matches added to collection')
  }
  render()
 })
 // Restore a partially answered round after a visit to Tools. The references
 // stay in memory, including when a saved-only search has a private result.
 function bookmark(){
  const state=[context,step,selected.slice(),hands.slice(),answered.slice(),editing,lead,isolated.slice()]
  return ()=>{
   [context,step,selected,hands,answered,editing,lead,isolated]=state
   render()
  }
 }
 return {open,updateProof,bookmark,recipe:()=>mix.slice()}
})()
