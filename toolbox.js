/* A visual index of tasks. Only the shelf name is public. Search text,
   focus, filters and the starting list belong to this tab, even on Back. */
const toolbox=(()=>{
 const goals=['All','Make','Discover','Study']
 const formats=['SVG','PNG','OBJ','HTML','Print','CSV','CSS','JSON','Markdown']
 const matchesGuide=k=>[item(k).name,...(item(k).aliases||[])].join(' ')
 const example=(href,title,pictures,terms='')=>({href,title,pictures,terms})
 function catalog(){
  const series=(field,path=field)=>guides.filter(g=>g[field]).map(g=>
   example('#'+path+'/'+g.key,g.name,[g.key],g.poster?.title||''))
  const comparisons=diagram=>LIBRARY.pairs.filter(p=>!!p.diagram===diagram).map(p=>
   example('#pair/'+p.key,p.question,[p.key,p.other],p.theme))
  const paths=editorial.map(([name,intro,keys],i)=>example('#trail/'+i,name,keys.split(' '),intro))
  const signal=k=>'#pair/'+k+'/'+pairs.find(k).recipe+'/edit'
  // Outputs refer to the tool itself. Print includes printable HTML sheets.
  const tool=(id,goal,name,title,href,pictures,outputs,terms,choices=[])=>({
   id,goal,name,title,href,pictures:pictures.split(' '),outputs:outputs?outputs.split(' '):[],terms,choices
  })
  return [
   tool('compose','Make','Poster Bench','Design a poster series','#compose','swiss-style art-nouveau wood','SVG PNG HTML Print',
    'posters type test station title distance typography layout platform wall series folio lettering',series('poster','compose')),
   tool('values','Make','Value studio','Paint in three tones','#values','sky-shape chalk-profile ink-diagonal','SVG PNG Print',
    'painting drawing artist practice brush light shade shadow value contrast sketch negative space art worksheet trace chalk landscape ink',series('values')),
   tool('vessel','Make','Vessel studio','Shape a ceramic in 3D','#vessel','bottle-form fluted-body stem-cup','SVG OBJ PNG',
    'vase pottery potter wheel clay lathe profile silhouette section dimensions 3d model physical object design ceramics flutes mesh jar porcelain glaze',series('vessel')),
   tool('room','Make','Reading room','Color a room from a painting','#room','cma-680376 cma-715339 cma-132924','PNG',
    'interior design decoration art palette chair wall paint furniture ceramic vase fabric material swatches museum'),
   tool('bindery','Make','Bindery','Wrap a notebook','#bindery/shelf','dutch-gilt spot-marbling combed-paste','SVG Print',
    'book jacket print notebook cover wallpaper pattern paper label name A6 letter endpaper marbling binding',series('bindery')),
   tool('atlas','Discover','Atlas','Draw a path by color','#atlas','rotulo streamline wood millefleurs planisphere','Print',
    'map guides five visual color detail contrast palette squint field sheet'),
   tool('icon','Make','Signal systems','Draw a pixel icon',signal('teletext'),'one-bit teletext','SVG',
    'paint pixels tiny transparent background logo mark lighthouse mosaic invert black white bitmap'),
   tool('night','Discover','Night Archive','Find a museum palette','#lesson/cabinet/velvet/43','cabinet','HTML Print SVG',
    'drawer museum after hours works object collection cards color index register dark dim light'),
   tool('mixer','Make','Style Mixer','Build a website or app','#mixer','news synth map','HTML CSS JSON Markdown Print',
    'mix working prototype mobile desktop interactive brief edit text project content tokens typography color palette web layout ingredients recipe pdf'),
   tool('inks','Make','Risograph','Separate two inks','#lesson/riso/lagoon/4','riso','SVG HTML Print',
    'print field card plates dots overlap halftone offset registration color ink layers screen printing'),
   tool('clues','Discover','Three clues','Search without words','directory.html#view?set=guides&clues=1','chicha swan concrete','',
    '3 pictures visual taste quiz texture color composition by eye match recommendations'),
   tool('layers','Study','Open layers','Take an illustration apart','#layers/rinpa','rinpa','SVG',
    'hide isolate reveal structure drawing parts cutaway vector dissect',series('layers')),
   tool('print-room','Make','Print Room','Put your words on a print','#print-room/rotulo','rotulo planisphere apothecary','SVG PNG HTML Print',
    'lettering headline title label sign poster type star chart map artwork edit text stamp set',series('printRoom','print-room')),
   tool('five','Discover','Find five','Shortlist five styles','directory.html#view?set=guides&five=1','art-deco wood concrete riso googie','',
    'different directions ideas inspiration compare styles filters 5 keep replace search recommendations'),
   tool('clock','Make','Signal systems','Make a working ferry clock',signal('split-flap'),'seven-segment split-flap','SVG HTML',
    'time display digits schedule board destination departure live offline timetable digital mechanical'),
   tool('diagrams','Study','Object diagrams','Trace a museum object','#pair/lotto','lotto millefleurs','SVG',
    'structure museum look twice compare object photo reveal slide trace drawing vector pattern',comparisons(true)),
   tool('program','Make','Art Deco','Fold a cinema program','#lesson/art-deco/gala/4/color','art-deco','SVG HTML Print',
    'ticket brochure invite invitation event show playbill theater theatre cover leaflet running order folder programme'),
   tool('picture','Discover','Find by image','Find a match for any detail','','night-rain','',
    'image search detail crop frame sample pixel eyedropper photo match visual similarity upload drop paste screenshot file texture composition palette color camera photograph jpg jpeg png webp'),
   tool('compare','Study','Compare','Compare three styles','#compare','swiss-style cabinet map','',
    'one project side by side compare styles layout website mobile desktop pdf preview content swap'),
   tool('ridge','Make','Signal systems','Turn a ridge into data',signal('punch-card'),'light-pen punch-card','SVG CSV',
    'landscape draw points hills line chart numbers coordinates plot punched card graph heights'),
   tool('trails','Discover','Visual trails','Follow a guided route','#trails','natural cyano cabinet liminal radar','',
    'curated walking tour journey ideas story five direction',paths),
   tool('pairs','Study','Look twice','Trace a shared idea','#pair/googie','googie streamline','SVG',
    'compare pairs side by side drawings comparison trace lines illustrated vector',comparisons(false)),
   tool('drift','Discover','Drift','Bridge two distant images','#drift','swan cyano y2k','',
    'neighbors surprise similarity path visual relatives compare texture color composition'),
   tool('index','Study','Design index','Find a word in a work of art','#index/pictures','mezzotint chintz','',
    'getty thesaurus museum research history terms materials techniques vocabulary dictionary references citations sources')
  ]
 }

 const ignore=new Set(words('a an the of with at by to from i want can how do me my for as in and your it please'))
 const synonyms={create:'make',designs:'design',colour:'color',colours:'color',colourscheme:'palette',colors:'color',pictures:'picture',photograph:'photo',
  printable:'print',printing:'print',printed:'print',svgz:'svg',vectors:'vector',icons:'icon',charts:'chart',apps:'app',websites:'website'}
 const tokens=s=>words(s).filter(w=>!ignore.has(w)).map(w=>synonyms[w]||w)
 function score(tokens,words){
  let n=0
  for(const token of tokens){
   if(words.includes(token))n+=4
   else if(words.some(w=>w.startsWith(token)))n+=2
   else return -1
  }
  return n
 }
 const describe=entry=>[entry.title,entry.terms,...entry.pictures.map(matchesGuide)].join(' ')
 function results(){
  const terms=tokens(view.query)
  const list=[]
  for(const tool of tools){
   if(view.shelf&&tool.id!==view.shelf)continue
   if(view.goal!=='All'&&tool.goal!==view.goal||view.output&&!tool.outputs.includes(view.output))continue
   const main=tokens([tool.name,tool.goal,tool.title,tool.terms,...tool.outputs].join(' '))
   const primary=score(terms,main)
   if(view.shelf||primary<0&&tool.choices.length){
    for(const choice of tool.choices){
     const rank=score(terms,main.concat(tokens(describe(choice))))
     if(rank>=0)list.push({tool,choice,rank})
    }
   }else{
    const rank=primary>=0?primary+1:score(terms,main.concat(tokens(describe(tool))))
    if(rank>=0)list.push({tool,rank})
   }
  }
  return list.sort((a,b)=>b.rank-a.rank)
 }
 const photo=(src)=>'<img alt="" loading="lazy" decoding="async" src="'+src+'">'
 const covers=keys=>html(keys,k=>photo('assets/covers/'+k+'.webp'))
 const plates={vessel:'vessel',room:'room',bindery:'bindery',compose:'composition',inks:'ink-edition',program:'folded-program'}
 function art(tool,choice){
  const {id}=tool
  const keys=(choice||tool).pictures
  let layout='single',body
  if(!choice&&plates[id])body=photo('tour/'+plates[id]+'.png')
  else if(id==='atlas'){
   layout='sheet'
   body=photo('assets/atlas.webp?v='+ATLAS_DATA.art.slice(0,10))+'<svg viewBox="0 0 320 174" preserveAspectRatio="none"><path d="M21 137 L97 101 L140 48 L219 78 L289 32"/>'+
    html([[21,137],[97,101],[140,48],[219,78],[289,32]],([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="7"/>')+'</svg>'
  }else if(id==='picture'){
   layout='match'
   body=covers(keys)+'<i>'+icon('search')+'</i>'+colorBands(item(keys[0]).palette)
  }else if(id==='night'){
   layout='drawer'
   body=covers(keys)+colorBands(item(keys[0]).palette)
  }else if(id==='layers'&&!choice){
   layout='cut'
   body=covers([keys[0],keys[0],keys[0]])
  }else if(keys.length===2){
   layout=['icon','clock','ridge'].includes(id)?'signal':'double'
   body=covers(keys)
  }else if(keys.length>=3){
   layout=keys.length===5?'ribbon':id==='clues'?'clue':'trio'
   body=covers(keys)
  }else body=covers(keys)
  return '<span class="tkArt tk-'+layout+'" aria-hidden="true">'+body+'</span>'
 }
 function card({tool,choice}){
  const entry=choice||tool
  const title=e(entry.title).replace(/(\S+)$/,'<span>$1 '+icon('out')+'</span>')
  const label=choice&&entry.pictures.length===2?entry.pictures.map(k=>e(item(k).name)).join(' + '):''
  const examples=!choice&&tool.choices.length
  const subtitle=label||e(tool.name)
  const body=art(tool,choice)+'<span class="tkMeta">'+subtitle+'</span><strong>'+title+'</strong>'
  const props='class="tkGo" data-tool="'+tool.id+'"'
  const target=view.links?.[tool.id]||entry.href
  const go=target?'<a '+props+' href="'+e(target)+'">'+body+'</a>':'<button '+props+' data-act="picture">'+body+'</button>'
  const outputs=tool.outputs.filter(x=>x!=='Print'||!tool.outputs.includes('HTML'))
  const foot=view.links?.[tool.id]?'Uses your filters':outputs.join(' · ')
  const more=examples?route('tools/'+tool.id,examples+' '+(tool.id==='trails'?'trails':tool.id==='pairs'||tool.id==='diagrams'?'pairs':'designs')+icon('arrow'),'tkMore'):''
  return '<article>'+go+'<div class="tkFoot"><small>'+foot+'</small>'+more+'</div></article>'
 }

 // A guide can have a useful starting point even without a specialized editor.
 // Prefer its own name. Ambiguous aliases must never choose a style for the reader.
 const exact=new Map()
 function matchGuide(){
  if(view.goal!=='All'||view.output||view.shelf||!view.query.trim())return
  if(!exact.size){
   for(const g of guides)for(const alias of g.aliases||[]){
    const phrase=fmt(alias)
    exact.set(phrase,exact.has(phrase)&&exact.get(phrase)!==g?null:g)
   }
   for(const g of guides)exact.set(fmt(g.name),g)
  }
  return exact.get(fmt(view.query))
 }
 function start(g){
  const name=e(g.name)
  const preview=route('recipe/'+getMix(g.key).join(','),'Preview my project '+icon('arrow'),'black tkPreview')
  return '<div class="tkStart">'+btn('detail',thumb(g)+'<span><small>Style guide</small><strong>'+name+' '+icon('out')+'</strong></span>','tkStyle',g.key,'Read '+g.name)+
   '<div class="line">'+preview+route('atlas/color/'+g.key,'Find on Atlas','outline')+
   btn('drift','Similar pictures','outline',g.key)+'</div></div>'
 }
 const visits=new Map()
 let sequence=0
 let tools,view
 const launch=()=>'<a class="tkLaunch" href="#tools" aria-keyshortcuts="t"'+(page==='tools'?' aria-current="page"':'')+'>'+icon('grid')+'Tools</a>'
 function remember(record){
  // Anonymous visit IDs are sufficient for this document's Back/Forward stack.
  const id=performance.timeOrigin+'-'+(++sequence)
  visits.set(id,record)
  if(visits.size>48)visits.delete(visits.keys().next().value)
  return id
 }
 function origin(){
  if(page==='tools')return view.shelf?'':'Design tools'
  if(page!=='explore'&&page!=='library')return ''
  const saved={url:location.href,page,top:scrollY}
  if(page==='library')saved.library=library.position()
  else Object.assign(saved,{q,filters:{...filters},limit,section,filterOpen,shuffled})
  history.replaceState({...history.state,toolOrigin:remember(saved)},'')
  return page==='library'?({directory:'Directory',wall:'Moodboard',catalog:'Catalog'})[document.documentElement.dataset.library]:'Explore'
 }
 function resume(){
  const saved=visits.get(history.state?.toolOrigin)
  if(!saved||saved.url!==location.href)return false
  hide()
  page=saved.page
  if(page==='library')library.read(undefined,saved.library)
  else {
   q=saved.q;filters={...saved.filters};limit=saved.limit;section=saved.section
   filterOpen=saved.filterOpen;shuffled=saved.shuffled
  }
  draw()
  if(saved.library&&$('#libFacets'))$('#libFacets').scrollTop=saved.library.sidebar
  $('#bar .tkLaunch').focus({preventScroll:true})
  window.scrollTo(0,saved.top)
  return true
 }
 function render(){
  const list=results()
  const guide=matchGuide()
  $('#toolStart').innerHTML=guide?start(guide):''
  const filtering=!!(view.query||view.output||view.goal!=='All')
  const count=list.length
  const noun=view.shelf||list.some(r=>r.choice)?'result':'tool'
  for(const b of $$('[data-goal]'))b.setAttribute('aria-pressed',String(b.dataset.goal===view.goal))
  $('#toolCount').textContent=(guide?'1 style'+(count?' · ':''):'')+(count||!guide?count+' '+noun+(count===1?'':'s'):'')
  $('#toolReset').hidden=!filtering
  const grid=$('#toolList')
  const offer=view.query.trim()?'<button class="outline" data-tool-explore>Search styles '+icon('arrow')+'</button>':''
  grid.innerHTML=count?html(list,card):guide?'':
   '<div class="tkNone"><h2>No matching tools</h2><p>Clear the filters or try a word like poster, clock or ink.</p><div class="line">'+offer+'<button class="black" data-tool-reset>Show all '+(view.shelf?'examples':'tools')+'</button></div></div>'
 }
 function frame(shelf){
  const exit=view.back?'<button class="text" data-tool-return>'+icon('back')+e(view.back)+'</button>':
   shelf?route('tools',icon('back')+'Design tools','text'):''
  const title=shelf?shelf.name:'Design tools'
  document.title=title+' · Forma'
  content.innerHTML='<section class="tkPage">'+
   '<div class="tkHead"><div><h1>'+e(title)+'</h1>'+exit+'</div>'+
    '<div class="search">'+icon('search')+'<input id="toolSearch" type="search" autocomplete="off" spellcheck="false" maxlength="100" aria-label="Search design tools" placeholder="'+
    (shelf?'Search these examples…':'Try “poster”, “SVG” or “Bauhaus”…')+'" value="'+e(view.query)+'"><kbd>/</kbd></div></div>'+
   '<div class="tkBar">'+(shelf?'':'<div role="group" aria-label="Goal">'+html(goals,g=>'<button data-goal="'+g+'">'+g+'</button>')+'</div>'+
   '<select id="toolOutput" aria-label="Output">'+options([['','Any output'],...formats.map(x=>[x,x==='Print'?'Printable':x])],view.output)+'</select>')+
   '<div class="tkCount"><button class="text" data-tool-reset id="toolReset">Clear all '+icon('close')+'</button><small role="status" id="toolCount"></small></div></div>'+
   '<div id="toolStart"></div><div id="toolList"></div></section>'
  const root=$('.tkPage')
  const search=$('#toolSearch')
  const output=$('#toolOutput')
  root.addEventListener('click',ev=>{
   const button=ev.target.closest('button')
   if(!button)return
   if(button.hasAttribute('data-tool-return'))history.back()
   if(button.hasAttribute('data-tool-explore')){
    go('explore')
    reset(view.query)
    $('#query').focus({preventScroll:true})
   }
   if(button.hasAttribute('data-tool-reset')){
    view.query=search.value=''
    view.goal='All'
    view.output=''
    if(output)output.value=''
    render()
    search.focus()
   }
   if(button.dataset.goal){
    view.goal=button.dataset.goal
    render()
   }
  })
  search.addEventListener('input',()=>{view.query=search.value;render()})
  search.addEventListener('keydown',ev=>{
   if(ev.isComposing||ev.altKey||ev.metaKey||ev.ctrlKey)return
   const first=$('.tkGo')||$('.tkPreview')
   if(ev.key==='Enter'&&first){ev.preventDefault();first.click()}
   if(ev.key==='ArrowDown'&&first){ev.preventDefault();first.focus()}
  })
  output?.addEventListener('change',()=>{view.output=output.value;render()})
  root.addEventListener('click',ev=>{
   const link=ev.target.closest('a')
   if(!link)return
   view.focus=link.getAttribute('href')
   view.top=scrollY
  },true)
  render()
  const previous=view.focus&&$$('.tkPage a').find(link=>link.getAttribute('href')===view.focus)
  const target=previous||content
  target.focus({preventScroll:true})
  window.scrollTo(0,view.top||0)
 }
 function open(dest,navigate=false){
  tools??=catalog()
  const shelf=tools.find(t=>t.id===dest.split('/')[1]&&t.choices.length)
  const hash='#tools'+(shelf?'/'+shelf.id:'')
  if(navigate&&location.hash===hash){
   $('#toolSearch').focus()
   return
  }
  const old=!navigate&&visits.get(history.state?.toolsVisit)
  if(old&&old.hash===hash)view=old
  else{
   const links=navigate&&page==='library'?library.toolLinks():null
   view={hash,shelf:shelf?.id,query:'',goal:'All',output:'',links,back:navigate?origin():''}
   history[navigate?'pushState':'replaceState']({toolsVisit:remember(view)},'',hash)
  }
  hide()
  page='tools'
  queue=[]
  document.body.dataset.view=''
  header()
  frame(shelf)
 }
 return {launch,open,origin,resume}
})()
