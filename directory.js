/* Three independent entry points, one filter model. Only catalog identifiers and
   filter values enter links. Project notes and images stay in the browser. */
const library=(()=>{
 const view=document.documentElement.dataset.library,wall=view==='wall',book=view==='catalog'
 const pages={directory:'Style directory',wall:'Moodboard',catalog:'Style catalog'}
 const titles={directory:'Directory',wall:'Moodboard',catalog:'Catalog'}
 const eraOrder=['Ancient','Historic','Medieval','Early modern','1800s','1900s','1910s','1920s','1930s','1940s','1950s','1960s','1970s','1980s','1990s','2000s','2010s','2020s','Contemporary','Speculative']
 const sourceNames={guides:'Styles',works:'Museum works',all:'All images'}
 const groups={alpha:'A–Z',era:'Era',family:'Family'}
 const shades={Red:'#dc3a32',Orange:'#f58235',Yellow:'#efc953',Green:'#4d9a63',Teal:'#1baca4',Blue:'#356bc9',Purple:'#8350ba',Pink:'#ef7ca8',Brown:'#845036',Black:'#1a1b1d',Gray:'#9b9c9e',White:'#faf9f3'}
 const bullets={Discipline:'Discipline · pilot',Features:'Guide features',Medium:'Best for',Hue:'Color',Mood:'Mood',Density:'Density',Family:'Family',Era:'Era',Material:'Material',Type:'Typography',Composition:'Composition',Source:'Source',Light:'Brightness',Contrast:'Contrast',Detail:'Detail',Kind:'Object type',Region:'Place or culture',When:'Object date',Process:'Technique'}
 const universal=['Discipline','Hue','Light','Contrast','Detail','Source']
 const guideFacets=['Medium','Discipline','Hue','Mood','Density','Era','Family','Features','Type','Material','Composition','Light','Contrast','Detail','Source']
 const workFacets=['Hue','Kind','Region','When','Process','Light','Contrast','Detail']
 const methods=['woodblock','woodcut','etching','engraving','lithograph','ink','watercolor','gold','albumen','silk','cotton','velvet','linen','porcelain','enamel','silver','bronze','lacquer','embroidery','glaze']
 const palettes=new Map()
 // Use an explicit display century for browsing when the museum's numeric
 // endpoint falls outside it. Leave all other dates and ranges untouched.
 const browseYear=w=>{
  if(!/^(?:1[5-9]|20)00s$/.test(w.date))return w.year
  const start=Number(w.date.slice(0,-1))
  return w.year>=start&&w.year<start+100?w.year:start
 }
 const timeOf=w=>{
  const y=browseYear(w)
  return y<0?'Before 1 CE':y<1000?'1–999':y<1500?'1000–1499':Math.floor(y/100)*100+'s'
 }
 const measurements=new Map(),bank=new Map(),all=[...guides,...works]
 for(const g of all){
  const map=searchFields(g)
  if(g.image){
   Object.assign(map,{Kind:[g.family],Region:[g.place.split(/[,·(]/)[0].trim()||'Unspecified'],When:[timeOf(g)],Process:methods.filter(m=>g.technique.toLowerCase().includes(m)).map(cap)})
  }
  measurements.set(g,map)
  bank.set(g,fmt([g.name,...Object.values(map).flat(),g.image?workText(g):vocab[g.key],g.look||''].join(' ')))
  palettes.set(g,inks(g).map(colorSpace))
 }
 const choices={}
 for(const k of Object.keys(bullets)){
  choices[k]=uniq(all.flatMap(g=>measurements.get(g)[k]||[])).sort((a,b)=>a.localeCompare(b))
 }
 choices.Hue=Object.keys(shades)
 choices.Era.sort((a,b)=>eraOrder.indexOf(a)-eraOrder.indexOf(b))
 choices.Medium=Object.values(mediumNames)
 choices.Density=['Airy','Balanced','Dense']
 choices.When.sort((a,b)=>['Before 1 CE','1–999','1000–1499','1500s','1600s','1700s','1800s','1900s','2000s'].indexOf(a)-['Before 1 CE','1–999','1000–1499','1500s','1600s','1700s','1800s','1900s','2000s'].indexOf(b))
 const facets=()=>state.source==='guides'?guideFacets:state.source==='works'?workFacets:universal
 const launches=[
  ['Quiet & spacious',{Mood:['Quiet'],Density:['Airy']}],
  ['Ink on paper',{Material:['Paper'],Medium:['PDF']}],
  ['Dense interfaces',{Medium:['Desktop app'],Density:['Dense']}],
  ['Retro tech',{Mood:['Retro','Technical'],Medium:['Mobile app','Desktop app']}],
  ['Ornament',{Mood:['Ornate','Precious']}],
  ['Vessel forms',{Features:['Vessel studio']}],
  ['3D examples',{Features:['3D examples']}],
  ['From the museum',{Source:['Object study']}],
  ['Open layers',{Features:['Open layers']}],
  ['Print Room',{Features:['Print Room']}],
  ['Poster Bench',{Features:['Poster Bench']}],
  ['Editable SVGs',{Features:['Editable SVG']}],
  ['Five examples',{Features:['Five examples']}]
 ]
 const originals=()=>({source:wall?'all':'guides',group:'alpha',sort:'featured',text:'',omit:'',facets:{},focus:'',near:'',saved:false,unseen:false,allMoods:false,seed:0})
 let state=originals(),limit=36,matches=[],selected='',size=1,labels=false
 let clueRequest=null,clueLead=null,resumeClues=null
 let five=false,picks=[],held=[],undoRelax=null
 let previewMode=false,previewData,previewPending=false
 const openGroups=new Set(['Medium','Mood','Hue','Kind'])
 const expandedValues=new Set()
 const checked=(k,value)=>state.facets[k]?.includes(value)
 const label=g=>g.image?g.date:g.era
 const dimensions=()=>Object.keys(state.facets).reduce((sum,k)=>sum+state.facets[k].length,0)+(state.saved?1:0)+(state.unseen?1:0)+(state.omit?1:0)+(state.allMoods?1:0)
 const sorts={featured:'Featured',name:'Name A–Z',early:'Oldest first',late:'Newest first',light:'Lightest first',dark:'Darkest first',texture:'Most detailed',random:'Shuffled'}
 // The Saved page can read the same filter vocabulary without running this view.
 const searchOptions={sourceNames,groups,sorts,choices,guideFacets,workFacets,universal}
 if(!view)return {searchOptions}
 const pick=(list,k,fallback)=>Object.hasOwn(list,k)?k:fallback
 function toolLinks(){
  if(!active())return null
  // Carry only the same filters and public keys as the library view links.
  const path=key=>{
   const params=new URLSearchParams(encode())
   params.set(key,'1')
   return 'directory.html#view?'+params
  }
  return {five:path('five'),clues:path('clues')}
 }
 function position(){
  return {resumeClues:$('#clues')?threeClues.bookmark():null,limit,selected,picks:picks.slice(),held:held.slice(),sidebar:$('#libFacets')?.scrollTop||0}
 }
 function read(input=location.hash.slice(6),prior){
  if(trial&&input!==encode())trial=null
  const v=new URLSearchParams(input)
  state=originals()
  clueRequest=view==='directory'?v.get('clues'):null
  clueLead=v.get('lead')
  resumeClues=prior?.resumeClues
  five=view==='directory'&&v.get('five')==='1'
  const requested=k=>uniq((v.get(k)||'').split(',').filter(id=>measurements.has(item(id)))).slice(0,5)
  picks=five?requested('picks'):[]
  held=five?requested('held').filter(id=>picks.includes(id)):[]
  undoRelax=null
  state.source=pick(sourceNames,v.get('set'),state.source)
  if(state.source==='all'&&v.getAll('Discipline').some(s=>choices.Discipline.includes(s)))state.source='guides'
  state.group=pick(groups,v.get('group'),'alpha')
  state.sort=pick(sorts,v.get('sort'),'featured')
  state.text=(v.get('q')||'').slice(0,160)
  state.omit=(v.get('omit')||'').slice(0,120)
  if(/^#[a-f0-9]{6}$/i.test(v.get('near')))state.near=v.get('near')
  if(measurements.has(item(v.get('focus'))))state.focus=v.get('focus')
  for(const flag of ['saved','unseen','allMoods'])state[flag]=v.get(flag)==='1'
  state.seed=Math.abs(Number.parseInt(v.get('seed'))||0)%100000
  for(const k of facets()){
   const values=choices[k].filter(s=>v.getAll(k).includes(s))
   if(values.length){state.facets[k]=values;openGroups.add(k)}
  }
  limit=prior?.limit||36;selected=prior?.selected||''
  if(five&&prior){picks=prior.picks.slice();held=prior.held.slice()}
 }
 function encode(){
  const v=new URLSearchParams()
  v.set('set',state.source)
  if(five){
   v.set('five','1')
   // Never disclose IDs inferred from a reader's saved or recent items.
   if(!state.saved&&!state.unseen){
    if(picks.length)v.set('picks',picks.join(','))
    if(held.length)v.set('held',held.join(','))
   }
  }
  for(const [k,list] of Object.entries(state.facets))for(const value of list)v.append(k,value)
  for(const [k,val] of Object.entries({q:state.text,omit:state.omit,group:state.group==='alpha'?'':state.group,sort:state.sort==='featured'?'':state.sort,near:state.near,focus:state.focus,seed:state.seed,saved:+state.saved,unseen:+state.unseen,allMoods:+state.allMoods}))if(val)v.set(k,val)
  return v.toString()
 }
 const active=()=>five||dimensions()||state.text||state.near||state.focus||state.sort!=='featured'||state.source!==originals().source||state.group!=='alpha'
 const fragment=()=>'#view?'+encode()
 function toGrid(){
  const mapped={},lost=[]
  let next=state.source==='works'?'works':'guides'
  for(const [field,values] of Object.entries(state.facets)){
   if(field==='Source'&&values.length===1&&values[0]==='Object study'){next='studies';continue}
   const pair=filterItems[field]?.find(([k,label])=>label===values[0])
   if(pair&&values.length===1&&next!=='works')mapped[field]=pair[0]
   else lost.push(field.toLowerCase())
  }
  if(state.source==='all')lost.push('combined images')
  if(state.saved||state.unseen)lost.push('personal filters')
  if(state.omit){
   if(next==='works')lost.push('exclusions')
   else mapped.Exclude=state.omit
  }
  if(five)lost.push('shortlist')
  if(state.sort!=='featured'||state.near||state.focus||state.group!=='alpha')lost.push('custom ordering')
  function open(){
   openGrid(state.text,mapped,next)
  }
  if(!lost.length)return open()
  show('Switch to Grid','<div class="reading"><p>Grid leaves out '+e(lost.join(', '))+'. Back returns to this view.</p><div class="line">'+
   '<button class="black" id="gridContinue">Continue to Grid</button>'+btn('close','Cancel','outline')+'</div></div>')
  $('#gridContinue').onclick=open
 }
 function sync(){
  const suffix=active()?fragment():''
  if(location.hash!==suffix)history.replaceState({},'',location.pathname.split('/').at(-1)+location.search+suffix)
  for(const a of $$('[data-view-link]'))a.setAttribute('href',a.dataset.viewLink+'.html'+suffix)
 }
 const landing=['art-deco','wood','concrete','riso','googie','y2k','rinpa','natural','swiss-style','art-nouveau','metabolism','tape','psychedelic-posters','ma','cyano','filete','seed-packet','synth','tile','op-art','liminal','map','pixel-art','motion-study','geological-section','press','crow','bookplate','glass','vaporwave','zine','chicha','memphis','craft','bauhaus','new-wave-typo']
 const guideOrder=uniq([...landing.map(item).filter(Boolean),...guides])
 const wallStart=['swiss-style','cma-680376','y2k','concrete','wood','riso','cma-164667','art-nouveau','cma-668290','natural','tape','night-rain','cma-715339','op-art','psychedelic-posters','swan','katagami','cma-155094','art-deco','cyano','cma-143244','liminal','zine','cma-108099','glass','memphis','cma-156505','synth','cma-314125','cma-109192','cma-154655','cabinet','tile','stipple','pixel-art','cma-124166']
 function stream(){
  if(state.source==='guides')return guideOrder
  if(state.source==='works')return orderedWorks
  const interleaved=guides.flatMap((g,i)=>[g,...orderedWorks.slice(i*5,i*5+5)])
  return uniq([...wallStart.map(item).filter(Boolean),...interleaved,...all])
 }
 const pictureKey=g=>g.art?.work||g.key
 // A study and its museum source can match different titles, makers and filters.
 // Choose between eligible records only. A tie keeps the original browsing order.
 function distinctPictures(records,query){
  const rank=g=>{
   if(g.key===state.focus)return 3
   if(!query)return 0
   const name=fmt(g.name)
   return name===query?2:Number(name.includes(query))
  }
  const pictures=new Map()
  for(const g of records){
   const key=pictureKey(g),prior=pictures.get(key)
   if(!prior||rank(g)>rank(prior))pictures.set(key,g)
  }
  return [...pictures.values()]
 }
 function satisfies(g,k){
  const values=measurements.get(g)[k]||[]
  const selected=state.facets[k]
  if(!selected?.length)return true
  return selected[k==='Mood'&&state.allMoods?'every':'some'](value=>values.includes(value))
 }
 const stamp=g=>g.image?browseYear(g):g.art.work?browseYear(item(g.art.work)):({Medieval:1200,Historic:1400,'Early modern':1600,Contemporary:2025,Speculative:3000})[g.era]||parseInt(g.era)||0
 function filtered(){
  const excluded=words(state.omit).concat(parse(state.text).neg)
  const query=parse(state.text).q, keys=words(query).filter(w=>!['and','or','the','a','of','with','for'].includes(w))
  const source=state.source==='guides'
  const byNumber=!source&&accessionMatch(state.text)
  const search=source&&guideSearch(state.text,{Exclude:state.omit})
  const orderByGuide=source&&new Map(search.matches.map(({g},i)=>[g,i]))
  const permitted=g=>(!state.saved||saved(g.key))&&(!state.unseen||!S.history.includes(g.key))
  const neutral=stream().filter(g=>{
   if(!permitted(g))return false
   if(source)return orderByGuide.has(g)
   const txt=bank.get(g)
   if(excluded.some(w=>txt.split(' ').includes(w)))return false
   if(byNumber)return byNumber(g)
   return keys.every(w=>txt.includes(w)||(aliases[w]&&txt.includes(aliases[w])))
  })
  const fields=Object.keys(state.facets)
  const fits=g=>permitted(g)&&fields.every(k=>satisfies(g,k))
  const eligible=neutral.filter(fits)
  const found=state.source==='all'?distinctPictures(eligible,query):eligible
  const counts={},alternatives={}
  for(const k of facets()){
   let available=state.facets[k]?neutral.filter(g=>fields.every(d=>d===k||satisfies(g,d))):eligible
   // All images deduplicates guides against works. Count the same guide pool
   // the visitor will enter when choosing a discipline, even on Moodboard.
   if(k==='Discipline'&&state.source==='all'){
    available=guideSearch(state.text,{Exclude:state.omit}).matches.map(r=>r.g).filter(fits)
   }
   if(five&&found.length<5&&state.facets[k])alternatives[k]=available.filter(g=>!satisfies(g,k))
   counts[k]=new Map()
   // A picture can be eligible under two sources but counts once per value.
   const seen=state.source==='all'?new Set():null
   for(const g of available)for(const val of (measurements.get(g)[k]||[])){
    if(k==='Mood'&&state.allMoods&&!checked(k,val)&&!satisfies(g,k))continue
    if(seen){
     const id=pictureKey(g)+'|'+val
     if(seen.has(id))continue
     seen.add(id)
    }
    counts[k].set(val,1+(counts[k].get(val)||0))
   }
  }
  const light=g=>measured(g)?.texture[0]||0
  const detail=g=>measured(g)?.texture[3]||0
  const random=g=>Math.sin((all.indexOf(g)+1)*(state.seed+1)*118.73)
  const order={name:(a,b)=>a.name.localeCompare(b.name),early:(a,b)=>stamp(a)-stamp(b),late:(a,b)=>stamp(b)-stamp(a),light:(a,b)=>light(b)-light(a),dark:(a,b)=>light(a)-light(b),texture:(a,b)=>detail(b)-detail(a),random:(a,b)=>random(a)-random(b)}
  let list=found
  if(state.near){
   const rgb=colorSpace(state.near)
   const distance=new Map(found.map(g=>[g,Math.min(...palettes.get(g).map(p=>rms(p,rgb)))]))
   list.sort((a,b)=>distance.get(a)-distance.get(b))
  }else if(state.focus){
   list=scoreImages(item(state.focus),found,'balance').map(v=>v.g)
  }else if(order[state.sort])list.sort(order[state.sort])
  else if(query&&source)list.sort((a,b)=>orderByGuide.get(a)-orderByGuide.get(b))
  else if(query)list.sort((a,b)=>Number(fmt(b.name).includes(query))-Number(fmt(a.name).includes(query)))
  const hints=source&&query&&view==='directory'&&(!five||!list.length)?guideHints(state.text,search,fits):''
  return {counts,list,alternatives,hints}
 }
 const sub=g=>applicationFor(g)?.title||(g.image?[g.family,g.date]:[g.family,g.era]).join(' · ')
 const example=g=>checked('Features','3D examples')&&profiles.example(g)
 const worked=g=>g&&checked('Features','Five examples')&&LIBRARY.examples?.[g.key]&&!example(g)
 // Previews are a local display choice. The filters, ordering and guide palettes stay intact.
 const previewScope=()=>view==='directory'&&!five&&checked('Features','Five examples')&&!state.facets.Discipline
 function previewOption(){
  if(!previewScope()||!matches.some(worked))return ''
  return '<label class="flowToggle lPreviews" title="Show the first example. Swatches and filters use guide colors.">'+
   '<input id="lPreviews" type="checkbox" role="switch" aria-label="Preview examples" aria-controls="libList"'+
   (previewMode?' checked':'')+'><i aria-hidden="true"></i><span>Preview<span class="lPreviewWide"> examples</span></span></label>'
 }
 function previewCard(g){
  if(!previewMode||!previewData||!previewScope()||!worked(g)||applicationFor(g))return
  const card=previewData[g.key]
  if(!card)return
  const warning=descriptionFirst.has(g.key)?'High contrast. Read the description before showing the pattern. ':''
  const description=e(warning+card.title+'. '+card.alt+' '+card.credit+' · '+card.rights)
  const body=warning?'<span class="lReadFirst">Pattern hidden<strong>Read first</strong></span>':
   '<img loading="lazy" decoding="async" width="360" height="240" alt="'+e(card.alt)+'" src="assets/covers/examples/'+g.key+'.webp?v='+card.image+'">'
  return {title:card.title,html:'<button class="lOpen lPreview" data-act="detail" data-id="'+g.key+'" aria-label="'+openLabel(g)+
   '" aria-description="'+description+'" title="'+description+'">'+body+'</button>'}
 }
 function paintPreviews(){
  const input=$('#lPreviews')
  if(!input||page!=='library')return
  input.removeAttribute('aria-busy')
  input.checked=previewMode
  // A slow file can arrive after a visitor entered a result.
  if(modal.open){modal.addEventListener('close',paintPreviews,{once:true});return}
  const controls=()=>$$('#libList :is(button,a,input)')
  const focus=controls().indexOf(document.activeElement)
  showList([],filtered().hints)
  if(focus>=0)controls()[focus]?.focus({preventScroll:true})
 }
 function changePreviews(input){
  previewMode=input.checked
  if(previewData)return paintPreviews()
  if(!previewMode){input.removeAttribute('aria-busy');return}
  input.setAttribute('aria-busy','true')
  if(previewPending)return
  previewPending=true
  const script=document.createElement('script')
  script.src='assets/covers/examples/cards.js?v='+LIBRARY.previewVersion
  script.onload=script.onerror=()=>{
   script.remove()
   previewPending=false
   const payload=script.formaPreviews
   const cards=payload?.records
   if(cards&&payload.version===LIBRARY.previewVersion&&Object.keys(LIBRARY.examples).every(k=>{
    const card=cards[k]
    return card&&[card.title,card.alt,card.credit,card.rights].every(v=>typeof v==='string'&&v)&&
     (descriptionFirst.has(k)||/^[0-9a-f]{16}$/.test(card.image))
   }))previewData=cards
   if(!previewMode)return
   if(!previewData){
    previewMode=false
    if($('#lPreviews'))toast('Previews unavailable. Open a style to see its examples.')
   }
   paintPreviews()
  }
  document.head.append(script)
 }
 document.addEventListener('error',event=>{
  const picture=event.target
  if(picture.matches?.('.lPreview img')){
   const message=document.createElement('span')
   message.className='lReadFirst'
   message.textContent='Preview unavailable'
   picture.replaceWith(message)
  }
 },true)
 const openLabel=g=>e((worked(g)?'See five examples of ':'Open ')+g.name)
 const cover=(g,alt='')=>{
  const study=example(g)
  const application=applicationFor(g)
  if(hiddenApplication(g,application))return '<span class="rowReadFirst">Pattern hidden</span>'
  const src=application?.path||study?.path||g.image||'assets/covers/'+g.key+'.webp'
  return '<img loading="lazy" decoding="async" alt="'+e(study?.name||alt)+'" src="'+src+'">'
 }
 const command=(action,text,cls='',arg='',label='',attrs='')=>'<button class="'+cls+'" data-lib="'+action+'" data-value="'+e(arg)+'" '+(label?'aria-label="'+e(label)+'" title="'+e(label)+'"':'')+' '+attrs+'>'+text+'</button>'
 const mini=(act,ico,title,key='',cls='')=>command(act,icon(ico),'ib '+cls,key,title)
 const presetId=()=>launches.findIndex(([,x])=>JSON.stringify(x)===JSON.stringify(state.facets))
 const strip=()=>'<div class="libLaunch">'+html(launches,([name],i)=>command('start',e(name),presetId()===i?'hotPick':'',i))+'</div>'
 const sources=()=>'<div class="libSources">'+html(Object.entries(sourceNames),([key,label])=>command('source',label,state.source===key?'chosenSource':'',key,'','aria-pressed="'+(state.source===key)+'"'))+'</div>'
 const searchBar=()=>`<div class="search lSearch">${icon('search')}<input type="search" id="libSearch" aria-keyshortcuts="ArrowDown" autocomplete="off" maxlength="160" spellcheck="false" aria-label="Search the collection" placeholder="Search styles, moods, materials…" value="${e(state.text)}"><kbd>/</kbd>${jumpResults}${ib('picture','picture','Find by image')}</div>`
 const anyFilter=()=>dimensions()||state.text||state.near||state.focus
 let viewOptions=false
 const linkScope=()=>state.text||state.omit?'<span id="viewScope">The address and copied links include search words and exclusions.</span>':''
 const toolRow=()=>command('copy',icon('copy'),'ib','','Copy link to this view',linkScope()?'aria-describedby="viewScope"':'')+mini('savedViews','book','Save or open a search')+mini('random','dice','Open a random result')
 const colorRow=()=>'<div class="lColors">'+html(Object.entries(shades),([shade,hex])=>command('switch','<i style="background:'+hex+'"></i>',checked('Hue',shade)?'marked':'','Hue|'+shade,shade,'aria-pressed="'+!!checked('Hue',shade)+'"'))+'<label title="Sort by a custom color" class="rainbow"><input aria-label="Sort by closest color" type="color" value="'+(state.near||'#fd542e')+'" data-near></label></div>'
 const facetsButton=()=>command('open',icon('filters')+' Filters'+(dimensions()?' ('+dimensions()+')':''),'outline showFacets')
 const sortBox=()=>'<select id="libSort" aria-label="Sort results">'+options([...((state.near||state.focus)?[['match','Closest first']]:[]),...Object.entries(sorts)],state.near||state.focus?'match':state.sort)+'</select>'
 const sizeBox=()=>'<div class="lSizes">'+[["grid","Larger pictures"],["compact","Smaller pictures"]].map(([ico,title],i)=>mini('size',ico,title,i,i===size?'chosenSize':'')).join('')+'</div>'
 function drawer(counts){
  return `<div class="lFacetHead between"><h2>Filters</h2>${command('reset','Reset all','text')}</div>
   <div class="lFlags">${flag('saved','Saved only')}${flag('unseen','Hide recently viewed')}</div>
   ${html(facets(),k=>`<details class="lGroup" data-group="${k}" ${openGroups.has(k)?'open':''}><summary>${bullets[k]}${state.facets[k]?'<b>'+state.facets[k].length+'</b>':''}${icon('down')}</summary>
    ${k==='Discipline'?'<small>'+e(disciplineScope)+(state.source==='all'?' Selecting one switches to Styles.':'')+'</small>':''}
    ${k==='Source'&&state.source==='all'?'<small>A study and its museum source share one picture in All images.</small>':''}
    ${k==='Hue'?colorRow()+'<small>Includes any palette swatch</small>':facetItems(k,counts[k])}
    </details>`)}
   <div class="lWithout"><label for="lOmit">Exclude words</label><input id="lOmit" maxlength="120" value="${e(state.omit)}" placeholder="Neon, metal, …"></div>
   ${command('savedViews',icon('book')+' Saved searches','outline lSaveFilter')}`
 }
 function flag(k,name){
  return '<label class="lCheck"><input type="checkbox" data-flag="'+k+'" '+(state[k]?'checked':'')+'>'+e(name)+'</label>'
 }
 function facetItems(k,counts){
  const limit=k==='Mood'?8:6
  const values=choices[k].slice()
  if(!['Era','Medium','Density','When','Discipline'].includes(k))values.sort((a,b)=>(counts.get(b)||0)-(counts.get(a)||0))
  const slice=expandedValues.has(k)?values:values.filter((v,i)=>i<limit||checked(k,v))
  if(expandedValues.has(k)&&values.length>10)values.sort((a,b)=>a.localeCompare(b))
  return (k==='Mood'?flag('allMoods','Require every mood'):'')+
   html(slice,v=>'<label class="lCheck"><input type="checkbox" data-check="'+e(k+'|'+v)+'" '+(checked(k,v)?'checked':!counts.get(v)?'disabled':'')+'><span>'+e(v)+'</span><small>'+(counts.get(v)||0)+'</small></label>')+
   (values.length>limit?command('expandGroup',expandedValues.has(k)?'Show less':'All '+values.length+' '+bullets[k].toLowerCase()+' options','lMore',k):'')
 }
 function chipsHTML(){
  const chip=(key,label)=>command('remove',e(label)+icon('close'),'lChip',key,'Remove '+label)
  const pilot=state.facets.Discipline?.length===1?' · pilot ('+number(matches.length)+')':' · pilot'
  return '<div class="lChips">'+linkScope()+html(Object.entries(state.facets),([k,list])=>html(list,v=>chip(k+'|'+v,v+(k==='Discipline'?pilot:''))))+
   (state.omit?chip('omit','Without '+state.omit):'')+(state.near?chip('near','Closest to '+state.near):'')+
   (state.focus?chip('focus','Like '+item(state.focus).name):'')+(state.saved?chip('saved','Saved'):'')+(state.unseen?chip('unseen','Unseen'):'')+
   (state.allMoods?chip('allMoods','All moods'):'')+(anyFilter()?command('reset','Clear all','lClear'):'')+previewOption()+'</div>'
 }
 function swatches(g){
  return '<div class="lDots">'+html(inks(g),c=>command('near','<i style="background:'+c+'"></i>','',c,'Sort by '+c))+'</div>'
 }
 function tile(g,i){
  const title=e(g.name),preview=previewCard(g)
  return `<article class="listing">
    <div class="lPicture">${applicationLink(g,'lOpen')||preview?.html||`<button class="lOpen" data-act="detail" data-id="${g.key}" aria-label="${openLabel(g)}">${cover(g)}</button>`}
     <div class="lOverlay">${mini('like','drift',preview?'Find similar guide covers':'Find similar images',g.key)}${g.image?'':cmpButton(g.key)}</div>
    </div>
    <div class="lByline">${btn('detail',title,'lItemTitle',g.key)}${saveButton(g.key)}</div>
    <div class="lSub"><span>${e(preview?.title||sub(g))}</span>${swatches(g)}</div>
    ${five?decision(g,i):''}
   </article>`
 }
 function pin(g,i){
  const ratios=[.84,1.22,1.08,.74,1.38,.96,1.36,.88,1.12,.79]
  const ratio=g.key==='swiss-style'?1.5:ratios[(i*3+Math.floor(i/6))%ratios.length]
  return `<article class="pin" style="--ratio:${ratio}">
   ${applicationLink(g,'lOpen')||`<button class="lOpen" data-act="detail" data-id="${g.key}" aria-label="${openLabel(g)}">${cover(g)}</button>`}
   <div class="pinActions">${mini('like','drift','Find similar images',g.key)}${saveButton(g.key)}</div>
   <div class="pinTitle">${btn('detail',e(g.name),'lItemTitle',g.key)}${swatches(g)}</div></article>`
 }
 function wallHTML(list){
  const w=content.clientWidth
  const n=w<540?2:w<840?3:w<1130?4:5
  const columns=Array.from({length:n+size-(n===2?size:0)},()=>[])
  list.forEach((g,i)=>columns[i%columns.length].push(pin(g,i)))
  return '<div class="pinGrid '+(labels?'titled':'')+'" style="--cols:'+columns.length+'">'+html(columns,col=>'<div>'+col.join('')+'</div>')+'</div>'
 }
 const alpha=g=>fmt(g.name).charAt(0).toUpperCase()||'#'
 const groupKey=g=>state.near||state.focus?'Closest first':state.group==='era'?(g.image?timeOf(g):g.era):state.group==='family'?g.family:alpha(g)
 const preview=g=>{
  const info=g.image?[g.artist||g.place,g.technique].join(' · '):applicationFor(g)?.note||g.rule
  return `<aside class="lSpecimen" aria-label="Selected entry">
   ${applicationLink(g,'lOpen')||`<button class="lOpen" data-act="detail" data-id="${g.key}" aria-label="${openLabel(g)}">${cover(g)}</button>`}
   <div class="specText"><div class="between"><small>${e(sub(g))}</small>${saveButton(g.key)}</div>
   <h2>${e(g.name)}</h2><p>${e(info)}</p>${swatches(g)}
   <div class="line">${btn('detail',g.image?'View work':'Read guide','black',g.key)}
    ${g.image?btn('borrow','Use palette','outline',g.key):btn('remix','Use style','outline',g.key)}${mini('like','drift','Find similar images',g.key)}</div></div></aside>`
 }
 function bookHTML(list){
  const map=new Map()
  for(const g of list){
   const k=groupKey(g)
   if(!map.has(k))map.set(k,[])
   map.get(k).push(g)
  }
  const keys=[...map.keys()].sort((a,b)=>state.group==='era'?stamp(map.get(a)[0])-stamp(map.get(b)[0]):a.localeCompare(b))
  if(!state.near&&!state.focus&&state.sort==='featured')for(const entries of map.values())entries.sort((a,b)=>a.name.localeCompare(b.name))
  queue=keys.flatMap(k=>map.get(k))
  if(!queue.includes(item(selected)))selected=queue[0].key
  const jumps=state.group==='alpha'&&!state.near&&!state.focus?uniq([...'ABCDEFGHIJKLMNOPQRSTUVWXYZ',...keys]):keys
  const renderRow=g=>`<div class="lRow${g.key===selected?' currentRow':''}">
    ${command('select',cover(g)+'<span>'+e(g.name)+'</span><small>'+e(g.family)+'</small><small>'+e(label(g))+'</small>','rowName',g.key,'Preview '+g.name+(hiddenApplication(g)?' · Pattern hidden':''),'aria-pressed="'+(g.key===selected)+'"')}
    ${saveButton(g.key)}${applicationLink(g,'ib',icon('out'))||ib('detail','out','Open '+g.name,g.key)}</div>`
  return `<div class="jumpBar">${html(jumps,k=>command('jump',e(k),'',k,'Go to '+k,map.has(k)?'':'disabled'))}</div>
  <div class="lShelf"><div class="lRows">${html(keys,k=>'<section data-shelf="'+e(k)+'"><h2>'+e(k)+'<small>'+map.get(k).length+'</small></h2>'+html(map.get(k),renderRow)+'</section>')}</div>${preview(item(selected))}</div>`
 }
 // Build a small, replayable set from the actual filtered records. Keep the
 // caller's ordering for ties so a chosen color or similarity still matters.
 function chooseFive({replace='',again=false}={}){
  const allowed=new Set(matches.map(g=>g.key))
  const available=picks.filter(key=>allowed.has(key))
  held=held.filter(key=>available.includes(key))
  const slots=Array.from({length:Math.min(5,matches.length)},(_,i)=>{
   const key=available[i]
   return (again&&!held.includes(key))||key===replace?null:item(key)
  })
  const used=new Set(slots.filter(Boolean))
  const pool=(again||replace?shuffle(matches):matches).filter(g=>g.key!==replace&&!used.has(g))
  const different=(g,field)=>![...used].some(other=>field(other)===field(g))
  function score(g){
   const fresh=again&&!available.includes(g.key)
   return (fresh?32:0)+(different(g,x=>x.family)?16:0)+
    (different(g,x=>x.layout||x.place)?4:0)+
    (different(g,x=>measurements.get(x).Hue[0])?2:0)+
    (different(g,x=>measurements.get(x).Light[0])?1:0)
  }
  for(let i=0;i<slots.length;i++){
   if(slots[i])continue
   let best=-1,index=0
   for(let j=0;j<pool.length;j++){
    const value=score(pool[j])
    if(value>best){best=value;index=j}
   }
   slots[i]=pool.splice(index,1)[0]
   used.add(slots[i])
  }
  picks=slots.map(g=>g.key)
  return slots
 }
 // Keep these two choices in memory, out of links, saved searches and history.
 let trial=null
 function briefChoices(){
  return uniq(['Field guide','Festival',S.case]).filter(k=>Object.hasOwn(cases,k)&&
   (k!=='Your content'||['title','subtitle','list'].every(f=>typeof S.custom?.[f]==='string'))).map(k=>[k,k==='Your content'?'My project · private':k+(k===S.case?' · current':'')])
 }
 function briefData(){
  if(!briefChoices().some(([k])=>k===trial.source))trial.source='Field guide'
  const p=cases[trial.source]||project()
  return {title:p.title,subtitle:p.subtitle,rows:p.records.slice(0,3).map(([name])=>name||'Untitled entry')}
 }
 const briefTokens=g=>tokens([...getMix(g.key),trial.palette])
 function briefStatus(){
  if(queue.length===1)return trial.palette?'Locked to '+item(trial.palette).name+'. Widen the list to compare layouts.':
   'One match in its own colors. Lock its palette before widening the list.'
  const variants=queue.map(g=>{
   const t=briefTokens(g)
   return [g.layout,t.display,t.reading,t.paper,t.ink,t.accent,t.secondary].join('|')
  })
  const status=trial.palette?'Locked to '+item(trial.palette).name+'. Same copy and colors. Compare type and layout.':
   'Same copy, each style’s own colors. Lock a palette to compare type and layout.'
  return status+(uniq(variants).length<queue.length?' Some sketches match. Open the guides to compare their materials.':'')
 }
 function briefText(p){
  return '<strong dir="auto">'+e(p.title)+'</strong> <span dir="auto">'+e(p.subtitle)+'</span>'+
   (p.rows.length?'<ol>'+html(p.rows,row=>'<li dir="auto">'+e(row)+'</li>')+'</ol>':'<p>No entries yet.</p>')
 }
 const finalists=()=>route('compare','Compare ('+S.compare.length+'/3) '+icon('arrow'),'text')
 function briefTools(list,p){
  const colors=[['','Own colors'],...uniq([...list.map(g=>g.key),trial.palette].filter(Boolean)).map(k=>[k,'Lock to '+item(k).name])]
  const projectName=S.case==='Your content'?'your private project':'your current project'
  return '<section id="fiveTrial" aria-label="Shared brief">'+
   '<div class="fiveInputs"><label>Brief<select id="fiveCopy">'+options(briefChoices(),trial.source)+'</select></label>'+
   '<label>Palette<select id="fivePalette" aria-describedby="fiveStatus">'+options(colors,trial.palette)+'</select></label>'+
   '<details><summary>Read excerpt</summary><div id="fiveText">'+briefText(p)+'</div></details></div>'+
   '<p role="status" id="fiveStatus">'+e(briefStatus())+'</p>'+
   '<div class="fiveHandoff">'+(S.compare.length?finalists():'Choose up to three finalists.')+
   ' <span>Compare opens '+projectName+' in each style’s own colors.</span></div></section>'
 }
 // Keep the picture and the excerpt constant. Only their placement, type
 // and (unless locked) palette change. Full words are available above.
 function briefSketch(g,p){
  const t=briefTokens(g)
  const vars='--fp:'+t.paper+';--fi:'+t.ink+';--fa:'+t.accent+';--fs:'+t.secondary+';--fd:'+t.display+';--fr:'+t.reading
  return '<span class="fiveSketch" aria-hidden="true" data-layout="'+g.layout+'" style="'+vars+'">'+
   '<span class="fiveWords"><strong dir="auto">'+e(p.title)+'</strong><span dir="auto">'+e(p.subtitle)+'</span></span>'+
   '<span class="fiveImage"><svg viewBox="0 0 200 106" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'+
   '<path fill="var(--fp)" d="M0 0h200v106H0z"/><circle fill="var(--fa)" cx="109" cy="47" r="39"/>'+
   '<path fill="var(--fs)" d="M0 47Q47 34 109 70Q157 33 200 30V106H0Z"/>'+
   '<path fill="var(--fi)" d="M0 26Q37 45 82 64T200 76V106H0Z"/>'+
   '<path fill="var(--fp)" d="M125 59Q184 65 109 81Q44 94 121 106H48Q12 94 98 79Q174 65 125 59Z"/>'+
   '<path fill="none" stroke="var(--fi)" stroke-width="2.2" d="M47 28q7 0 10 6q2-7 14-9M70 18q6 0 8 4q3-5 10-5"/></svg></span>'+
   '<span class="fiveRows">'+html(p.rows,(row,i)=>'<span><b>0'+(i+1)+'</b><span dir="auto">'+e(row)+'</span></span>')+'</span></span>'
 }
 const briefNotes={
  panorama:'The picture spans the page. The index runs along its bottom edge.',
  folio:'Numbers stay in the margin beside a title and picture.',
  strips:'Three frames break a single scene into a sequence.',
  seal:'A round picture balances a centered title.',
  drawer:'Each entry gets the same amount of space in its own tray.',
  poster:'The headline sets the scale. The index starts on the same edge.',
  route:'A line connects the numbers so the eye can follow the stops.',
  columns:'Rules divide the headline, picture and index.',
  frame:'The double border holds the title and entries together.',
  blocks:'A reversed title block anchors the smaller bands below.',
  plate:'The numbers sit beside the picture. The caption sits below.',
  gallery:'Space around the picture separates it from the index.',
  stage:'The picture fills the top. The title waits below it.',
  shell:'A repeated prompt marks the start of each line.',
  console:'The first key reverses color beside a separate display.'
 }
 function briefCard(g,i,p){
  const chosen=S.compare.includes(g.key)
  const mark=command('finalist',icon(chosen?'check':'plus')+(chosen?'Selected':'Compare'),'fivePick',g.key,
   (chosen?'Selected for Compare · ':'Compare ')+g.name,'aria-pressed="'+chosen+'"')
  const sketch=briefSketch(g,p)
  const label=(worked(g)?'See five examples of ':'Open ')+g.name+' · '+layoutNames[g.layout]
  return '<article class="listing"><div class="lPicture">'+
   (applicationLink(g,'lOpen',sketch)||btn('detail',sketch,'lOpen',g.key,label))+'</div>'+
   '<div class="lByline">'+btn('detail',e(g.name),'lItemTitle',g.key)+saveButton(g.key)+'</div>'+
   '<div class="lSub"><span>'+e(layoutNames[g.layout])+'</span>'+mark+'</div>'+decision(g,i,p)+'</article>'
 }
 function changeBrief(el){
  if(el.id==='fiveCopy')trial.source=el.value
  else trial.palette=el.value
  const p=briefData()
  // Preserve the native select and its keyboard position across each change.
  $('#fiveStatus').textContent=briefStatus()
  $('#fiveText').innerHTML=briefText(p)
  $('.fiveList').innerHTML=html(queue,(g,i)=>briefCard(g,i,p))
 }
 function decision(g,i,excerpt){
  const fixed=held.includes(g.key)
  const note=excerpt?(excerpt.rows.length?briefNotes[g.layout]:'This project has no entries yet.'):g.image?[g.place,g.technique].filter(Boolean).join(' · '):g.rule
  return '<p class="fiveNote">'+e(note)+'</p><div class="fiveControls">'+
   command('keep',icon(fixed?'lock':'unlock')+(fixed?'Kept':'Keep'),'fiveKeep',g.key,
    (fixed?'Release ':'Keep ')+g.name,'aria-pressed="'+fixed+'"')+
   (matches.length>5&&!fixed?command('swap',icon('shuffle')+'Swap','',i,'Replace '+g.name):'')+
   (g.image?'':command('like','Similar '+icon('arrow'),'',g.key,'Find similar to '+g.name))+'</div>'
 }
 function adjustment(alternatives){
  if(undoRelax)return '<div class="fiveOffer">Added '+e(undoRelax.value)+'. Other filters are unchanged. '+command('undoRelax','Undo','text')+'</div>'
  if(matches.length>=5)return ''
  // Only suggest adding one alternative. Never remove an exclusion or silently
  // weaken a requirement. Facet counts already honor every other group.
  for(const k of ['Density','Era','Material','Type','Family','Medium','Process','Kind','Region','When']){
   if(!alternatives[k]?.length)continue
   const candidates=choices[k].filter(v=>!checked(k,v))
   if(k==='Density'){
    const distance=v=>Math.min(...state.facets[k].map(s=>Math.abs(choices[k].indexOf(s)-choices[k].indexOf(v))))
    candidates.sort((a,b)=>distance(a)-distance(b))
   }
   for(const value of candidates){
    const extra=alternatives[k].filter(g=>measurements.get(g)[k].includes(value))
    if(!extra.length)continue
    const what=extra.length===1?e(extra[0].name):extra.length+' more options'
    return '<div class="fiveOffer">Broaden '+e(bullets[k].toLowerCase())+' to add '+what+'. '+
     command('relax','Include '+e(value),'text',k+'|'+value)+'</div>'
   }
  }
  return ''
 }
 function fiveIntro(list,alternatives){
  const n=list.length
  const families=new Set(list.map(g=>g.family)).size
  const title=n===5?'Five directions':n===1?'One match':n+' matches'
  const saveLabel=n===5&&list.every(g=>g.art)?'Save five styles':'Save '+n+(n===1?' item':' items')
  const line=n===5?families+' '+(families===1?'family':'families')+(matches.length>5?' · Keep a favorite and change the rest.':' · All matches shown.'):'All your filters are still in place.'
  return '<div class="fiveHead"><div role="status"><h2>'+title+'</h2><p>'+line+'</p></div><div class="fiveButtons">'+
   (n===5&&list.every(g=>!g.image)?route('atlas/color/'+list[0].key+'/'+list.map(g=>g.key).join(','),icon('trail')+'Map five','outline'):'')+
   (n&&list.some(g=>!saved(g.key))?command('saveFive',icon('book')+saveLabel,'outline'):n?'<small data-set-state tabindex="-1">'+(visitOnly?'Set added · This visit only':'Set saved')+'</small>'+
    route('saved',(list.some(g=>g.art)?'Choose up to three to compare':'Open Saved')+' '+icon('arrow'),'text'):'')+
   (matches.length>5&&held.length<5?command('again',icon('shuffle')+(held.length?'Replace rest':'Another five'),'black'):'')+
   (n&&state.source==='guides'?command('brief',icon(trial?'close':'grid')+(trial?'Reset preview':'Try one brief'),'fiveTry'):'')+
   '</div></div>'+adjustment(alternatives)
 }
 const resultCount=()=>number(matches.length)+' '+(matches.length===1?'result':'results')
 function showList(alternatives,hints=''){
  const list=five?chooseFive():book?matches:matches.slice(0,limit)
  queue=list
  if(!five||!list.length||state.source!=='guides')trial=null
  const excerpt=trial?briefData():null
  let body
  if(list.length===0)body=searchEmpty(command('reset','Reset filters','outline'),!!(dimensions()||state.omit),state.source==='guides',!!state.facets.Discipline)
  else if(book)body=bookHTML(list)
  else{
   if(trial)body=briefTools(list,excerpt)+'<div class="lGrid fiveList isBrief">'+html(list,(g,i)=>briefCard(g,i,excerpt))+'</div>'+
    '<div class="fiveReturn">'+command('toBrief','Back to brief','text')+(S.compare.length?finalists():'')+'</div>'
   else body=wall?wallHTML(list):'<div class="lGrid '+(five?'fiveList':size?'smallTiles':'')+'">'+html(list,tile)+'</div>'
  }
  const host=$('#libList')
  paging.paintGrid(host,(five?fiveIntro(list,alternatives):'')+hints+body)
  if(book||five)return
  const grid=$(wall?'.pinGrid':'.lGrid',host)
  paging.mount(host,grid,matches.length,list.length,36,command('more','Show more '+icon('plus'),'outline'),(from,to)=>{
   limit=to
   queue=matches.slice(0,to)
   const next=matches.slice(from,to)
   if(wall){
    const columns=Array.from(grid.children)
    next.forEach((g,i)=>columns[(from+i)%columns.length].insertAdjacentHTML('beforeend',pin(g,from+i)))
   }else grid.insertAdjacentHTML('beforeend',html(next,tile))
   return $('.lOpen[data-id="'+next[0].key+'"]',grid)
  })
 }
 const groupSwitch=()=>'<div class="lSources">'+html(Object.entries(groups),([key,name])=>command('group',name,!state.near&&!state.focus&&state.group===key?'chosenSource':'',key,'','aria-pressed="'+(!state.near&&!state.focus&&state.group===key)+'"'))+'</div>'
 function refresh({resetScroll=false}={}){
  const {list,counts,alternatives,hints}=filtered()
  matches=list
  $('#lAmount').textContent=resultCount()
  const prior=$('#libFacets')?.scrollTop||0
  const activeNode=document.activeElement
  const facetEl=$('#libFacets')
  // A details toggle event may still be queued when a checkbox redraws the drawer.
  // Read the open groups before their nodes and the focused input are replaced.
  if(facetEl)for(const d of $$('details[data-group]',facetEl)){
   if(d.open)openGroups.add(d.dataset.group);else openGroups.delete(d.dataset.group)
  }
  const keep=activeNode&&facetEl?.contains(activeNode)
  const focusKey=keep&&['check','flag','group','lib'].find(k=>activeNode.dataset[k])
  const range=keep&&activeNode.id==='lOmit'?[activeNode.selectionStart,activeNode.selectionEnd]:null
  const drawerScroll=modal.open?modal.scrollTop:0
  if(facetEl)facetEl.innerHTML=drawer(counts)
  if(facetEl)facetEl.scrollTop=prior
  if(keep){
   if(range){$('#lOmit').focus({preventScroll:true});$('#lOmit').setSelectionRange(...range)}
   else if(focusKey){
    const next=$$('[data-'+focusKey+']',facetEl).find(n=>n.dataset[focusKey]===activeNode.dataset[focusKey]&&n.dataset.value===activeNode.dataset.value)
    next?.focus({preventScroll:true})
   }
   if(modal.open)modal.scrollTop=drawerScroll
  }
  if($('#drawerApply'))$('#drawerApply').textContent='Show '+resultCount()
  if($('#libSearch').value!==state.text)$('#libSearch').value=state.text
  if(view==='directory'){
   const btn=$('[data-lib=five]')
   btn.setAttribute('aria-pressed',String(five))
   btn.innerHTML=five?icon('grid')+'All results':icon('shuffle')+'Find five'
  }
  $('#libButtons').innerHTML=sources()+(wall?colorRow():book?groupSwitch():strip())
  const more=command('options','View options','outline libMore','','','aria-expanded="'+viewOptions+'" aria-controls="viewExtras"')
  const clues=view==='directory'?command('clues','<i class="clueMark" aria-hidden="true"></i>Three clues','openClues outline'):''
  content.classList.toggle('withOptions',viewOptions)
  $('#libTools').innerHTML=`<div class="lSummary">${facetsButton()}<span role="status">${resultCount()}</span></div>
   ${clues}${more}
   <div class="lToolsRight" id="viewExtras">${wall?command('labels',labels?'Hide titles':'Show titles','lTog')+mini('shuffle','shuffle','Shuffle the board'):''}
   ${book?'':sortBox()+(five?'':sizeBox())}${toolRow()}</div>`
  if(!checked('Features','Five examples'))previewMode=false
  $('#libTags').innerHTML=chipsHTML()
  showList(alternatives,hints)
  sync()
  if(resetScroll){
   window.scrollTo(0,0)
   // Returning to the first results must leave the chosen filter in sight on short screens.
   const focus=document.activeElement
   if(keep&&facetEl.contains(focus))(focus.closest('.lCheck')||focus).scrollIntoView({block:'nearest'})
  }
 }
 function enterClues(request,navigate){
  threeClues.open({pool:filtered().list,source:sourceNames[state.source],request,navigate,lead:navigate?null:clueLead,params:encode(),
   privateView:state.saved||state.unseen,scope:linkScope(),describe:g=>measurements.get(g),exit:exitClues})
 }
 function exitClues(){
  draw()
  $('[data-lib=clues]').focus({preventScroll:true})
  window.scrollTo(0,0)
 }
 function focusSearch(){
  if($('#clues'))exitClues()
  $('#libSearch').focus()
 }
 function draw(){
  if(clueRequest!==null){
   const request=clueRequest
   clueRequest=null
   if(resumeClues){
    const resume=resumeClues
    resumeClues=null
    return resume()
   }
   return enterClues(request,false)
  }
  document.title=titles[view]+' · '+siteName
  const search=view==='directory'?'<div class="fiveSearch">'+searchBar()+command('five','Find five','findFive')+'</div>':searchBar()
  content.innerHTML=`<div class="libTitle"><div class="between"><h1>${pages[view]}</h1><small id="lAmount" role="status"></small></div>${search}</div>
   <div id="libButtons"></div>
   <div class="libBody">${view==='directory'?'<aside id="libFacets" aria-label="Filter the collection"></aside>':''}
    <section class="libResults" aria-label="Browse results">
     <div id="libTools"></div><div id="libTags"></div><div id="libList"></div>
    </section>
   </div>`
  refresh()
 }
 function updateMarks(){
  if($('#clues'))return
  if(five||state.saved||state.unseen)refresh()
 }
 function toggle(arg){
  const [k,val]=arg.split('|')
  if(!facets().includes(k)||!choices[k].includes(val))return
  if(k==='Discipline'&&state.source==='all')source('guides')
  let values=state.facets[k]||[]
  values=values.includes(val)?values.filter(x=>x!==val):[...values,val]
  if(!values.length)delete state.facets[k];else state.facets[k]=values
 }
 function noSort(){
  state.near='';state.focus='';state.seed=0;state.sort='featured'
 }
 function source(key){
  state.source=key
  for(const k in state.facets)if(!facets().includes(k))delete state.facets[k]
  if(key!=='guides')state.allMoods=false
 }
 function focusFilters(){
  const trigger=$('.showFacets',content)
  const next=trigger?.offsetWidth?trigger:$('#libFacets .lGroup summary',content)
  next?.focus()
 }
 function filterSheet(){
  const existing=$('#libFacets')
  if(existing)existing.remove()
  const {counts}=filtered()
  show('Filter the collection','<aside id="libFacets" aria-label="Filter the collection">'+drawer(counts)+'</aside><button class="black" id="drawerApply" data-act="close">Show '+resultCount()+'</button>','libDrawer')
  modal.addEventListener('close',()=>{
   const sheet=$('#libFacets',modal)
   if(!sheet){if(page==='library'&&view==='directory'&&!$('#libFacets',content))draw();return}
   if(view==='directory'&&page==='library')$('.libBody').prepend(sheet)
   else sheet.remove()
   // A changed filter replaces the opener. Keep any focus already moved to a result.
   const focus=document.activeElement
   if(!modal.open&&page==='library'&&(focus===document.body||modal.contains(focus)||focus?.matches('.showFacets'))){
    window.scrollTo(0,0)
    focusFilters()
   }
  },{once:true})
 }
 function chooseRow(key){
  if(innerWidth<800||profiles.split()){
   paging.inspect(key,$('.rowName[data-value="'+key+'"]'))
   showDetail(key);return
  }
  selected=key
  const old=$('.currentRow')
  old?.classList.remove('currentRow')
  if(old)$('button',old).setAttribute('aria-pressed','false')
  const target=$('[data-lib=select][data-value="'+key+'"]')
  target.parentElement.classList.add('currentRow')
  target.setAttribute('aria-pressed','true')
  $('.lSpecimen').outerHTML=preview(item(key))
 }
 function shelves(){
  show('Saved searches',`<p>${visitOnly?'These filters stay in this tab until reload.':'Keep these filters in this browser and reopen them in any library view.'}</p>
  <form id="libSave"><input name="title" aria-label="Search name" required maxlength="60" placeholder="Name this search"><button class="black">Save search</button></form>
  <div class="lBookmarks">${html(S.searches||[],(v,i)=>'<div>'+command('restore',e(v.name)+' '+icon('arrow'),'text',i)+mini('forget','close','Remove '+v.name,i)+'</div>')}</div>`)
  $('#libSave').onsubmit=event=>{
   event.preventDefault()
   const name=new FormData(event.target).get('title').trim()
   if(!name)return
   S.searches=[{name,params:encode()},...(S.searches||[]).filter(v=>v.name!==name)]
   persist();hide();saveFeedback('Search saved','Search added')
  }
  $('#libSave input').focus()
 }
 function arrange(sort){
  noSort();state.sort=sort
  if(sort==='random')state.seed=1+Math.floor(Math.random()*99998)
 }
 function change(resetScroll=false){
  limit=36;selected='';refresh({resetScroll})
 }
 function restartFive(){
  picks=[];held=[];undoRelax=null
 }
 function updateFive(action,value){
  let target=action
  if(action==='five'){
   five=!five
   restartFive()
  }else if(action==='again')chooseFive({again:true})
  else if(action==='keep')held=held.includes(value)?held.filter(id=>id!==value):[...held,value]
  else if(action==='swap')chooseFive({replace:picks[+value]})
  else if(action==='saveFive'){
   S.saved=[...picks.filter(k=>!saved(k)),...S.saved];persist();header()
   target='five'
  }else if(action==='relax'){
   undoRelax={value:value.split('|')[1],arg:value,picks,held}
   toggle(value)
   target='undoRelax'
  }else if(action==='undoRelax'&&undoRelax){
   toggle(undoRelax.arg)
   picks=undoRelax.picks;held=undoRelax.held;undoRelax=null
   target='relax'
  }
  change(action==='five')
  if(action==='saveFive'){
   saveFeedback('Set saved','Set added')
   const note=$('[data-set-state]')
   if(note){note.focus({preventScroll:true});return}
  }
  const controls=$$('[data-lib="'+target+'"]')
  const next=controls.find(b=>b.dataset.value===value)||controls[0]||$('[data-lib=five]')
  next?.focus({preventScroll:true})
 }
 const actionsLib={
  switch:toggle,source,group:k=>{noSort();state.group=k},labels:()=>{labels=!labels},size:k=>{size=+k},
  reset:()=>{const group=state.group,source=state.source;state={...originals(),source,group}},
  start:k=>{const chosen=presetId()===+k;state={...originals(),source:'guides'};if(!chosen)state.facets=JSON.parse(JSON.stringify(launches[k][1]))},
  remove:k=>{if(k.includes('|'))toggle(k);else state[k]=originals()[k]},
  expandGroup:k=>expandedValues.has(k)?expandedValues.delete(k):expandedValues.add(k),
  shuffle:()=>arrange('random'),
  near:c=>{const prev=state.near;noSort();if(prev!==c)state.near=c},
  like:k=>{noSort();state.focus=k},
  restore:i=>{const params=S.searches[i].params;hide();read(params)}
 }
 document.addEventListener('click',ev=>{
  if(page!=='library')return
  const button=ev.target.closest('[data-lib]')
  if(!button)return
  const {lib:action,value}=button.dataset
  if(action==='options'){
   viewOptions=!viewOptions
   button.setAttribute('aria-expanded',String(viewOptions))
   content.classList.toggle('withOptions',viewOptions)
   return
  }
  if(action==='toBrief'){
   $('#fiveCopy').focus()
   $('#fiveTrial').scrollIntoView({block:'center'})
   return
  }
  if(action==='brief'){
   trial=trial?null:{source:'Field guide',palette:''}
   refresh()
   const target=$(trial?'#fiveCopy':'[data-lib=brief]')
   target?.focus({preventScroll:true})
   target?.scrollIntoView({block:'nearest'})
   return
  }
  if(action==='finalist'){
   actions.compare(value,button)
   const target=$$('[data-lib=finalist]').find(b=>b.dataset.value===value)
   target?.focus({preventScroll:true})
   target?.scrollIntoView({block:'nearest'})
   return
  }
  if(action==='clues')return enterClues('1',true)
  if(action==='open')return filterSheet()
  if(action==='savedViews')return shelves()
  if(['five','again','keep','swap','saveFive','relax','undoRelax'].includes(action))return updateFive(action,value)
  if(action==='forget'){S.searches.splice(+value,1);persist();return shelves()}
  if(action==='copy')return copy('https://projects.prisantlabs.com/design-style-library/'+view+'.html'+fragment())
  if(action==='random')return matches.length?showDetail(sample(five?queue:matches).key):toast('Clear a filter to see results')
  if(action==='select')return chooseRow(value)
  if(action==='jump'){
   const section=$$('[data-shelf]').find(n=>n.dataset.shelf===value)
   section?.scrollIntoView({block:'start'})
   const target=$('.rowName',section)
   if(innerWidth>=800&&target)chooseRow(target.dataset.value)
   target?.focus({preventScroll:true});return
  }

  if(Object.hasOwn(actionsLib,action)){
   if(action!=='expandGroup')restartFive()
   if(action==='like'||action==='reset')five=false
   actionsLib[action](value)
   if(action==='expandGroup')return refresh()
   change(!modal.open)
   if(!modal.open&&ev.detail===0){
    const next=$$('[data-lib="'+action+'"]').find(b=>b.dataset.value===value)
    const fallback=action==='remove'?$('#libSearch'):null
    ;(next||fallback)?.focus({preventScroll:true})
   }
  }
 })
 document.addEventListener('change',ev=>{
  if(page!=='library')return
  const el=ev.target
  if(trial&&['fiveCopy','fivePalette'].includes(el.id))return changeBrief(el)
  if(el.id==='lPreviews')return changePreviews(el)
  if(el.dataset.check)toggle(el.dataset.check)
  else if(el.dataset.flag)state[el.dataset.flag]=el.checked
  else if(el.hasAttribute('data-near')){noSort();state.near=el.value}
  else if(el.id==='libSort')arrange(el.value)
  else return
  restartFive()
  change(!modal.open)
  if(el.id==='libSort')$('#libSort').focus({preventScroll:true})
 })
 document.addEventListener('input',ev=>{
  if(page!=='library')return
  const el=ev.target
  if(el.id==='libSearch')state.text=el.value
  else if(el.id==='lOmit')state.omit=el.value
  else return
  restartFive()
  change()
 })
 document.addEventListener('toggle',ev=>{
  const d=ev.target
  if(!d.isConnected||!d.dataset.group)return
  if(d.open)openGroups.add(d.dataset.group);else openGroups.delete(d.dataset.group)
 },true)
 document.addEventListener('keydown',ev=>{
  if(page!=='library'||modal.open&&!profiles.split()||!book||!ev.target.matches('.rowName'))return
  if(ev.altKey||ev.ctrlKey||ev.metaKey||ev.shiftKey||ev.isComposing)return
  if(!['ArrowDown','ArrowUp','ArrowRight'].includes(ev.key))return
  ev.preventDefault()
  if(ev.key==='ArrowRight'){
   // The dialog also listens for ArrowRight. Open this row without advancing twice.
   ev.stopImmediatePropagation()
   paging.inspect(ev.target.dataset.value,ev.target)
   return showDetail(ev.target.dataset.value)
  }
  const rows=$$('.rowName')
  const next=rows[rows.indexOf(ev.target)+(ev.key==='ArrowDown'?1:-1)]
  if(next){next.focus();if(innerWidth>=800)chooseRow(next.dataset.value)}
 })
 // The browser can drop focus as soon as CSS hides the sidebar or button,
 // before resize sees the control that was active.
 function recoverFilterFocus(target){
  if(view!=='directory'||page!=='library'||modal.open)return
  const panel=target?.closest('.libBody > #libFacets, .showFacets')
  if(panel?.isConnected&&!panel.getClientRects().length)focusFilters()
 }
 document.addEventListener('focusout',ev=>{
  if(!ev.relatedTarget)recoverFilterFocus(ev.target)
 })
 let resizeJob
 window.addEventListener('resize',()=>{
  clearTimeout(resizeJob)
  recoverFilterFocus(document.activeElement)
  if(wall&&page==='library')resizeJob=setTimeout(()=>{if(page==='library')showList()},120)
 })
 return {searchOptions,toGrid,read,draw,example,worked,disciplines:()=>state.facets.Discipline||[],updateMarks,focusSearch,position,toolLinks}
})()
