"use strict"
const roleNames=['Typography','Material & color','Structure']
const layoutNames={panorama:'Wide horizon',folio:'Marginal notes',strips:'Sequence strip',seal:'Circular vignette',drawer:'Specimen drawers',poster:'Poster & index',route:'Connected stops',columns:'Editorial columns',frame:'Framed chapters',blocks:'Modular blocks',plate:'Annotated plate',gallery:'Gallery sequence',stage:'Hero & chapters',shell:'Command log',console:'Instrument banks'}
const arrangements={
 panorama:['Let the image span the horizon and bring the next choices into a lower band.','Choose a scene to switch the whole panorama.'],
 folio:['Keep a narrow column of numbered notes beside a larger field. Align the title to the inner edge of the notes.','The note number follows the selected figure.'],
 strips:['Keep one fixed frame size and number the sequence from left to right.','Each thumbnail advances the selected frame.'],
 seal:['Isolate the lead in a circular surround and balance it with one short central title.','A new entry replaces the subject inside the roundel.'],
 drawer:['Group records in equal trays. Keep the label attached to its object and open details without reordering the tray.','A tray opens in place.'],
 poster:['Give the lead a full-width display line, then hang a compact program from one shared left edge.','The lead changes while the running order stays fixed.'],
 route:['Thread a numbered route through the stops. A change of section gets a transfer ring, a line name and a return link.','Select a stop to move the reading marker.'],
 columns:['Float a lead story above a ruled index. Repeat the edition and section on each folio.','A new lead replaces the old one above the index.'],
 frame:['Center one chapter in a double frame. Use symmetrical dividers between unequal passages.','A chapter opens within a stable border.'],
 blocks:['Let the selected item occupy twice the area of its siblings. Share one small gutter and keep the source order intact.','The feature tile expands in the grid.'],
 plate:['Pair an isolated figure with numbered field labels. Put identification ahead of interpretation.','A numbered caption calls up its figure.'],
 gallery:['Give one object space to breathe. Place its credit on the same axis and gather the remaining sequence below.','The central work changes in a fixed viewing area.'],
 stage:['Crop one scene to the full measure. Anchor a confident title below it, followed by a single column of choices.','The scene changes with each chapter.'],
 shell:['Echo each selection as a command, then indent its response. Number each line and include a clickable command list.','Choose a line to echo its result.'],
 console:['Group selectors into banks on the left, reserve a separate monitor for the selected reading and label the active bank explicitly.','Selecting a bank updates a separate monitor.']
}
const surfaceNotes={
 w:'Lead with the public title and one selected record. Link directly to each item. Keep the reading order intact in a narrow window.',
 m:'Put the selected item first, keep the next action within thumb reach and stack the index underneath. Offer labeled buttons for every gesture.',
 d:'Keep the index, selected record and metadata in view together. Support arrow keys, focus restoration and a stable selection when the window shrinks.',
 p:'Use a facing spread with a numbered index and a full detail page. Replace live controls with printed cross-references. Repeat the running head and page numbers.'
}
const specimens=LIBRARY.register.map(item)
const fieldRecords=[
 ['Moss garden','Trailhead · 07:15','Look for silver tips where the stone wall meets the last steps.'],
 ['Painted fern','North bank · 07:40','Blue-green fronds collect in the shade of the footbridge.'],
 ['Sedge meadow','East fork · 08:05','Follow the raised walk through the tall seed heads.'],
 ['Ghost orchid','Location withheld','No current sighting. Keep the habitat undisturbed.'],
 ['Alder stand','Long bend · 09:20','Look downstream for the first break in the canopy.'],
 ['Salt marsh','Tidal gate · 09:55','Return by the white marker at the waterline.']
]
const cases={
 'Field guide':{title:'Hidden Flora',subtitle:'A pocket guide to the river path',records:fieldRecords},
 'Museum register':{title:'Night Archive',subtitle:'Collection register · Cleveland Museum of Art',records:specimens.map(w=>[w.name,w.date+' · '+w.accession,[w.artist||w.place,w.technique,w.credit].join(' · '),w])},
 'Festival':{title:'Low Frequency',subtitle:'Pier 04 · Friday 18 September',records:[['Tape loops','18:30 · Wharf','Opening set with two portable reel machines.'],['Night Tide','19:30 · Pier 04','Meet at the west gate for a harbor sound walk.'],['Soft Circuit','20:00 · Hangar','A performance for six analog oscillators.'],['Room Tone','Time pending','An installation inside the old pump house.'],['First Light','22:15 · Wharf','Closing set under the signal tower.']]},
 'Field survey · 200':{title:'Tidal archive',subtitle:'Fictional survey · 20 stations, ten visits each',records:Array.from({length:200},(_,i)=>{
  const stop=Math.floor(i/10),visit=i%10+1
  const region=['Salt marsh','Dune pool','Estuary','Tidal creek','Rocky shore'][Math.floor(stop/4)]
  const station=['North inlet','East bank','South point','West spit'][stop%4]
  const note=['Photograph the wrack line at low tide.','Check the position of the measuring stake.','Compare the shoreline with the previous visit.','Record the depth beside the marker.','Sketch the boundary of the exposed sand.'][i%5]
  return [region+' · '+station,'Station '+String(stop+1).padStart(2,'0')+' / Visit '+String(visit).padStart(2,'0'),note]
 })},
 'Your content':null
}
function project(){
 return cases[S.case]||customProject(S.custom)
}
function customProject(c){
 return {title:c.title||'Untitled project',subtitle:c.subtitle||'',records:c.list.split('\n').filter(t=>t.trim()).map(t=>t.split('|').map(x=>x.trim()).slice(0,3))}
}
const getMix=key=>[key,key,key]
function fontName(g){
 return ({'luggage-label':'Barlow',news:'Grenze',y2k:'Space',wood:'Georgia','art-deco':'Bodoni'})[g.key]||({book:'Georgia',caps:'Bodoni',serif:'Bodoni',mono:'DMMono',block:'Barlow',geo:'Space',grotesk:'DM',hand:'Caveat',round:'Space'})[g.font]
}
const rgb=c=>[1,3,5].map(x=>parseInt(c.slice(x,x+2),16))
const lum=c=>rgb(c).reduce((sum,x,i)=>sum+[.2126,.7152,.0722][i]*(x<11?x/3294.6:((x/255+.055)/1.055)**2.4),0)
const contrast=(c,d)=>(Math.max(lum(c),lum(d))+.05)/(Math.min(lum(c),lum(d))+.05)
const safeInk=(b,c)=>contrast(b,c)>=4.5?c:lum(b)>.179?'#000000':'#ffffff'
function tokens(mix){
 const [t,a,l]=mix.map(mixItem)
 const colors=mix[3]?item(mix[3]):a
 let [bg,ink,accent,second]=colors.palette||colors.colors
 if(colors.image){
  const sorted=[...colors.colors].sort((a,b)=>lum(a)-lum(b))
  bg=colors.light<120?sorted[0]:sorted.at(-1)
  ink=bg===sorted[0]?sorted.at(-1):sorted[0]
  ;[accent,second]=sorted.slice(2,4)
 }
 return {paper:bg,ink:safeInk(bg,ink),accent,secondary:second,marked:safeInk(accent,ink),display:fontName(t),reading:['news','serif','book','caps'].includes(t.key)||['book','serif','caps'].includes(t.font)?'Georgia':'DM',gap:[0,3.8,2.6,1.6][l.density]+'cqi'}
}
function skin(a){
 if(a.image)return 'archive'
 return ({synth:'walnut',cabinet:'velvet',tape:'machine',news:'stock',term:'crt',oscilloscope:'crt',radar:'crt',cyber:'crt',blue:'draft',concrete:'cement',glass:'shiny',y2k:'shiny',riso:'dots'})[a.key]||(['paper','parchment'].some(v=>a.materials.includes(v))?'stock':a.materials.includes('metal')?'machine':'plain')
}
const pad=i=>String(i+1).padStart(2,'0')
// The standalone proof reuses these DOM helpers without any library globals.
function revealRecord(parent,showDetail=false){
 // A long register swaps its lead while the title stays in place. The
 // precomputed coordinates travel with each entry in the offline export too.
 const art=parent.querySelector('.inkImprint')
 const position=parent.querySelector('.lead[data-ink-position]')?.dataset.inkPosition
 if(art&&position){
  const [x,y]=position.split(',')
  const disc=art.querySelector('[data-disc]')
  disc.setAttribute('cx',x);disc.setAttribute('cy',y)
  art.querySelector('[data-flight]').setAttribute('transform','translate('+(+x>520?0:583)+' 0)')
 }
 if(parent.querySelector('.drawerRack'))return syncDrawer(parent,showDetail)
 const index=parent.querySelector('.registerIndex')
 if(!index)return
 const rows=index.querySelector('.rows'),active=rows.querySelector('.selected')
 if(!active)return
 const bounds=rows.getBoundingClientRect(),r=active.getBoundingClientRect()
 if(r.top<bounds.top||r.bottom>bounds.bottom)rows.scrollTop+=r.top-bounds.top-(bounds.height-r.height)/2
 // Loading a different face can add a line to every row before this one.
 if(document.fonts.status==='loading')document.fonts.ready.then(()=>{
  if(active.isConnected&&active.matches('.selected'))revealRecord(parent)
 })
 if(showDetail){
  const caption=parent.querySelector('.caption')
  const box=caption.getBoundingClientRect()
  if(box.top<0||box.bottom>innerHeight)caption.scrollIntoView({block:'center',behavior:'instant'})
  if(active.closest('.k-drawer'))active.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
 }
}

function navigateRecord(event){
 const row=event.target.closest('.entry')
 if(event.ctrlKey||event.metaKey||event.altKey)return false
 const stop=event.target.closest('button.lineStop')
 if(stop){
  const count=stop.closest('.proof').querySelectorAll('.entry').length
  const move={ArrowLeft:-1,ArrowUp:-1,ArrowRight:1,ArrowDown:1,Home:-count,End:count,PageUp:-6,PageDown:6}
  if(!Object.hasOwn(move,event.key))return false
  event.preventDefault()
  const jump=stop.closest('.routeStrip').querySelector('.lineJump')
  jump.dataset.id=Math.max(0,Math.min(count-1,+stop.dataset.id+move[event.key]))
  jump.click()
  return true
 }
 if(!row)return false
 const rack=row.closest('.drawerRack'),grid=row.closest('.k-drawer')
 if(!rack&&!row.closest('.registerIndex,.layout-map')&&!grid)return false
 const rows=row.parentElement.querySelectorAll('.entry')
 const columns=rack?3:grid&&rows.length>1&&rows[1].offsetTop===rows[0].offsetTop?
  Array.from(rows).filter(b=>b.offsetTop===rows[0].offsetTop).length:1
 const count=rack?Number(rack.dataset.count):rows.length
 const step=rack?6:10
 const move={ArrowUp:-columns,ArrowDown:columns,Home:-count,End:count,PageUp:-step,PageDown:step}
 if(grid){move.ArrowLeft=-1;move.ArrowRight=1}
 if(!Object.hasOwn(move,event.key))return false
 event.preventDefault()
 const i=Math.min(count-1,Math.max(0,Number(row.dataset.id)+move[event.key]))
 if(rack){
  const jump=rack.querySelector('.drawerJump')
  jump.dataset.id=i
  jump.click()
 }else rows[i].click()
 return true
}

function recordTarget(b){
 if(b.closest('.routeStrip'))return '.lineStop[aria-current]'
 if(b.matches('.pNext'))return '.pNext'
 return b.closest('.steps')?'.steps .lit':'.entry.selected'
}

function proofLead(mix,medium,idx,rs,scenario=S.case){
 const [,a,l]=mix.map(mixItem),k=l.layout
 const [name,meta,note,obj]=rs[idx]||['No entries','Add an item to your project','']
 const art=rs.length?specimenArt(idx,mix,obj,'',[name,meta].filter(Boolean).join(' · '),scenario):''
 const line=l.key==='map'?transitLine(rs,idx,medium,scenario):''
 const onward=l.key==='map'&&medium==='p'?transitNext(rs,idx,scenario):''
 const mount=l.drawer?' data-slot="'+idx+'"':''
 const number=l.drawer?(rs.length?nightRegister.code(idx):'Empty'):null
 const source=obj&&l.drawer?'<a href="'+e(obj.url)+'" target="_blank" rel="noopener noreferrer">Museum record ↗</a>':''
 const position=a.edition?' data-ink-position="'+inkPress.sunAt(idx).join(',')+'"':''
 return `<div class="lead"${position}${mount}>${line}${k==='shell'?'<code>&gt; open '+pad(idx)+'</code>':''}<div class="visual">${art}${a.key==='synth'?dialPanel(idx,rs.length,medium):''}</div><div class="caption" aria-live="polite"><small>${!rs.length?'Empty':number||(k==='route'?'Stop':k==='plate'?'Fig.':'№')+' '+pad(idx)}</small><strong>${e(name)}</strong><b>${e(meta||'Details pending')}</b><p>${e(note||'')}</p>${obj?'<small>Cleveland Museum of Art · CC0</small>'+source:''}${l.drawer&&rs.length&&medium!=='p'?'<button class="drawerBack">Back to mount ↑</button>':''}</div>${onward}</div>`
}

function proof(mix,medium=S.medium,selected=S.selected,p=project(),scenario=S.case){
 const [t,a,l]=mix.map(mixItem),k=l.layout
 const rs=p.records,idx=selected>=0&&selected<rs.length?selected:0
 const vars=Object.entries(tokens(mix)).map(([k,v])=>'--'+k+':'+v).join(';')
 const border=l.program?playbill.crown(l.program):''
 const title=(a.edition?inkPress.imprint(a.edition,idx):diagrams.band(mix))+border+`<div class="proofTitle">${e(p.title)}</div><div class="proofDeck">${e(p.subtitle)}</div>`+border
 const heading=`<div class="pHead"><span>${l.drawer?'Collection &nbsp; / &nbsp; Register':({w:'Explore &nbsp; / &nbsp; Index',m:'9:41',p:'Field edition',d:'● ● ● &nbsp; / &nbsp; Library'})[medium]}</span><b>${rs.length?pad(idx):'0'} / ${rs.length}</b></div>`
 const lead=proofLead(mix,medium,idx,rs,scenario)
 const mounted=l.drawer&&medium!=='p'
 let rows=mounted?nightRegister.rack(rs,idx,mix,scenario):`<div class="rows" aria-label="Entry index">${html(rs,([name,meta,note,obj],i)=>{
  let active=i===idx
  let inner=`${!l.drawer&&(k==='drawer'||k==='blocks'||k==='strips')?specimenArt(i,mix,obj,'mini',[name,meta].filter(Boolean).join(' · '),scenario):''}<span class="num">${k==='shell'?'&gt; ':''}${l.drawer?nightRegister.code(i):pad(i)}</span><span class="rName">${e(name)}</span><span class="rMeta">${e(meta||'Details pending')}</span>`
  if(medium==='p'&&l.key==='map'&&rs.length<=12)inner+='<span class="paper-ref">'+transitReference(scenario)+pad(i+1)+'</span>'
  return medium==='p'?`<div class="entry ${active?'selected':''}">${inner}</div>`:btn('entry',inner,'entry '+(active?'selected':''),i,'','aria-pressed="'+active+'"')
 })}</div>`
 if(!mounted&&rs.length>12){
  const nav=medium==='p'?'':`<div class="registerNav">${btn('entry','First','registerFirst',0,'First record')}<span>${rs.length} records</span>${btn('entry','Last','registerLast',rs.length-1,'Last record')}</div>`
  rows='<div class="registerIndex">'+nav+rows+'</div>'
 }
 const section=l.key==='map'&&scenario==='Your content'&&rs.length<=12?'§ ':''
 const page=(s,n)=>`<div class="page">${s}<div class="folio">${e(p.title)} &nbsp; · &nbsp; ${section}${n}</div></div>`
 let body=medium==='p'?page(heading+title+rows,'01')+page('<div class="pHead">Selected entry &nbsp; / &nbsp; '+pad(idx)+'</div>'+lead,rs.length<=12?pad(idx+1):'02'):heading+title+'<div class="pBody">'+(mounted||medium==='d'&&['folio','route','console','shell','plate','drawer'].includes(k)?rows+lead:lead+rows)+'</div>'+(medium==='m'?btn('entry','Next entry '+icon('arrow'),'pNext',rs.length?(idx+1)%rs.length:0,'Next entry',rs.length?'':'disabled'):'')
 return `<div class="viewport m-${medium}"><div class="proof k-${k} layout-${l.key} t-${t.key} s-${skin(a)} material-${a.key}${a.edition?' inkEditionProof':''}${l.program?' foldedProof':''}${l.drawer?' drawerProof':''}"${l.drawer?' data-lining="'+l.drawer.lining.toLowerCase()+'"':''} style="${vars}${l.drawer?';--nearby:'+l.drawer.amount/100:''}">${body}</div></div>`
}
function mixDescription(mix){
 const [t,a,l,c]=mix.map(mixItem)
 const material=a.image?c?'Use the archive surface. The independent palette controls color.':`Sample the ${a.technique} palette from ${a.name}. Keep the image credit with it.`:`Use ${a.materials.join(', ')}. ${materialNote(a)}`
 const rules=[t.type,material,l.key==='map'?
  'Let reading order set the route. Label up to six stops at once and ring the current one. This ring marks the reading position. The ring in the network example marks a transfer. Keep every number in the index. On paper, point to the next leaf or use a continuous register for long lists.':
  l.drawer||l.program||l.art.vector||l.look?l.rule:arrangements[l.layout][0]]
 if(c)rules.push(parts.colorReading(c.key)||'Use the independent palette in place of the material colors. Keep original images and any fixed details intact.')
 return rules
}
function materialNote(g){
 if(diagrams.notes[g.key])return diagrams.notes[g.key]
 if(g.materialNote)return g.materialNote
 return ({walnut:'Let warm wood enclose black metal and use amber only on the active key.',velvet:'Light the identification slip against deep green velvet. Use a thin brass rail.',machine:'Bevel the edge of each bank and keep the label on a flat, matte inset.',stock:'Use the tooth of the stock in the printed area. Keep small text sharply registered.',crt:'Use thin scan lines around the readout. Give live type a solid field.',draft:'Reduce the ruling to a faint grid behind the white marks.',cement:'Cut heavy slab edges around a quiet, flat reading surface.',shiny:'Restrict reflections to the outer edge of the display surface.',dots:'Overlap two screens to get a third ink color. Keep tiny labels on one plate.',plain:'Let the leading image carry the texture and keep text fields solid.'})[skin(g)]
}
function brief(mix,m=S.medium,draft){
 const l=mixItem(mix[2])
 const p=draft?.p||project(),scenario=draft?.scenario||S.case,z=tokens(mix),all=uniq(mix.map(mixItem)),rules=mixDescription(mix)
 const source=all.flatMap(g=>g.image?[`- ${g.name}, ${g.artist||g.place}, ${g.date}. Cleveland Museum of Art, ${g.credit}, ${g.accession} (CC0). ${g.url}`]:g.refs.map(r=>'- '+r.name+' · '+r.url+(g.art.vector||g.recipeStudy&&r===g.refs[0]?'\n  '+r.note:'')))
 const reading=all.flatMap(g=>LIBRARY.briefReading?.[g.key.split('~')[0]]||[])
 const further=uniq(reading.map(r=>'- '+[r.title,r.creator,r.institution,r.date,r.url].join(' · ')))
 return [
 '# '+p.title+' · '+mediumNames[m],p.subtitle,draft?.notes??S.custom.brief,
 '## Direction',all.length===1?l.name+'\n'+l.rule:'Original combination. Resolve conflicts by letting structure control order, typography control hierarchy and material control surface treatment.',
 ...rules.map((r,i)=>'- '+parts.label(i,mix)+' from '+allName(mix[i])+' - '+r),
 '## Build for '+mediumNames[m],m==='p'&&(l.drawer||p.records.length>12)?'Print a continuous register with repeated headings and stable record numbers.':surfaceNotes[m],media[m].rule,
 m==='p'?'Check each record number and test a grayscale print.':l.key==='map'?'Let readers pick a stop by name, move with arrow keys and jump to either end with Home and End.':arrangements[l.layout][1],
 '## Starting values',`Paper ${z.paper} · ink ${z.ink} · accent ${z.accent} · on accent ${z.marked} · secondary ${z.secondary}. Body contrast ${contrast(z.paper,z.ink).toFixed(1)}:1. Recheck against textures and states.`,
 'Display '+({Georgia:'Georgia',Caveat:'Caveat',DM:'DM Sans',Grenze:'Grenze Gotisch',Space:'Space Grotesk',DMMono:'DM Mono',Barlow:'Barlow Condensed',Bodoni:'Bodoni Moda'})[z.display]?.toString()+' / reading '+(z.reading==='DM'?'DM Sans':'Georgia'),
 '## Preserve the supplied copy',...p.records.map((r,i)=>(l.drawer?nightRegister.code(i):pad(i))+' · '+r.slice(0,3).join(' · ')),
 scenario==='Museum register'?'Work metadata and images from Cleveland Museum of Art (CC0).\n'+specimens.map(w=>w.name+' · '+w.url).join('\n'):scenario!=='Your content'?'The example program is fictional. Replace it with approved project content.':'',
 ...all.filter(g=>g.look).map(g=>'## Look closely · '+g.name+'\n'+g.look+'\n'+g.rule+'\n'+item(g.art.work).name+' · '+item(g.art.work).date+' · Cleveland Museum of Art (CC0)'),
 '## Proof it',l.exercise,...all.filter(g=>g.caution).map(g=>g.caution),m==='m'?'Can someone enlarge the text, read the selected record and return to the list?':media[m].test,
 'Test a very long title, an unavailable date and the empty state. Keep all names and credits intact.',
 '## Reference paths',...uniq(source),
 parts.textile(mix[3])&&parts.record(mix)[3].credit,
 further.length?'## Further reading · links only':'',...further,
 'These are design interpretations. Treat generated illustrations as studies. Verify reuse terms for any outside asset.'
 ].filter(Boolean).join('\n\n')
}
const allName=key=>mixItem(key).name
function controls(isCompare=false){
 return `<div class="toolbar"><div class="seg media">${html(Object.keys(mediumNames),m=>btn('medium',icon(mediumIcons[m])+mediumNames[m],S.medium===m?'on':'',m,'','aria-pressed="'+(S.medium===m)+'"'))}</div><div class="line"><select id="scenario" aria-label="Content">${options(opt(Object.keys(cases)),S.case)}</select>${btn('edit',icon('edit')+' Edit content','outline')}</div></div>`
}
const mixName=m=>uniq(m).map(allName).join(' × ')
const starter=[['news','synth','map'],getMix('cabinet'),['mag','riso','wood'],['term','cyano','radar']]
function mixer(){
 if(parts.missing(S.mix))return parts.recovery()
 return `<div class="title"><h1>Style mixer</h1><div class="line">${parts.history()}${btn('load',icon('dice')+' Try a recipe','outline')}${btn('saveMix',icon('book')+' Save mix','black')}</div></div>
 ${controls()}${parts.dock()}<div class="desk"><div class="stage">${ib('expand','expand','Enlarge preview','mix','expand')}<div id="working">${proof(S.mix)}</div><div class="previewNote">${S.medium==='p'?(project().records.length>12?'Export the working HTML and print a register with repeating headings.':S.mix[2]==='map'&&S.case==='Your content'?'Section numbers stay with the entries when text flows across pages.':'Facing pages · printed cross-references'):S.mix[2]==='map'?'Choose a stop · arrow keys move along the line · Home and End jump to the terminals':arrangements[mixItem(S.mix[2]).layout][1]}</div></div>
 <aside>${parts.editor()}
 <div class="line actions">${btn('brief',icon('copy')+' Get design brief','black grow','mix')}${btn('export','Export '+icon('download'),'outline','mix')}</div>
 ${S.mix[2]==='map'&&project().records.length?btn('ticket','<svg width="25" height="34" viewBox="0 0 25 34" aria-hidden="true"><path d="M2 1H23V22Q18 25 23 28V33H2V28Q7 25 2 22Z" fill="currentColor"/><path d="M7 6V12L12 17H19M6 25H19" stroke="var(--paper)" stroke-width="2" fill="none"/><circle cx="12" cy="17" r="4" fill="var(--hot)"/></svg><span>Make a route ticket<small>Print a bookmark or save an SVG</small></span>'+icon('arrow'),'ticketLink'):''}
 <div class="partShare">${btn('recipeCard',icon('out')+(cutaway.supports(S.mix)?' Take the mix apart':' View & share recipe card'),'text')}<small>Shares ingredients only</small></div>
 <div class="matter">${html(mixDescription(S.mix),(s,i)=>'<h3>'+parts.label(i)+'</h3><p>'+e(s)+'</p>')}<h3>${mediumNames[S.medium]}</h3><p>${surfaceNotes[S.medium]}</p></div>
 </aside></div>`
}
function comparison(){
 const list=S.compare.length?S.compare:['swiss-style','cabinet','map']
 return `<div class="title"><h1>Compare</h1>${btn('choose',icon('plus')+' Choose styles','black')}</div>
 ${!S.compare.length?'<p class="intro">A sample comparison. Choose up to three styles, then select a record to follow it across all three.</p>':''}
 ${S.saved.some(k=>item(k)?.art)?'<div class="line compareSaved">'+route('saved',icon('back')+' Choose from Saved','text')+'</div>':''}
 ${controls(true)}
 <div class="comparison" style="--n:${list.length}">${html(list,(key,i)=>{
 const g=item(key)
 return `<article><div class="between"><select class="swap" aria-label="Direction ${i+1}" data-old="${key}">${options(guides.filter(d=>!list.includes(d.key)||d===g).map(d=>[d.key,d.name]),key)}</select>${ib('expand','expand','Enlarge '+g.name,key)}${S.compare.length?ib('compare','close','Remove '+g.name,key):''}</div><div class="stage" data-proof="${key}">${proof(getMix(key))}</div><h3>${layoutNames[g.layout]}</h3><p>${e(g.rule)}</p><p>${e(g.type)}</p><div class="line">${btn('remix','Remix '+icon('arrow'),'outline',key)}${btn('brief','Get brief','text',key)}</div></article>`
 })}</div>`
}
