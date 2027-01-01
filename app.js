"use strict"
const content=$('#content'),modal=$('#modal')
let page='explore',q='',filters={},limit=32,section='guides',mixPick=0,trail=null,queue=[],current=null,expanded='',mixForExport,filterOpen=false,restoring=null,refGroup=''
const filterItems={
 Mood:opt(uniq(guides.flatMap(g=>g.moods)).sort()),
 Material:opt(uniq(guides.flatMap(g=>g.materials)).sort()),
 Era:opt(uniq(guides.map(g=>g.era))),
 Density:opt(den.slice(1)),
 Medium:Object.entries(mediumNames),
 Discipline:opt(disciplines),
 Features:opt(uniq(guides.flatMap(g=>searchFields(g).Features)).sort()),
 Family:opt(uniq(guides.map(g=>g.family)))
}
const saved=k=>S.saved.includes(k)
// Old comparison slots can refer to missing guides. Never reorder the saved collection.
S.compare=uniq(S.compare.filter(k=>item(k)?.art)).slice(0,3)
const bookmarkLabel=k=>(saved(k)?'Unsave ':'Save ')+allName(k)
const saveButton=k=>ib('save','book',bookmarkLabel(k),k,'bookmark'+(saved(k)?' saved':''),saved(k))
const cmpButton=k=>ib('compare',S.compare.includes(k)?'check':'compare',(S.compare.includes(k)?'Remove from comparison · ':'Compare ')+allName(k),k,'cmp')
const holdIcon=()=>icon('trail')
function storageNotice(){
 document.body.classList.toggle('visitOnly',visitOnly)
 let bar=$('#storageNotice')
 const setState=$('[data-set-state]')
 if(setState)setState.textContent=visitOnly?'Set added · This visit only':'Set saved'
 if(!visitOnly){bar?.remove();return}
 if(!bar){
  if(storageChanged&&$('#status'))$('#status').textContent=''
  bar=document.createElement('div')
  bar.id='storageNotice'
  bar.className='wrap'
  bar.setAttribute('role','status')
  $('header').after(bar)
 }
 const reason=storageChanged?'Saved changed elsewhere.':storageUnreadable?'Previous saves could not be read.':'Browser storage is unavailable.'
 let take=''
 if(page!=='saved'&&(S.saved.length||S.mixes.length)){
  take=S.saved.some(k=>!item(k))?route('saved','Open Saved to export'):btn('backup','Export collection')
 }
 const message='<div><strong>This visit only.</strong> '+reason+' Export picks and mixes before '+(storageChanged?'reloading':'leaving')+'. Keep briefs separately.</div>'+take
 if(bar.innerHTML!==message)bar.innerHTML=message
}
const storageHint='<div class="storageHint">This visit only. Export your collection from Saved before leaving.</div>'
// Keep handoff criteria out of the Grid address and serialized history.
const gridVisits=new Map()
let gridSerial=0
function gridEntry(text,criteria,group,work){
 const id=performance.timeOrigin+'-grid-'+(++gridSerial)
 gridVisits.set(id,{text,criteria,group,...(work?{work,y:scrollY,limit,shuffled}:{})})
 if(gridVisits.size>32)gridVisits.delete(gridVisits.keys().next().value)
 return {gridVisit:id}
}
function workVisit(key){
 if(page!=='explore'||section!=='works'||location.hash!=='#explore'||$('#pictureSearch[open]'))return {}
 const entry=gridEntry(q,{...filters},section,key)
 history.replaceState({...history.state,...entry},'')
 return entry
}
function openGrid(text,criteria,group){
 history.pushState(gridEntry(text,criteria,group),'','#explore')
 restoreGrid()
}
function restoreGrid(){
 const saved=gridVisits.get(history.state?.gridVisit)
 const work=saved?.work&&location.hash==='#style/'+saved.work
 if(!saved||location.hash!=='#explore'&&!work)return false
 hide()
 page='explore';q=saved.text;filters={...saved.criteria};section=saved.group
 shuffled=saved.shuffled||null;refGroup='';limit=saved.limit||32;filterOpen=false
 draw();window.scrollTo(0,saved.y||0)
 const card=saved.work&&$('[data-act=detail][data-id="'+saved.work+'"]',content)
 ;(card||$('#query')).focus({preventScroll:true})
 if(work)showDetail(saved.work)
 return true
}
function changeLayout(link){
 const key=link.dataset.layout
 if(key==='explore')return library.toGrid()
 const params=new URLSearchParams()
 params.set('set',section==='works'?'works':'guides')
 if(section==='studies')params.set('Source','Object study')
 if(section!=='works'){
  for(const [field,value] of Object.entries(filters)){
   if(!value)continue
   if(field==='Exclude')params.set('omit',value)
   else params.set(field,field==='Medium'?mediumNames[value]:cap(value))
  }
 }
 if(q)params.set('q',q)
 const url=key+'.html#view?'+params
 if(!q&&!params.has('omit')){location.assign(url);return}
 const long=q.length>160||(params.get('omit')||'').length>120
 const intro=long?'This search is too long for a library link. Shorten it or open the new view without the search.':'This view puts search words and filters in the address. Anyone you share the link with can see them.'
 show('Switch to '+link.textContent,'<div class="reading"><p>'+intro+'</p><div class="line">'+
  (long?'':'<a class="black" href="'+e(url)+'">Keep my search</a>')+
  '<a class="outline" href="'+key+'.html">Start fresh</a>'+btn('close','Cancel','text')+'</div></div>')
}
function discover(){
 const paths=[
  ['atlas','Atlas','Map the guides and print a field sheet.','map'],
  ['drift','Drift','Follow a resemblance or bridge two pictures.','swan'],
  ['trails','Trails','Take a five-stop walk through a visual idea.','cabinet']
 ]
 const counts=number(guides.length)+' guides, including '+number(guides.filter(g=>g.look).length)+' object studies'
 show('Discover',`<div class="reading">
  <p>${counts}. The ${number(works.length)} museum works include the sources for these studies. <b>All images</b> counts each picture once.</p>
  <div class="discoverPaths">${html(paths,([key,name,reason,image])=>route(key,
   '<img width="112" height="74" alt="" src="assets/covers/'+image+'.webp"><span><strong>'+name+'</strong>'+reason+'</span>'+icon('arrow')))}</div>
  <p><a href="${e(workedView)}">See five examples per style</a> in ${Object.keys(LIBRARY.examples).length} guides. Compare a near miss with its repair.</p>
  <p>For a name, technique or material, try the ${route('index','design index')}. Its terms include subjects without an illustrated guide.</p>
 </div>`,'discoverPanel')
}
function header(){
 if(visitOnly)storageNotice()
 pictureFinder.followPage()
 orientation.render(page)
 $('#bar').innerHTML=route('explore','<img width="34" height="34" src="assets/mark.svg" alt=""><span>Design Style Library</span>','logo')+
 '<nav aria-label="Main">'+route('explore','Explore',['explore','library'].includes(page)?'active':'')+
 '<a class="toInterfaces" href="interfaces/index.html">Interfaces</a>'+
 btn('discover','Discover '+icon('down'),['atlas','drift','trails'].includes(page)?'active':'','','','aria-haspopup="dialog"')+
 html([['mixer','Mixer'],['index','Index']],([k,label])=>route(k,label,k===page?'active':''))+'<a href="browse.html">Libraries</a></nav>'+
 `<div class="actions line">${toolbox.launch()}${route('saved',icon('book')+'Saved'+(S.saved.length+S.mixes.length?' <span>'+ (S.saved.length+S.mixes.length)+'</span>':''),page==='saved'?'active':'')}${route('compare',icon('compare')+'Compare'+(S.compare.length?' <span>'+S.compare.length+'</span>':''),'outline '+(page==='compare'?'active':''))}</div>`
}
function applicationFor(g){
 const selected=page==='library'?library.disciplines():page==='explore'&&section!=='works'?[filters.Discipline]:[]
 return applications.get(g?.key)?.find(a=>selected.includes(a.discipline))
}
// A normal link can be copied or opened in another tab. Unmodified activation
// uses the same in-tab return path as other gallery pictures.
function hiddenApplication(g,a=applicationFor(g)){
 return !!a?.example&&descriptionFirst.has(g.key)
}
function applicationLink(g,cls,body){
 const a=applicationFor(g)
 if(!a)return ''
 const guarded=hiddenApplication(g,a)
 const label=e('Open '+g.name+' · '+a.discipline+' pilot. '+a.note+(guarded?' Pattern hidden. Open to read the description.':''))
 const picture=guarded?'<span class="applicationNotice">Pattern hidden<br>Read description</span>':
  '<img loading="lazy" decoding="async" alt="" src="'+a.path+'">'
 return `<a class="${cls}" href="${a.href}" data-application="${e(a.discipline)}" data-act="detail" data-id="${g.key}" aria-label="${label}" title="${label}">${body||(cls==='cover'?'<span class="art">'+picture+'</span>':picture)}</a>`
}
function card(g,why='',inCollection=false){
 const w=g.image,k=g.key
 const study=page==='explore'&&filters.Features==='3D examples'&&profiles.example(g)
 const picture=study?'<span class="art"><img loading="lazy" src="'+study.path+'" alt="'+e(study.name)+'"></span>':thumb(g)
 return `<article class="card">
 ${applicationLink(g,'cover')||`<button data-act="detail" data-id="${k}" class="cover" aria-label="Open ${e(g.name)}">${picture}</button>`}
 ${!w&&!inCollection?cmpButton(k):''}
 <div class="meta"><div>${btn('detail',e(g.name),'name',k)}
 <div class="desc">${e(why||(w?g.family+' · '+g.date:g.family))}</div></div>${saveButton(k)}</div>
 ${inCollection&&g.art?savedChoice(g):''}
 </article>`
}
const grid=(list,why=()=>'',cls='')=>`<div class="grid ${S.small?'compact':''} ${cls}">${html(list,g=>card(g,why(g)))}</div>`
const jumpResults=btn('firstResult','Skip to results','skip')
function firstResult(){
 const list=$('#results,#libList,#indexRows',content)
 if(!list)return
 const target=$('.card .cover,.lOpen,.rowName,.term .name,.wordCard .cover',list)||
  $('.fiveOffer button,.spelling button,.projectSuggestion a,.wordHint,.matchCounts summary,[data-act=recipe]',list)||
  ($('#query,#libSearch',content)?.value.trim()&&$('.searchEmpty [data-act=lookup]',list))||
  $('.empty button,.wordWait button',list)
 if(!target)return
 target.scrollIntoView({block:'center'})
 target.focus({preventScroll:true})
}
function skipContent(){
 content.focus({preventScroll:true})
 content.scrollIntoView({block:'start'})
}
const search=(placeholder,results=false)=>`<div class="search">${icon('search')}<input type="search" id="query" ${results?'aria-keyshortcuts="ArrowDown"':''} autocomplete="off" spellcheck="false" aria-label="Search" placeholder="${e(placeholder)}" value="${e(q)}"><kbd>/</kbd>${results?jumpResults:''}${page==='explore'&&(!modal.open||profiles.split())?ib('picture','picture','Find by image'):''}</div>`
const sizeButtons=()=>`<div class="seg sizes">${ib('size','grid','Large thumbnails','large',!S.small?'on':'')}${ib('size','compact','Small thumbnails','small',S.small?'on':'')}</div>`
function pickFilter(k){
 const active=filters[k]
 const title=e(active?(k==='Medium'?mediumNames[active]:cap(active)):k)
 const shown=k==='Discipline'||k==='Features'?'<span style="white-space:normal;line-height:1.1;text-align:center">'+title+'</span>':title
 const prompt=k==='Features'?'Any feature':'Any '+k.toLowerCase()
 const hint=k==='Discipline'?' aria-describedby="disciplineInfo"':''
 return `<label class="drop ${active?'chosen':''}">${shown}${icon('down')}<select data-filter="${k}" aria-label="${k}"${hint}>${options([['',prompt],...filterItems[k]],active)}</select></label>`
}
function explore(){
 return `<div class="title"><h1>Explore styles</h1><div class="line">
 ${btn('tryBridge','<span class="bridgeTaste">'+thumb(item('swan'))+thumb(item('y2k'))+'</span> Bridge two images','outline enterBridge')}
 ${btn('surprise',icon('dice')+'Surprise me','black')}</div></div>
 <div class="tools">${section==='works'?search('Search works, artists, dates or techniques…',true):search(matchMedia('(max-width:600px)').matches?'Search styles':'Search styles, moods, or describe a feeling…',true)}<div class="quick" ${section==='works'?'style="display:none"':''}>${['Mood','Material','Era','Density'].map(pickFilter).join('')}</div>
 ${section==='works'?btn('randomWork',icon('dice')+' Random work','outline'):btn('filters',icon('filters')+'Filters'+(Object.values(filters).filter(Boolean).length?' ('+Object.values(filters).filter(Boolean).length+')':''),'outline '+(filterOpen?'chosen':''))}${sizeButtons()}</div>
 ${filterOpen?`<div class="filterwell"><div class="line">${Object.keys(filterItems).map(pickFilter).join('')}<input id="neg" aria-label="Exclude" value="${e(filters.Exclude||'')}" placeholder="Exclude e.g. neon, glass">${btn('reset','Clear all','text')}</div>
 <small id="disciplineInfo">${e(disciplineScope)}</small>
  <div class="line"><span>Try a brief</span>${btn('preset','Museum after hours','soft','cabinet')}${btn('preset','Newspaper × synth × transit','soft','fusion')}</div></div>`:''}
 <div id="results"></div>`
}
function resultBar(n,isSearch,ranked){
 return `<div class="resultline"><div class="switch">${html([['guides','Style guides'],['studies','Object studies'],['works','Museum works']],([k,title])=>btn('section',title+' <span>'+number(k===section?n:k==='works'?queryCollection(works,q).length:ranked.filter(r=>k==='guides'||r.g.look).length)+'</span>',section===k?'active':'',k))}</div>
 ${isSearch?btn('reset','Clear all '+icon('close'),'text'):btn('shuffle',icon('shuffle')+'Shuffle','text')}</div>`
}
const highlights=[1,207,347,150,308,370,255,269,95,355,208,146,384,191,137,101,16,314,373,8,216,396,242,278,156,124,246,71,337,147,171,111,39,67].map(i=>works[i]).filter(Boolean)
const orderedWorks=uniq([...highlights,...works])
let illustrated=false,shuffled=null
function guideHints(text,search,fits=()=>true){
 if(!fmt(text))return ''
 const matches=search.matches.filter(r=>fits(r.g))
 const other=search.related.filter(r=>fits(r.g))
 const offer=matches.length?[]:search.corrections.filter(fits).slice(0,3)
 const count=matches.length
 let extra=''
 if(offer.length)extra='<div class="match spelling" role="status"><strong>Did you mean…</strong><div class="line">'+
  html(offer,g=>btn('correctSearch',e(g.name),'outline',g.key))+'</div></div>'
 else if(other.length||count){
  const description=matches[0]?.exact?'1 exact title':number(count)+(count===1?' full match':' full matches')
  const onward=page==='explore'&&matches[0]?.exact?btn('branch','Go further '+icon('trail'),'text',matches[0].g.key):''
  const more=other.length?'<details><summary>'+number(other.length)+(other.length===1?' related guide':' related guides')+'</summary>'+
   html(other,({g,missing})=>'<div>'+btn('detail',e(g.name),'text',g.key)+
    '<small>'+e(missing?'Missing “'+missing+'”':'Also matches these words')+'</small></div>')+'</details>':''
  extra='<div class="matchCounts"><span role="status">'+description+'</span>'+more+onward+'</div>'
 }
 return extra+toolbox.suggestProject(text)
}
function searchEmpty(clear,limited,guidesOnly,pilot=false){
 return '<div class="empty searchEmpty"><h2 role="status">'+(guidesOnly?'No matching guides':'No matches here')+'</h2><p>'+
  (pilot?'No illustrated application in this pilot matches all your choices. Other guides may still fit.':limited?'A filter may be narrowing your search.':'Try fewer words, or look up the term in the design index.')+
  '</p><div class="line">'+clear+btn('lookup','Search the index','black')+'</div></div>'
}
function results(){
 const searchOn=!!q||Object.values(filters).some(Boolean)
 const search=guideSearch(q,filters)
 const g=search.matches, hits=new Map(g.map(({g,hits})=>[g.key,hits]))
 let arr=section==='works'?queryCollection(orderedWorks,q):g.filter(x=>section==='guides'||x.g.look).map(x=>x.g)
 if(shuffled)arr.sort((a,b)=>shuffled.get(a.key)-shuffled.get(b.key))
 const parsed=parse(q)
 let banner=''
 const recipe=/synth/i.test(q)&&/newspaper|newsprint/i.test(q)&&/transit|metro/i.test(q)
 if(recipe&&section==='guides')banner=`<div class="match"><b>Newspaper × Analog Synthesizer × Transit Atlas</b>${btn('recipe','Try this mix '+icon('arrow'),'black','0')}</div>`
 else if(arr.length&&section!=='works'&&searchOn&&!(section==='guides'&&g[0]?.exact))banner=`<div class="match"><span><b>${e(arr[0].name)}</b> · ${e([...hits.get(arr[0].key),...Object.values(filters).filter(Boolean).map(v=>mediumNames[v]||v)].slice(0,6).join(' · ')||'Closest match')}${parsed.neg.length?' · excluding '+e(parsed.neg.join(', ')):''}</span>${btn('branch','Go further '+icon('trail'),'outline',arr[0].key)}</div>`
 const none=searchEmpty(btn('reset','Reset search','outline'),Object.values(filters).some(Boolean),section==='guides',!!filters.Discipline)
 const hints=section==='guides'?guideHints(q,search):''
 let note=section==='works'?'<p class="intro">Cleveland Museum of Art · Pick a work to inspect it, borrow a palette or follow its visual relatives in Drift.</p>':''
 if(section==='studies')note='<p class="intro">A selection from the guides. Open a study to magnify a detail in the original work and see what you could borrow.</p>'
 const explain=a=>{
  const application=applicationFor(a)
  if(application)return application.title
  const h=hits.get(a.key)
  return h?.length&&q&&h[0]!==a.name?'Matched '+h.slice(0,3).join(' · '):''
 }
 queue=arr.slice(0,limit)
 const host=$('#results')
 const selected=filters.Discipline?btn('clearDiscipline',e(filters.Discipline)+' · pilot ('+number(arr.length)+') '+icon('close'),'text','','Remove '+filters.Discipline+' and keep other filters'):''
 paging.paintGrid(host,resultBar(arr.length,searchOn,g)+selected+note+hints+banner+research.suggest(q)+(arr.length?grid(queue,explain):none))
 const cards=$('.grid',host)
 addPages(host,cards,arr,rows=>cards.insertAdjacentHTML('beforeend',html(rows,g=>card(g,explain(g)))))
}
function addPages(host,first,arr,append){
 paging.mount(host,first,arr.length,queue.length,32,btn('more',icon('plus')+' Show more','outline'),(from,to)=>{
  limit=to
  queue=arr.slice(0,to)
  append(arr.slice(from,to))
  return $('[data-act=detail][data-id="'+arr[from].key+'"]',host)
 },40)
}
function termRow(t){
 return `<article class="term"><div>${t.example?btn("detail",artView(item(t.example.work)),"study",t.key,"Explore "+t.name):""}${btn('detail',e(t.name),'name',t.key)}<small>${e(t.group)} · ${e(t.path.at(-1)||'Getty AAT')}</small></div><p>${e(t.description)}</p>${saveButton(t.key)}</article>`
}
function indexPage(){
 return `<div class="title"><h1>Design index</h1>${btn('about','Sources & credits '+icon('out'),'outline')}</div>
 <p class="intro wordIntro">${number(LIBRARY.researchIndex.count)} terms from the Getty Art &amp; Architecture Thesaurus. Search by word, artwork or maker.</p>
 <div class="tools">${search('Try herringbone, woodcut or a name…',true)}<label class="only"><input type="checkbox" id="illustrated" ${illustrated?'checked':''}> With artwork</label><select id="refGroup" aria-label="Index group">${options([['','All categories'],...opt(LIBRARY.researchIndex.groups)],refGroup)}</select>${btn('randomTerm',icon('dice')+'<span>Random term</span>','outline','','Random term')}</div><div id="indexRows"></div>`
}
const showTerms=research.render
function savedChoice(g){
 const index=S.compare.indexOf(g.key)
 const replacing=index<0&&S.compare.length===3
 const text=index>=0?icon('check')+(index+1)+' · Selected':replacing?'Replace…':icon('plus')+' Compare'
 const label=(index>=0?(index+1)+' · Selected. Remove '+g.name+' from comparison':replacing?'Replace a style with '+g.name:'Compare '+g.name)
 return btn('savedPick',text,'savedPick',g.key,label,replacing?'aria-haspopup="dialog"':'aria-pressed="'+(index>=0)+'"')
}
function savedVisuals(list){
 if(!list.length)return ''
 if(!list.some(g=>g.art))return '<h2>Visuals</h2>'+grid(list)
 const slots=html([0,1,2],i=>{
  const g=item(S.compare[i])
  const rank='<b>'+(i+1)+'</b>'
  if(!g)return '<span aria-hidden="true">'+rank+'</span>'
  return btn('savedPick',rank+thumb(g)+'<span>'+e(g.name)+'</span>'+icon('close'),'',g.key,'Remove '+g.name+' from comparison, position '+(i+1))
 })
 const view=icon('compare')+' Compare'
 return `<section class="savedVisuals" aria-labelledby="savedHeading">
  <div class="savedChooser">
   <div><h2 id="savedHeading">Choose up to three styles</h2><small role="status">${S.compare.length} of 3 selected</small></div>
   <div class="savedSlots" role="group" aria-label="Comparison order">${slots}</div>
   ${S.compare.length?route('compare',view,'black'):'<button class="black" disabled>'+view+'</button>'}
  </div>
  <div class="grid ${S.small?'compact':''}">${html(list,g=>card(g,'',true))}</div>
 </section>`
}
function focusSaved(k,slot=-1){
 const slots=$$('.savedSlots button',content)
 const next=slots[Math.min(slot,slots.length-1)]||$('.savedPick[data-id="'+k+'"]',content)||$('.savedPick',content)
 next?.focus({preventScroll:true})
 next?.scrollIntoView({block:'nearest'})
}
function savedPick(k,button){
 const slot=button.closest('.savedSlots')?S.compare.indexOf(k):-1
 if(S.compare.length===3&&!S.compare.includes(k)){
  const choices=html(S.compare,(id,i)=>btn('replaceCompared','<b>'+(i+1)+'</b>'+thumb(item(id))+e(allName(id)),'outline',k+'|'+id))
  return show('Replace a style','<p>Which style should <strong>'+e(allName(k))+'</strong> replace in Compare? Your saved items stay in order.</p>'+choices,'savedSwap')
 }
 actions.compare(k,button)
 focusSaved(k,slot)
}
function replaceCompared(value){
 const [key,old]=value.split('|'),index=S.compare.indexOf(old)
 if(index<0||!saved(key)||!item(key)?.art||S.compare.includes(key))return
 S.compare[index]=key
 hide()
 refreshMarks(key)
 focusSaved(key)
}
function savedPage(){
 const pending=!dictionary.length&&S.saved.some(research.isTerm)
 const list=S.saved.map(item).filter(Boolean)
 const canExport=!pending&&(list.length||S.mixes.length)
 queue=list
 return `<div class="title"><h1>Saved</h1>${btn('portable','Back up or restore','outline','','','aria-haspopup="dialog"')}</div>
 ${canExport?'<div class="collectionExport">'+btn('backup',icon('download')+'Export collection','text','','','aria-describedby="collectionInfo"')+'<p id="collectionInfo">JSON with full catalog records, mixes and locks. Excludes shelf pins and project text.</p></div>':''}
 ${parts.shelf.board()}
 ${S.mixes.length?'<h2>Mixes</h2>'+html(S.mixes,parts.saved):''}
 ${savedVisuals(list.filter(g=>!g.group))}
 ${list.some(g=>g.group)?'<h2>Index entries</h2>'+html(list.filter(g=>g.group),termRow):''}
 ${pending?research.wait():''}
 ${!pending&&!list.length&&!S.mixes.length?'<div class="empty">'+icon('book')+`<h2>Start a collection</h2><p>Bookmark a style, a museum work or an index entry. ${visitOnly?'Your picks last for this visit only.':'Your picks stay in this browser.'}</p>`+route('explore','Explore styles','black')+'</div>':''}
 ${S.history.length?'<h2>Recently viewed</h2>'+grid(S.history.map(item).filter(g=>g&&!g.group).slice(0,8)):''}`
}

const editorial=[
 ['When the lights go out','What happens when a specimen label becomes the only source of light?','natural cyano cabinet liminal radar',['Number each subject.','Trade outlines for the trace of light.','Keep the number. Turn the ground almost black.','Take the specimen away and leave the room.','Replace the vanished object with a signal.']],
 ['Machines you can almost touch','Follow the click of a switch from an ocean liner to a pixel.','streamline tape synth panel os',['Pull the eye forward with a continuous line.','Break the line into plastic keys.','Make every signal visible at the surface.','Scale the most urgent control up to a fist.','Recreate that sense of depth in two pixels.']],
 ['When ink misbehaves','Find the exact point where a print defect becomes the composition.','press riso new-wave-typo zine grunge',['Pressure gives each letter a different edge.','The gap between inks becomes a new color.','Let one word slip off its baseline.','Cut through the photograph and move it by hand.','Take away enough ink to make the paper speak.']],
 ['Room for a curve','A path from the natural world into a purely optical one.','wood craft art-nouveau psychedelic-posters op-art',['Look at the contour of a wing.','Repeat the contour until it forms the background.','Let one stem grow beyond the repeat.','Fill the spaces it leaves with letters.','Take away the letters. Can the stripes alone imply depth?']],
 ['Reading a city','Five ways to orient someone without a north arrow.','concrete blue map iso board'.replace('board','graph'),['Let a shadow reveal the entrance.','Take the roof off and label each part.','Sacrifice true distance for readable connections.','Give the stops height and a point of view.','Ignore geography and map only relationships.']],
 ['Yesterday’s tomorrow','Four futures and a doorway back to the present.','space y2k aero solar ma',['Reduce the room to a capsule.','Polish its skin into an orbit.','Let the sky into the screen.','Ask what would make that landscape habitable.','Come home to a single branch.']]
,['From thread to screen','Watch a line of thread turn into a pixel.','ikat brocade lace chevron pixel-art',['Start at the soft edge of a dyed stripe.','Pull a small figure away from its neighbors.','Replace that figure with the holes around it.','Let each cell change the direction of a line.','Choose the smallest unit that will hold the gesture.']],
 ['The shape of a pause','How empty space changes the speed of reading.','shamsa moon-window swan coral min',['Stretch the interval around a radiating center.','Cut a window into the silence.','Let the white paper draw the curve of the neck.','Leave only a sliver of light on the rim.','Set the words where that sliver was.']],
 ['A page keeps time','Read a motion study as an interface.','rubric trestle procession motion-study manual',['Let the second ink keep the beat.','Shorten each interval with distance.','Keep one ground line for all the figures.','Hold the view still and let a movement change.','Turn one instant into an instruction.']],
 ['A city in the rain','Begin with a weather effect and end at a switch.','night-rain wet-pavement street gantry panel',['Let rain pass over two planes.','Translate light into a broken reflection.','Keep a bright lane between dark signs.','Cut that lane into a series of windows.','Put each window under its own control.']]
]
function trails(){
 if(!trail)return `<div class="title"><h1>Visual trails</h1>${btn('surprise',icon('dice')+' Surprise me','black')}</div><div class="paths">${html(editorial,([title,sub,keys],i)=>btn('curated',`<span class="stack">${html(keys.split(' ').slice(0,3),k=>artView(item(k)))}</span><span class="between"><strong>${title}</strong>${icon('arrow')}</span><span>${sub}</span>`,'path',i))}</div>`
 const {steps,hold,title,notes}=trail
 const origin=steps[0]
 queue=steps
 const candidates=trail.pool||trailPool()
 const holds=tags(origin).filter(t=>candidates.filter(g=>tags(g).includes(t)).length>=5)
 return `<div class="title"><h1>${e(title)}</h1>${btn('trailsHome','All trails','outline')}</div>
 ${trail.note?'<p class="intro">'+e(trail.note)+' Use Back to return to your search.</p>':''}
 <div class="trailhead line">${notes?'':'<b>Keep</b>'+`<select id="hold" aria-label="Keep one quality">${options([['','Nothing fixed'],...opt(holds)],hold)}</select>`}
 ${btn('newTrail',icon('shuffle')+' Take another path','outline')}${btn('saveTrail',icon('book')+' Save all five','black')}</div>
 <div class="journey">${html(steps,(g,i)=>`<div><div class="stop">${pad(i)} ${i<4?icon('arrow'):''}</div>${card(g)}<p>${e(notes?notes[i]:i?(hold?'Keep '+hold+'. ':'')+(g.layout===origin.layout?'Change the surface to '+g.materials.join(' and ')+'.':arrangements[g.layout][0]):g.rule)}</p>${btn('branch','Branch here '+icon('trail'),'text',g.key)}</div>`)}</div>
 <div class="line">${btn('trailCompare',icon('compare')+' Compare first, middle & last','outline')}${btn('trailRecipe',icon('mix')+' Mix the three','outline')}</div>`
}
function trailPool(){
 let pool=rank('',{Exclude:[...parse(q).neg,filters.Exclude].filter(Boolean).join(' ')}).map(r=>r.g)
 return pool.length>=5?pool:guides
}
// Keep private search terms and generated trails in this document only.
// Browser entries carry a short-lived handle, never the query or filters.
const trailVisits=new Map()
let trailSerial=0
function trailEntry(){
 const active=trailVisits.get(history.state?.trailVisit)
 if(active)active.path=trail // Replacing stops does not create another Back step.
 if(page!=='explore'||location.hash!=='#explore')return {}
 const id=performance.timeOrigin+'-'+(++trailSerial)
 const trigger=!trail?'a[href="#trails"]':document.activeElement?.dataset.act==='surprise'?'[data-act=surprise]':'.match [data-act=branch]'
 trailVisits.set(id,{q,filters:{...filters},limit,filterOpen,section,shuffled,illustrated,refGroup,trigger,top:scrollY,path:trail})
 if(trailVisits.size>32)trailVisits.delete(trailVisits.keys().next().value)
 history.replaceState({...history.state,trailSource:id},'')
 return {trailVisit:id}
}
function restoreTrailSource(){
 const prior=trailVisits.get(history.state?.trailSource)
 if(!prior||page!=='trails'||location.hash!=='#explore')return false
 hide()
 page='explore';trail=null;q=prior.q;filters={...prior.filters};limit=prior.limit
 filterOpen=prior.filterOpen;section=prior.section;shuffled=prior.shuffled;illustrated=prior.illustrated;refGroup=prior.refGroup
 draw()
 const origin=$(prior.trigger)||$('#query',content)
 origin.focus({preventScroll:true})
 window.scrollTo(0,prior.top)
 return true
}
function requestTrail(key){
 const lead=item(key)
 if(page!=='explore'||!q&&!Object.values(filters).some(Boolean))return journey(lead)
 const {neg,terms}=parse(q)
 const poolFor=(text,choices)=>rank(text,choices).map(r=>r.g).filter(g=>section!=='studies'||g.look)
 const same=poolFor(q,filters)
 const excluded=[...neg,filters.Exclude].filter(Boolean).join(' ')
 const wider=rank('',{Exclude:excluded}).map(r=>r.g)
 const constrained=same.length>=5
 let relaxed=[]
 const density=filters.Density||terms.find(t=>den.includes(t))
 if(!constrained&&density&&!neg.includes(density)){
  const choices={...filters}
  delete choices.Density
  const text=q.split(/\b/).filter(t=>t.toLowerCase()!==density).join('')
  relaxed=poolFor(text,choices)
  if(!same.every(g=>relaxed.includes(g)))relaxed=[]
 }
 const keep=constrained?'Make five from these matches':'Keep my criteria'
 const description=constrained?'Make a path from the matches or explore related styles.':'A trail needs five styles. You can stay with these results or broaden the search for this trail.'
 const option=(id,title,cls)=>'<button class="'+cls+'" data-path="'+id+'">'+title+'</button>'
 show('Build a five-stop trail','<div class="reading"><p><strong>'+number(same.length)+' '+(same.length===1?'match':'matches')+'</strong> · '+description+'</p>'+
  '<p>Start with '+e(lead.name)+'. '+(excluded?'Keep excluding '+e(excluded)+'. ':'')+'Back restores your search.</p>'+
  '<div class="pathChoice">'+option('same',keep,'black')+
  (relaxed.length>=5?option('density','Allow other densities · '+number(relaxed.length)+' matches','outline'):'')+
  (wider.length>=5?option('all','Explore beyond these criteria','outline'):'')+'</div></div>')
 for(const b of $$('[data-path]',modal))b.onclick=()=>{
  const choice=b.dataset.path
  hide()
  if(choice==='same'&&!constrained)return
  const pool=choice==='same'?same:choice==='density'?relaxed:wider
  if(pool.length<5||!pool.includes(lead))return
  const note=choice==='same'?'All stops match your search.':choice==='density'?'Only density was broadened.':'Exploring beyond your matches.'+(excluded?' Your exclusions still apply.':'')
  journey(lead,'',pool,note)
 }
 $('[data-path=same]',modal).focus()
}
function journey(g,hold='',chosen,note=''){
 let pool=chosen||page==='trails'&&trail?.pool||trailPool()
 if(!note&&page==='trails')note=trail?.note||''
 if(!pool.includes(g))pool=[g,...pool]
 trail={steps:five(g,hold,pool),pool,hold,note,title:hold?'Five directions · '+cap(hold):'Five degrees from '+g.name}
 go('trails')
}
function show(title,body,cls='',extra=''){
 if($('#status',modal))document.body.append($('#status'))
 extra=profiles.child(cls)+extra
 modal.className=cls
 modal.innerHTML=`<div class="dialogbar"><h2 id="dialog-title">${e(title)}</h2><div class="line">${extra}${ib('close','close','Close')}</div></div>${storageHint}<div class="inside">${body}</div>`
 if(!modal.open){restoring=document.activeElement;modal.showModal()}
 modal.scrollTop=0
 $('[data-act="close"]',modal).focus({preventScroll:true})
}
function hide(){profiles.leave();paging.beforeClose();if(modal.open)modal.close();current=null;expanded=''}
modal.addEventListener('close',()=>{
 if(modal.open)return
 current=null;expanded=''
 document.body.append($('#status'))
 // Native dialogs usually restore focus immediately. The close event is queued
 // and another control may already have focus by the time this listener runs.
 if(restoring?.isConnected&&(document.activeElement===document.body||modal.contains(document.activeElement)))restoring.focus({preventScroll:true})
 profiles.closed()
 restoring=null
})
modal.addEventListener('click',ev=>{if(ev.target===modal){let b=modal.getBoundingClientRect();if(ev.clientX<b.x||ev.clientX>b.right||ev.clientY<b.y||ev.clientY>b.bottom)hide()}})

function showDetail(k,direct=false){
 // Linked terms and works may point to each other inside the same dialog.
 if(location.hash.startsWith('#style/')&&!paging.atRecord()&&location.hash!=='#style/'+k&&(item(k)?.image||research.isTerm(k))&&!$('#pictureSearch[open]')){
  history.replaceState(history.state,'','#style/'+k)
 }
 if(!item(k)&&research.isTerm(k))return research.deferDetail(k)
 const g=item(k)
 if(!g)return
 current=k;expanded=''
 S.history=uniq([k,...S.history]).slice(0,20);persist()
 let pos=queue.indexOf(g),extra=ib("share","copy","Copy public link",k)+(pos>=0&&queue.length>1?ib('prev','back','Previous')+ib('next','arrow','Next'):'')+saveButton(k)
 if(g.group){
  const related=dictionary.filter(t=>t!==g&&t.path.at(-1)===g.path.at(-1)).sort((a,b)=>Math.abs(dictionary.indexOf(g)-dictionary.indexOf(a))-Math.abs(dictionary.indexOf(g)-dictionary.indexOf(b))).slice(0,5)
  const keyword=g.name.split(' (')[0].toLowerCase()
  let r=works.filter(w=>blobs.get(w.key).includes(fmt(keyword))).slice(0,3)
  research.detail(g,related,r,extra);return
 }
 if(g.image){
  const peak=g.edge.indexOf(Math.max(...g.edge))
  show('Museum work',`<div class="detail"><div><button data-act="inspect" data-id="${g.key}" class="zoomTarget"><img class="museum" src="${g.image}" alt="${e(g.alt||g.name)}"><span>${icon('focus')} Inspect</span></button></div><div>
  <small>${e(g.family)} · ${e(g.date)}</small><h1>${e(g.name)}</h1><p>${e(g.artist||'Maker not listed')}</p><p>${e(g.place)}<br>${e(g.technique)}</p>
  ${palette(g.colors)}
  ${studyFor(g)}${research.workLink(g)}${pictureFinder.invite(g)}
  ${pottery.museumLink(k)}${valueStudio.invite(k)}
  ${g.family==='Painting'&&page!=='room'?route('room/'+k,'Try this painting in the Reading room '+icon('arrow'),'drawerLink'):''}
  ${page==='lesson'&&$('#nightDesk')?'':route('lesson/cabinet/velvet/43/'+g.key,'Find in Night Archive · '+nightRegister.code(works.indexOf(g))+' '+icon('arrow'),'drawerLink')}
  ${parts.tray(g)}
  <h3>Borrow the balance</h3><p>The ${['left','middle','right'][peak]} third has the most variation between neighboring rows of pixels. Try anchoring the main image there and leave the quieter area for type.</p><small>Local image analysis · estimated colors, including the background</small>
  <div class="line actions">${btn('drift',icon('drift')+' Drift','outline',k)}${btn('borrow',icon('mix')+(parts.textile(k)?' Try palettes':' Use in mixer'),'black',k)}${btn('affinity','Find color relatives','outline',k)}</div>
  <p>${external(g.url,'Cleveland Museum of Art · '+g.accession)}<br>${e(g.credit)} · CC0</p></div></div>`,'wide',extra);return
 }
 profiles.open(g,extra,direct)
}
function affinity(k){
 const g=item(k),other=g.image?guides:works
 const src=g.colors||g.palette
 const matches=nearestColors(src,other).slice(0,9)
 current=null
 show('Color relatives',`<div class="seed">${artView(g)}<div><h2>${e(g.name)}</h2>${colorBands(src)}</div></div><p>Closest palettes by perceptual color distance. A visual resemblance doesn’t imply a historical link.</p>${grid(matches)}`,'wide echoes')
 queue=matches
}
function getRecipe(id){
 if(id==='mix')return S.mix
 if(id==='edition')return inkPress.mix()
 if(id==='program')return playbill.mix()
 if(id==='register')return nightRegister.mix()
 if(id==='pair')return pairs.recipe()
 if(id==='clues'&&$('#clues'))return threeClues.recipe()
 if(id==='recipe'&&page==='recipe')return parts.recipe()
 return getMix(id)
}
const editableRecords=p=>p.records.map(r=>r.slice(0,3).join(' | ')).join('\n')
function contentFields(p,c){
 return `<label>Project title<input name="title" value="${e(p.title)}" required></label>
 <label>Subtitle<input name="subtitle" value="${e(p.subtitle)}"></label>
 <label>Records · one per line<small>Separate title, caption and details with a vertical bar |</small><textarea name="list" rows="7">${e(c.list??editableRecords(p))}</textarea></label>
 <label>Project brief · included in the design brief<textarea name="brief" rows="3" placeholder="Audience, task, constraints…">${e(c.brief)}</textarea></label>`
}
function edit(){
 const form=`<form id="edit">${contentFields(project(),S.case==='Your content'?S.custom:{brief:S.custom.brief})}
 <button class="black" type="submit">Use this content ${icon('arrow')}</button></form>`
 if(page==='lesson'&&$('#foldStage'))return playbill.edit(form)
 show('Edit content',form)
}
// Keep the export copy on this dialog. Opening or editing it never applies a recipe.
function showBrief(id){
 const chosenMedium=profiles.medium(id)||(id==='edition'?inkPress.medium():id==='program'?playbill.medium():id==='register'?nightRegister.medium():S.medium)
 const scenario=profiles.scenario(id)||S.case
 const p=cases[scenario]||project()
 const draft={p,scenario,notes:S.custom.brief,selected:S.selected<p.records.length?S.selected:0}
 let fields=scenario==='Your content'?S.custom:{brief:draft.notes}
 let medium=chosenMedium
 const edits=new Map()
 current=null
 mixForExport=getRecipe(id).slice()
 show('Design brief',`<section id="briefPanel">
 <div class="between"><select id="briefMedium" aria-label="Brief medium">${options(Object.entries(mediumNames),chosenMedium)}</select><button class="outline" data-act="edit" id="editBrief">Edit content</button></div>
 <p class="briefNote" id="briefHint"><b id="briefCarry" hidden>Project notes carry over to examples. </b>Each format keeps its own text until you close this brief. Mixer stays unchanged.</p>
 <textarea id="brief" aria-label="Design brief" aria-describedby="briefHint briefScope" rows="13"></textarea>
 <p class="briefNote" id="briefScope">Copy brief and Markdown use only the text above. JSON also keeps the title, subtitle and all records. Working HTML uses those fields without brief notes. Change them in <b>Edit content</b>.</p>
 <div class="line">${btn('copyBrief',icon('copy')+'Copy brief','black')}${btn('md',icon('download')+'Markdown','outline')}${btn('json','JSON + tokens','outline','','','aria-describedby="briefScope"')}${btn('css','CSS variables','outline')}${diagrams.notes[mixForExport[1]]?btn('saveBand','Border SVG','outline'):''}${btn('prototype',icon('download')+'Working HTML','outline','','','aria-describedby="briefScope"')}</div>
 </section><div id="briefEditor" hidden></div>`,'export')
 const panel=$('#briefPanel'),editor=$('#briefEditor'),body=$('#brief'),picker=$('#briefMedium'),editButton=$('#editBrief')
 panel.draft=draft
 const generated=()=>brief(mixForExport,medium,draft)
 function capture(){
  if(body.value===generated())edits.delete(medium)
  else edits.set(medium,body.value)
 }
 function render(){
  $('#briefCarry').hidden=draft.scenario==='Your content'||!String(draft.notes??'').trim()
  body.value=edits.get(medium)??generated()
  body.scrollTop=0
 }
 picker.onchange=()=>{capture();medium=picker.value;render()}
 function back(){
  editor.hidden=true
  editor.replaceChildren()
  panel.hidden=false
  modal.scrollTop=0
  editButton.focus({preventScroll:true})
 }
 editButton.onclick=ev=>{
  ev.stopPropagation()
  capture()
  panel.hidden=true
  editor.innerHTML=`<form id="edit">
   <p class="briefNote">Change only this export. Your Mixer project will stay as it is.</p>
   ${contentFields(draft.p,fields)}
   ${edits.size?`<label class="briefConfirm"><input type="checkbox" required> Rebuild the brief and replace my manual text edits in ${e([...edits.keys()].map(k=>mediumNames[k]).join(', '))}.</label>`:''}
   <div class="line"><button class="black" type="submit">Update this brief</button><button class="outline" type="button">Cancel</button></div></form>`
  editor.hidden=false
  modal.scrollTop=0
  $('input[name=title]',editor).focus()
  $('button[type=button]',editor).onclick=back
  $('#edit',editor).onsubmit=event=>{
   event.preventDefault()
   event.stopPropagation()
   fields=Object.fromEntries(new FormData(event.target))
   // Title and notes alone must not strip the source records and their credits.
   if(fields.list===(draft.list??editableRecords(draft.p))){
    draft.p={...draft.p,title:fields.title,subtitle:fields.subtitle}
   }else{
    Object.assign(draft,{p:customProject(fields),scenario:'Your content',selected:0})
   }
   draft.list=fields.list
   draft.notes=fields.brief
   edits.clear()
   render()
   back()
   toast('Brief updated. Mixer unchanged.')
  }
 }
 render()
}
modal.addEventListener('cancel',ev=>{
 const cancel=$('#briefEditor button[type=button]',modal)
 if(cancel){ev.preventDefault();cancel.click()}
})
function editCompare(){
 show('Choose up to three styles',`<div class="between"><span id="count">${S.compare.length} selected</span>${btn('viewCompare','View comparison','black')}</div><div class="picks">${html(guides,g=>btn('compare',artView(g)+'<span>'+e(g.name)+'</span>','pick '+(S.compare.includes(g.key)?'picked':''),g.key))}</div>`,'wide')
}
function enlarge(k){
 expanded=k
 show(mixName(getRecipe(k)),`<div class="stage">${proof(getRecipe(k))}</div><div class="line actions">${btn('print','Print preview','outline')}${btn('brief','Get brief','black',k)}</div>`,'wide enlarging')
}

const viewTitles={drift:'Drift',compare:'Compare',mixer:'Mixer',index:'Design index',saved:'Saved',trails:'Visual trails',recipe:'Recipe card'}
function draw(){
 if(page!=='library')document.title=(viewTitles[page]?viewTitles[page]+' · ':'')+siteName
 document.body.dataset.view=page==='library'?document.documentElement.dataset.library:''
 header()
 cutaway.release()
 if(page==='library')return library.draw()
 content.innerHTML=({explore,drift,compare:comparison,mixer,index:indexPage,saved:savedPage,trails,recipe:parts.card})[page]()
 if(page==='mixer'||page==='compare'||page==='recipe')$$('[data-proof],#working').forEach(p=>revealRecord(p))
 if(page==='recipe')cutaway.mount()
 if(page==='explore')results()
 if(page==='index')showTerms()
}
function go(dest,{reading=false,record}={}){
 profiles.leave()
 if(dest==='tools'||dest.startsWith('tools/'))return toolbox.open(dest,true)
 if(dest==='values'||dest.startsWith('values/'))return valueStudio.open(dest,true)
 if(dest==='vessel'||dest.startsWith('vessel/'))return pottery.open(dest,true)
 if(dest==='room'||dest.startsWith('room/'))return readingRoom.open(dest,true)
 if(dest==='bindery'||dest.startsWith('bindery/'))return bindery.open(dest.split('/')[1],true)
 if(dest.startsWith('recipe/'))return parts.openCard(dest.slice(7),true)
 if(/^trail\/\d+$/.test(dest)&&editorial[+dest.slice(6)])return actions.curated(dest.slice(6))
 let target=dest
 if(dest==='index'||dest.startsWith('index/')){
  target=research.read(dest)
  dest='index'
 }
 if(dest==='atlas'||dest.startsWith('atlas/'))return atlas.open(dest,true)
 if(dest==='compose'||dest.startsWith('compose/'))return posterBench.open(dest,true)
 if(dest==='print-room'||dest.startsWith('print-room/'))return printRoom.open(dest.split('/')[1],true)
 if(dest.startsWith('layers/')&&layers.open(dest.split('/')[1],dest.split('/')[2],true))return
 if(dest.startsWith('pair/')){
  const [,pair,bits,mode]=dest.split('/')
  if(pairs.open(pair,bits,true,mode))return
 }
 if(dest.startsWith('lesson/')&&item(dest.split('/')[1])?.lesson){lessons.open(dest.split('/')[1],true,inkPress.fromPath(dest)||playbill.fromPath(dest)||nightRegister.fromPath(dest));return}
 if(dest==='drift'){driftRoute(driftFrom,driftTo,lens,driftFilter);return}
 const nextState=dest==='trails'?trailEntry():{}
 hide()
 if(dest!==page){q='';filters={};shuffled=null;refGroup='';limit=32;filterOpen=false;section='guides'}
 page=dest
 // Following a control adds a stop. Reading a URL can only normalize its own entry.
 const hash=record?'#style/'+record:'#'+target
 if(location.hash!==hash)history[reading?'replaceState':'pushState'](nextState,'',hash)
 draw();window.scrollTo(0,0)
}
function urlChange(){
 if(pictureFinder.restore())return
 if(/^#picture(?:\/|$)/.test(location.hash)){
  const id=location.hash.split('/')[1],resume=!!history.state?.picVisit
  history.replaceState({},'','#explore')
  go('explore')
  pictureFinder.open(id,resume)
  return
 }
 if(profiles.restore()||paging.restore()||restoreTrailSource()||restoreGrid())return
 if(page==='recipe'&&cutaway.resume())return
 if(location.hash==='#content'){
  // A pasted legacy skip link still needs to render its owning view.
  history.replaceState({},'',document.documentElement.dataset.library?location.href.split('#')[0]:'#explore')
  urlChange()
  skipContent()
  return
 }
 if(location.hash==='#tools'||location.hash.startsWith('#tools/'))return toolbox.open(location.hash.slice(1))
 if(page==='tools'&&toolbox.resume())return
 if(document.documentElement.dataset.library&&(!location.hash||location.hash.startsWith('#view?'))){
  hide();page='library';library.read();draw();return
 }
 const [r,id,to,mode,scope]=location.hash.slice(1).split('/')
 const read=(dest,record)=>go(dest,{reading:true,record})
 if(r==='values')return valueStudio.open(location.hash.slice(1))
 if(r==='vessel')return pottery.open(location.hash.slice(1))
 if(r==='room')return readingRoom.open(location.hash.slice(1))
 if(r==='bindery')return bindery.open(id)
 if(r==='recipe')return parts.openCard(location.hash.slice(8))
 if(r==='atlas')return atlas.open(location.hash.slice(1))
 if(r==='compose')return posterBench.open(location.hash.slice(1))
 if(r==='print-room')return printRoom.open(id)
 if(r==='layers'&&layers.open(id,to))return
 if(r==='pair'&&pairs.open(id,to,false,mode))return
 if(r==='lesson'&&item(id)?.lesson){lessons.open(id,false,inkPress.fromPath(location.hash.slice(1))||playbill.fromPath(location.hash.slice(1))||nightRegister.fromPath(location.hash.slice(1)));return}
 if(r==='drift'){driftRoute(item(id)&&!item(id).group?id:'swan',to,Object.hasOwn(lensNames,mode)?mode:'balance',scope,false);return}
 if(r==='studies'){read('explore');actions.section('studies');return}
 if(r==='index')return read(location.hash.slice(1))
 if(r==='style'&&research.isTerm(id)){read('index',id);showDetail(id);return}
 if(r==='style'&&(item(id)?.art||parts.textile(id)))return profiles.direct(id,to)
 if(r==='style'&&item(id)){read('explore',id);showDetail(id);return}
 if(r==='style'){
  // Replace the stale address so Back reaches the referring page.
  history.replaceState({},'','#explore')
  go('explore')
  orientation.missingGuide()
  return
 }
 if(r==='search'&&Object.hasOwn(presets,id)){read('explore');reset(presets[id]);return}
 if(r==='mix'&&id==='instrument'){history.replaceState({},'','#mixer');S.case='Field guide';actions.recipe('0');return}
 if(r==='trail'&&editorial[+id]){history.replaceState({},'','#trails');actions.curated(id);return}
 if(r==='trails')trail=trailVisits.get(history.state?.trailVisit)?.path||null
 read(['mixer','compare','trails','saved'].includes(r)?r:'explore')
}
window.addEventListener('popstate',urlChange)
function reset(v=''){q=v;filters={};limit=32;section='guides';shuffled=null;refGroup='';illustrated=false;if(page==='index')research.sync();draw()}
function setMix(mx){
 parts.update(mx);persist();go('mixer')
}
function updateBookmarks(k){
 for(const b of $$('button[data-id="'+k+'"].bookmark')){
  b.classList.toggle('saved',saved(k))
  b.title=bookmarkLabel(k)
  b.setAttribute('aria-label',b.title)
  b.innerHTML=icon('book',saved(k))
 }
}
function refreshMarks(k){
 const focus=document.activeElement
 const bookmarks=$$('.bookmark',content)
 const index=bookmarks.indexOf(focus)
 persist();header()
 if(page==='library')library.updateMarks()
 if(page==='saved'||page==='compare')draw()
 updateBookmarks(k)
 if(index>=0&&!focus.isConnected){
  const list=$$('.bookmark',content)
  const next=list.find(b=>b.dataset.id===k)||list[Math.min(index,list.length-1)]||content
  next.focus({preventScroll:true})
  next.scrollIntoView({block:'nearest'})
 }
 $$('button[data-id="'+k+'"].cmp').forEach(b=>b.outerHTML=cmpButton(k))
}
function step(delta){
 let pos=queue.indexOf(item(current))
 if(pos>=0&&queue.length>1)showDetail(queue[(pos+delta+queue.length)%queue.length].key)
}
const actions={
 discover,
 saveBand:k=>{
  const mix=k?getMix(k):mixForExport
  download('design-style-library-'+mix[1]+'-border.svg',diagrams.band(mix,true),'image/svg+xml')
 },
 ...driftActions,...pairs.actions,...signals.actions,...layers.actions,...printRoom.actions,...posterBench.actions,...atlas.actions,...research.actions,...parts.actions,...cutaway.actions,...bindery.actions,...readingRoom.actions,...pottery.actions,...profiles.actions,
 picture:key=>pictureFinder.open(key),close:hide,detail:(key,button)=>{
  if(!pictureFinder.inspect(key,button))paging.inspect(key,button)
  showDetail(key)
  if(page==='library'&&button?.matches('.lOpen,.lItemTitle')&&!applicationFor(item(key))&&library.worked(item(key)))profiles.actions.pfJump('examples')
 },next:()=>step(1),prev:()=>step(-1),
 save:k=>{
  S.saved=saved(k)?S.saved.filter(v=>v!==k):[k,...S.saved]
  refreshMarks(k)
  saveFeedback(saved(k)?'Saved to your collection':'Removed from saved',saved(k)?'Added to collection':'Removed from collection')
 },
 color:copy,savedPick,replaceCompared,
 compare:(k,button)=>{
  if(S.compare.includes(k))S.compare=S.compare.filter(v=>v!==k)
  else if(S.compare.length<3)S.compare.push(k)
  else{toast('Three styles selected. Remove one in Compare first.');return}
  refreshMarks(k)
  if(modal.open&&$('#count',modal)){
   $('#count',modal).textContent=S.compare.length+' selected'
   $$('[data-act=compare]',modal).forEach(b=>b.classList.toggle('picked',S.compare.includes(b.dataset.id)))
  }else if(profiles.showing())profiles.compare()
  else if(modal.open&&current===k){
   const b=$('[data-act=compare]',modal)
   if(b)b.innerHTML=icon('compare')+(S.compare.includes(k)?' Added':' Compare')
  }
  if(button?.dataset.act!=='savedPick')toast(S.compare.includes(k)?'Added to comparison':'Removed from comparison')
 },
 portable:()=>portableSaves.open(),
 backup:()=>download('design-style-library-collection.json',JSON.stringify({saved:S.saved.map(item),mixes:S.mixes.map(m=>m.map(mixItem)),sourceKeys:S.mixes,locks:S.mixLocks},null,2),'application/json'),
 firstResult,reset:()=>reset(),
 preset:k=>{filterOpen=false;reset(presets[k]||'quiet uncanny')},
 section:k=>{section=k;limit=32;filters={};filterOpen=false;draw()},
 size:id=>{S.small=id==='small';persist();draw()},
 filters:()=>{
  filterOpen=!filterOpen
  draw()
  const target=filterOpen?$('.filterwell select'):$('#content [data-act=filters]')
  target?.focus({preventScroll:true})
 },
 clearDiscipline:()=>{delete filters.Discipline;limit=32;draw();$('#query').focus({preventScroll:true})},

 shuffle:()=>{shuffled=new Map(shuffle([...guides,...works]).map((g,i)=>[g.key,i]));results()},
 lookup:()=>{const prev=page==='library'?$('#libSearch').value:q;go('index');reset(prev);$('#query').focus()},
 correctSearch:key=>{
  const field=$(page==='library'?'#libSearch':'#query')
  field.value=item(key).name
  field.dispatchEvent(new Event('input',{bubbles:true}))
  field.focus()
 },
 randomWork:()=>showDetail(sample(queryCollection(works,q))?.key||sample(works).key),

 copyTerm:k=>copy(research.note(item(k))),
 useTerm:k=>{S.custom.brief+='\nResearch reference · '+research.note(item(k));persist();go('mixer');toast('Reference added to the design brief')},
 tag:t=>{go('explore');reset(t)},
 surprise:()=>{const picks=rank(q,filters).map(x=>x.g);journey(sample(picks.length?picks:guides))},
 branch:requestTrail,
 curated:i=>{let [title,sub,keys,notes]=editorial[+i];trail={title,notes,steps:keys.split(' ').map(item)};go('trails')},
 trailsHome:()=>{trail=null;go('trails')},
 newTrail:()=>journey(trail.steps[0],trail.hold),
 saveTrail:()=>{S.saved=[...trail.steps.map(x=>x.key).filter(k=>!saved(k)),...S.saved];persist();draw();saveFeedback('Trail saved as five styles','Added five styles')},
 trailCompare:()=>{S.compare=[0,2,4].map(i=>trail.steps[i].key);persist();go('compare')},
 trailRecipe:()=>setMix([0,2,4].map(i=>trail.steps[i].key)),
 affinity,remix:k=>{
  if(profiles.medium(k))return profiles.launch()
  const {med}=parse(q)
  if(med.length)S.medium=med[0]
  if(k==='cabinet'&&S.case!=='Your content'){S.case='Museum register';S.medium='d';S.selected=0}
  setMix(getMix(k))
 },
 launch:s=>{let [k,m]=s.split('|');S.medium=m;setMix(getMix(k))},
 choose:editCompare,viewCompare:()=>go('compare'),
 load:()=>show('Start with a recipe','<div class="recipes">'+html(starter,(m,i)=>btn('recipe','<span class="stack">'+html(m,k=>artView(item(k)))+'</span>'+e(['The instrument guide','Museum after hours','Ink in a quiet room','Botanical telemetry'][i])+' '+icon('arrow'),'path',i))+'</div>'),
 recipe:i=>{S.medium=+i===1?'d':'m';if(S.case!=='Your content')S.case=+i===1?'Museum register':'Field guide';S.selected=0;setMix(starter[+i])},
 pick:i=>parts.choose(i),
 ingredient:k=>parts.pick(k,mixPick),
 medium:m=>{S.medium=m;persist();draw();$('[data-act=medium][data-id="'+m+'"]').focus({preventScroll:true})},
 entry:(i,b)=>{
  if(b.closest('#nightDesk,#cabinetProject'))return nightRegister.choose(+i,!!b.closest('#nightDesk'))
  if(b.closest('#programProject'))return playbill.choose(+i,b.matches('.pNext')?'.pNext':'.entry.selected')
  if(b.closest('#inkProject'))return inkPress.choose(+i,recordTarget(b))
  S.selected=+i;persist()
  let par=b.closest('[data-proof],#working,.enlarging .stage')
  const target=recordTarget(b),onLine=!!b.closest('.routeStrip')
  const data=project()
  $$('[data-proof],#working,.enlarging .stage').forEach(p=>{
   const mix=p.id==='working'?S.mix:getRecipe(p.dataset.proof||expanded)
   if($('.drawerRack',p))nightRegister.selectMount(p,+i,mix,S.medium,data,S.case,p===par)
   else if($('.registerIndex',p)&&S.medium!=='p'){
    $('.lead',p).outerHTML=proofLead(mix,S.medium,+i,data.records)
    $('.pHead b',p).textContent=pad(+i)+' / '+data.records.length
    $$('.entry',p).forEach((row,j)=>{
     row.classList.toggle('selected',j===+i)
     row.setAttribute('aria-pressed',String(j===+i))
    })
    if($('.pNext',p))$('.pNext',p).dataset.id=String((+i+1)%data.records.length)
   }else p.innerHTML=proof(mix,S.medium,S.selected,data)
   revealRecord(p,p===par&&!onLine)
  })
  if(page==='recipe')cutaway.align()
  $(target,par)?.focus({preventScroll:true})
 },
 edit,brief:showBrief,expand:enlarge,ticket:openTicket,
 prototype:async()=>{try{await exportPrototype(mixForExport,$('#briefMedium').value,$('#briefPanel').draft);toast('Prototype exported')}catch(err){toast(err.message)}},
 export:showBrief,copyBrief:()=>copy($('#brief').value),
 md:()=>download('design-style-library-'+$('#briefMedium').value+'.md',$('#brief').value,'text/markdown'),
 json:()=>download('design-style-library-project.json',JSON.stringify({direction:mixForExport.map(mixItem),ingredients:parts.record(mixForExport),content:$('#briefPanel').draft.p,brief:$('#brief').value,medium:$('#briefMedium').value,tokens:tokens(mixForExport)},null,2),'application/json'),
 print:()=>window.print(),
 keys:()=>show('Keyboard shortcuts','<div class="reading">'+html([['/','Focus search'],['↓','Jump from search to results in Explore, Libraries or Index'],['T','Open design tools'],['Esc','Close a panel'],['← →','Move through open entries'],['S','Save an open entry'],['↑ ↓','Step through preview records'],['Ctrl + Z','Undo an ingredient change in Mixer'],['Ctrl + Shift + Z','Redo an ingredient change'],['?','Show shortcuts']],([k,v])=>'<p><kbd>'+k+'</kbd> '+v+'</p>')+'</div>'),
 about:()=>show('About the library',`<div class="reading"><p>${guides.length} design guides with art studies, ${works.length} museum works and ${number(LIBRARY.researchIndex.count)} historical index terms. No generated combinations count toward those totals.</p>
 <h3>Design guides</h3><p>The collection includes original interpretations and ${guides.filter(g=>g.art.vector).length} editable vector drawings by Forma contributors (MIT). Eras are visual cues. Generated illustrations and code drawings are illustrative, including any lettering. The ${guides.filter(g=>g.look).length} object studies pair original design advice with specific museum works. Drift uses measured visual resemblance. No historical connection is implied.</p>
 <h3>Museum works</h3><p>${external('https://www.clevelandart.org/open-access','Cleveland Museum of Art')} · CC0 open-access web images and metadata. Full object details and credits accompany each work. Thumbnail framing, palette analysis and design suggestions are local interpretations.</p>
 <h3>Historical index</h3><p>Contains information from the ${external('https://data.getty.edu/vocabularies/docs/','Getty Art & Architecture Thesaurus')} (CC0). Consulted December 2026. Selected English scope notes may reflect older cataloging language. Study the original context before adapting a motif.</p>
 <p>Fonts distributed with their licenses in assets/type. Saved lists and custom text live in this browser. Dropped pictures are analyzed in this tab and never uploaded. A Drift link contains only catalog keys and controls. Outside reference links require internet access. GitHub Pages logs visitor IP addresses for security.</p><a href="tour.html">Illustrated tour ${icon('out')}</a></div>`)
}
document.addEventListener('click',ev=>{
 const view=ev.target.closest('a[data-layout]')
 if(view&&!ev.ctrlKey&&!ev.metaKey&&!ev.shiftKey){
  ev.preventDefault()
  return changeLayout(view)
 }
 const a=ev.target.closest('a[href^="#"]')
 if(a?.hasAttribute('data-application')){
  if(!ev.ctrlKey&&!ev.metaKey&&!ev.shiftKey&&!ev.altKey){
   ev.preventDefault()
   actions.detail(a.dataset.id,a)
  }
  return
 }
 if(a&&!ev.ctrlKey&&!ev.metaKey){
  ev.preventDefault()
  if(a.hash==='#content')return skipContent()
  if(a.hash==='#trails')trail=null
  go(a.hash.slice(1));return
 }
 const b=ev.target.closest('[data-act]')
 if(b&&!b.disabled)actions[b.dataset.act]?.(b.dataset.id,b)
})
document.addEventListener('input',ev=>{
 let t=ev.target
 if(t.id==='query'){
  if(modal.open&&!profiles.split()){parts.choices(t.value);return}
  q=t.value;limit=32;shuffled=null
  if(page==='index')showTerms();else results()
 }
 if(t.id==='neg'){filters.Exclude=t.value;results()}
})
document.addEventListener('change',ev=>{
 const t=ev.target
 if(t.dataset.filter){
  filters[t.dataset.filter]=t.value;limit=32;draw()
  $$(`[data-filter="${t.dataset.filter}"]`).find(x=>x.getClientRects().length)?.focus({preventScroll:true})
 }
 if(t.id==='hold')journey(trail.steps[0],t.value)
 if(t.id==='illustrated'){illustrated=t.checked;research.sync();showTerms()}
 if(t.id==='refGroup'){refGroup=t.value;limit=32;showTerms()}
 if(t.id==='scenario'){S.case=t.value;S.selected=0;persist();draw();if(S.case==='Your content'&&!S.custom.title)edit()}
 if(t.classList.contains('swap')){if(!S.compare.length)S.compare=['swiss-style','cabinet','map'];S.compare[S.compare.indexOf(t.dataset.old)]=t.value;persist();draw()}
})
document.addEventListener('submit',ev=>{
 if(ev.target.id!=='edit')return
 ev.preventDefault();S.custom=Object.fromEntries(new FormData(ev.target));S.selected=0;S.case='Your content';persist()
 hide()
 if($('#clues .clueMix'))return threeClues.updateProof()
 if(page==='lesson'&&$('#inkProject,#programProject,#cabinetProject'))return lessons.redraw()
 if(!['compare','mixer','recipe'].includes(page))go('mixer');else draw()
})
document.addEventListener('keydown',ev=>{
 if(ev.key==='ArrowDown'&&!ev.isComposing&&!ev.ctrlKey&&!ev.altKey&&!ev.shiftKey&&!ev.metaKey&&ev.target.matches('#content #query,#libSearch')){
  ev.preventDefault();firstResult();return
 }
 if(ev.target.matches('input,select,textarea,[contenteditable]'))return
 if(ev.ctrlKey||ev.metaKey){if(ev.key.toLowerCase()==='z'&&page==='mixer'&&!modal.open){ev.preventDefault();if(ev.shiftKey)actions.redo();else actions.undo()}return}
 if(ev.key==='?'&&!modal.open)actions.keys()
 if(!modal.open&&!ev.altKey&&!ev.isComposing&&ev.key.toLowerCase()==='t'){ev.preventDefault();go('tools');$('#toolSearch').focus();return}
 if(ev.key==='/'&&(!modal.open||profiles.split())){ev.preventDefault();if(page==='tools'){$('#toolSearch').focus();return}if(page==='atlas'){$('#atlasFind').focus();return}if(page==='library'){library.focusSearch();return}if(!$('#query'))go('explore');$('#query').focus()}
 if(modal.open&&modal.classList.contains('partWindow')){
  if(ev.key==='ArrowLeft')$('[data-act=prevPart]',modal)?.click()
  if(ev.key==='ArrowRight')$('[data-act=nextPart]',modal)?.click()
 }
 if(modal.open&&current&&(!profiles.split()||modal.contains(ev.target))){
  if(ev.key==='ArrowLeft')step(-1)
  if(ev.key==='ArrowRight')step(1)
  if(ev.key.toLowerCase()==='s')actions.save(current)
 }
 if(navigateRecord(ev))return
 if(ev.target.matches('.entry')&&['ArrowDown','ArrowUp'].includes(ev.key)){
  ev.preventDefault()
  const rows=$$('.entry',ev.target.closest('.rows'))
  rows[(rows.indexOf(ev.target)+(ev.key==='ArrowUp'?-1:1)+rows.length)%rows.length].click()
 }
})
urlChange()
// Return from Interfaces without storing search text or changing shared URLs.
document.addEventListener('click', event => {
 const link=event.target.closest('a')
 if(!link||event.defaultPrevented||event.button||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return
 if(link.matches('.toInterfaces')){
  const facets=Object.fromEntries(Object.entries(filters).filter(([key,val])=>
   Object.hasOwn(filterItems,key)&&filterItems[key].some(([value])=>value===val)))
  history.replaceState({...history.state,interfacesReturn:{facets,section}},'')
 }else if(history.state?.interfacesReturn){
  const {interfacesReturn,...rest}=history.state
  history.replaceState(rest,'')
 }
})
window.addEventListener('pageshow',event=>{
 const stored=history.state?.interfacesReturn
 if(!stored)return
 if(!event.persisted&&performance.getEntriesByType('navigation')[0]?.type!=='back_forward'){
  const {interfacesReturn,...rest}=history.state
  history.replaceState(rest,'')
  return
 }
 if(page==='explore'&&!event.persisted){
  filters=stored.facets
  section=stored.section
  draw()
 }
 $('.toInterfaces')?.focus({preventScroll:true})
})
