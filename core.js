"use strict"
const siteName='Design Style Library'
const {guides,works,media}=LIBRARY
const dictionary=[]
const byKey=new Map([...guides,...works].map(v=>[v.key,v]))
const item=id=>byKey.get(id)
const $=(s,scope=document)=>scope.querySelector(s)
const $$=(s,scope=document)=>Array.from(scope.querySelectorAll(s))
const e=esc, cap=s=>s.slice(0,1).toUpperCase()+s.slice(1)
const html=(a,f)=>a.map(f).join('')
const uniq=a=>[...new Set(a)]
const number=n=>n.toLocaleString('en-US')
const shuffle=a=>{let b=[...a];for(let i=b.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[b[j],b[i]]=[b[i],b[j]]}return b}
const sample=a=>a[Math.floor(Math.random()*a.length)]
const icons={
 search:'<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
 book:'<path d="M5 21V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17l-7-4.4Z"/>',
 compare:'<rect x="2" y="4" width="8" height="16" rx="1.5"/><rect x="14" y="4" width="8" height="16" rx="1.5"/>',
 shuffle:'<path d="M3 6h2c5 0 8 12 13 12h3m-4-4 4 4-4 4M3 18h2q2 0 4-3m6-7q1-2 4-2h2m-4-4 4 4-4 4"/>',
 arrow:'<path d="M4 12h16m-7-7 7 7-7 7"/>', back:'<path d="M20 12H4m7-7-7 7 7 7"/>', out:'<path d="M5 19 19 5M6 5h13v13"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>', check:'<path d="m4 12 5 5L20 6"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
 compact:Array.from({length:9},(_,i)=>'<rect x="'+(3+i%3*7)+'" y="'+(3+Math.floor(i/3)*7)+'" width="4" height="4" rx=".6"/>').join(''),
 down:'<path d="m6 9 6 6 6-6"/>',filters:'<path d="M3 7h4m4 0h10M3 17h10m4 0h4"/><circle cx="9" cy="7" r="2.2"/><circle cx="15" cy="17" r="2.2"/>',
 dice:'<g transform="rotate(-14,12,12)"><rect x="3" y="3" width="18" height="18" rx="4"/><path stroke-width="3" d="M8 8h.01M16 16h.01M8 16h.01M16 8h.01M12 12h.01"/></g>',
 plus:'<path d="M5 12h14M12 5v14"/>',copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M5 16a2 2 0 0 1-2-2V5q0-2 2-2h9q2 0 2 2"/>',
 lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
 unlock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0"/>',
 edit:'<path d="m4 16-1 5 5-1L21 7l-4-4Z M14 6l4 4"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
 expand:'<path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"/>',
 mix:'<circle cx="9" cy="12" r="7"/><circle cx="15" cy="12" r="7"/>',
 website:'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 9h20"/>',
 mobile:'<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
 desktop:'<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8m-4 0v-4"/>',
 pdf:'<path d="M6 2h8l5 5v15H6zM14 2v6h5M9 13h7m-7 4h5"/>',
 trail:'<circle cx="5" cy="18" r="2.5"/><circle cx="19" cy="6" r="2.5"/><path d="M8 18h9a3 3 0 0 0 0-6H7a3 3 0 0 1 0-6h9"/>'
}
const icon=(key,fill=false)=>'<svg class="ic" viewBox="0 0 24 24" fill="'+(fill?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[key]+'</svg>'
const btn=(act,txt,cls='',id='',label='',extra='')=>`<button data-act="${act}" data-id="${e(id)}" class="${cls}" ${label?'title="'+e(label)+'" aria-label="'+e(label)+'"':''} ${extra}>${txt}</button>`
const ib=(act,key,label,id='',cls='',fill=false)=>btn(act,icon(key,fill),'ib '+cls,id,label)
const route=(r,label,cls='')=>`<a class="${cls}" href="#${r}">${label}</a>`
const external=(url,name)=>`<a href="${e(url)}" target="_blank" rel="noreferrer">${e(name)} ${icon('out')}</a>`
const options=(arr,selected)=>html(arr,([value,label])=>`<option value="${e(value)}" ${value===selected?'selected':''}>${e(label)}</option>`)
const opt=a=>a.map(i=>[i,cap(i)])
const fmt=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}\p{M}]+/gu,' ').trim()
const chips=s=>`<span class="tag">${e(s)}</span>`
const tags=g=>[...g.moods,...g.materials,g.era,['','airy','balanced','dense'][g.density]]
const presets={
 cabinet:'I want a desktop app that feels like a natural history museum after hours. Quiet, a little uncanny, extremely information-dense. No neon.',
 fusion:'I love the typography of this newspaper, the materials of an old synthesizer and the organization of a transit map. What would that become as a mobile app and a printed field guide?'
}
const groupNames={guides:'Style guides',works:'Museum works',index:'Design index'}
const aliases={calm:'quiet',peaceful:'quiet',soft:'quiet',silence:'quiet',spooky:'uncanny',strange:'uncanny',eerie:'uncanny',weird:'uncanny',moody:'dark',night:'dark',nocturnal:'dark',black:'dark',nature:'organic',botanical:'organic',natural:'organic',futurism:'futuristic',sci:'futuristic',nostalgic:'retro',vintage:'retro',nostalgia:'retro',analogue:'analog',loud:'bold',bright:'bold',colorful:'playful',colourful:'playful',whimsical:'playful',fun:'playful',joyful:'playful',joy:'playful',dream:'dreamy',ethereal:'dreamy',complex:'dense',detailed:'dense',packed:'dense',busy:'dense',maximal:'dense',sparse:'airy',minimalist:'minimal',machine:'industrial',mechanical:'industrial',brushed:'metal',metallic:'metal',newspapers:'newspaper',synthesizers:'synthesizer',wooden:'wood',classy:'elegant',stark:'severe',fancy:'ornate',historic:'archival',historical:'archival',handmade:'tactile',scifi:'futuristic',glowing:'neon',glow:'neon',japanese:'japanese'}
const den=['','airy','balanced','dense']
const mediumNames={w:'Website',m:'Mobile app',d:'Desktop app',p:'PDF'}
const mediumIcons={w:'website',m:'mobile',d:'desktop',p:'pdf'}
const vocab=Object.fromEntries(guides.map(g=>[g.key,fmt([g.name,g.family,...g.aliases,...tags(g),...(g.look?[item(g.art.work).place,item(g.art.work).technique]:[]),g.layout,g.font].join(' '))]))
const workText=w=>fmt([w.name,w.place,w.artist,w.technique,w.family,w.date,w.accession].join(' '))
function lexText(v){
 const w=v.example&&item(v.example.work)
 return fmt([v.name,v.group,v.path.join(' '),v.description,w?.name,w?.artist,w?.technique,w?.place].join(' '))
}
const blobs=new Map(works.map(w=>[w.key,workText(w)]))
const words=s=>fmt(s).split(' ').filter(Boolean)
function parse(s){
 const neg=[]
 const q=fmt(s.replace(/(?:\b(?:without|avoid|exclude|no|minus|not)\s+|(?:^|\s)-)([\w-]+)/gi,(_,w)=>{neg.push(...words(w));return ' '}))
 const med=Object.keys(mediumNames).filter((m,i)=>new RegExp('\\b'+['(web|website)','(mobile|phone)','desktop','(pdf|printed|printable)'][i]+'\\b').test(q))
 const skip='a i it the and or of to as in me my on that this something like more is little love into for an extremely feels feel with app want after how at would become what old mobile phone desktop pdf printed website information design style web materials organization typography'.split(' ')
 const terms=uniq(words(q).filter(t=>!skip.includes(t)&&!(t==='mode'&&/^(dark|light) mode$/.test(q))))
 return {q,neg,med,terms}
}
// The same guide and picture fields drive Explore, library searches and facets.
const namedTypes={grotesk:'Grotesque',serif:'Display serif',book:'Book serif',caps:'Capitals',block:'Condensed',hand:'Handwritten',mono:'Monospace',geo:'Geometric',round:'Rounded'}
const swatchName=c=>{
 const [r,g,b]=rgb(c).map(v=>v/255)
 const hi=Math.max(r,g,b),lo=Math.min(r,g,b),v=hi-lo
 if(hi<.17)return 'Black'
 if(v<.09||v/hi<.16)return hi>.82?'White':hi<.33?'Black':'Gray'
 const hue=60*((hi===r?(g-b)/v:hi===g?2+(b-r)/v:4+(r-g)/v)+6)%360
 return hue<15||hue>=345?'Red':hue<47&&hi<.72?'Brown':hue<42?'Orange':hue<70?'Yellow':hue<157?'Green':hue<189?'Teal':hue<255?'Blue':hue<296?'Purple':'Pink'
}
const workedView='directory.html#view?set=guides&Features=Five+examples'
// A guide can have several illustrated uses. Each entry points to a specific
// public picture. Omission means unknown, including other uses of the guide.
const disciplines=Object.keys(LIBRARY.disciplines)
// Use the same choice for linked applications and the full gallery.
const descriptionFirst=new Set(LIBRARY.exampleTextFirst)
const applications=new Map()
for(const [discipline,records] of Object.entries(LIBRARY.disciplines)){
 for(const {key,title,note,example,scene} of records){
  const path=example?'assets/examples/'+key+'/'+example+'.webp':scene?'assets/transfers/'+scene+'.webp':'assets/covers/'+key+'.webp'
  const href='#style/'+key+(example?'/example-'+example:scene?'/'+scene:'')
  if(!applications.has(key))applications.set(key,[])
  applications.get(key).push({discipline,title,note,example,scene,path,href})
 }
}
const disciplineScope='Pilot · '+applications.size+' of '+guides.length+' guides tagged. The other '+(guides.length-applications.size)+' are unclassified and may also fit.'
function searchFields(g){
 const [light,contrast,,amount]=measured(g)?.texture||[150,40,0,15]
 const map={Hue:uniq(inks(g).map(swatchName)),Light:[light<105?'Dark':light>175?'Light':'Midtone'],Contrast:[contrast<42?'Low':contrast>=72?'High':'Medium'],Detail:[amount<12?'Sparse':amount<27?'Moderate':'Intricate'],Source:[g.image?'Museum original':g.look?'Object study':'Illustrated concept']}
 if(!g.image){
  map.Discipline=(applications.get(g.key)||[]).map(a=>a.discipline)
  Object.assign(map,{Features:[profiles.example(g)?'3D examples':'',LIBRARY.examples?.[g.key]?'Five examples':'',g.values?'Value studio':'',g.vessel?'Vessel studio':'',g.art.vector?'Editable SVG':'',g.layers?'Open layers':'',g.printRoom?'Print Room':'',g.poster?'Poster Bench':'',g.lesson?'Interactive study':'',pairs.find(g.key)?'Look twice':'',pairs.find(g.key)?.diagram?'Structure diagram':''].filter(Boolean),Medium:g.best.map(m=>mediumNames[m]),Mood:g.moods.map(cap),Density:[cap(den[g.density])],Era:[g.era],Family:[g.family],Type:[namedTypes[g.font]],Material:g.materials.map(cap),Composition:[layoutNames[g.layout]]})
 }
 return map
}
let guideIndex
function guideRecord(g){
 const facets=searchFields(g)
 const fields=words([vocab[g.key],...Object.values(facets).flat()].join(' '))
 return {g,fields,facets,bank:fields.concat(words(g.look||'')),name:fmt(g.name),labels:g.aliases.map(fmt),list:tags(g)}
}
// Only offer a nearby spelling. Applying it is always a separate action.
function nearTitle(a,b){
 if(a.length<4||Math.abs(a.length-b.length)>1)return false
 if(a.length>b.length)[a,b]=[b,a]
 let i=0
 while(i<a.length&&a[i]===b[i])i++
 if(a.length!==b.length)return a.slice(i)===b.slice(i+1)
 return a.slice(i+1)===b.slice(i+1)||
  (a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2))
}
function guideSearch(text,filters={}){
 guideIndex??=guides.map(guideRecord)
 const {q:clean,neg,med,terms}=parse(text)
 const excluded=neg.concat(filters.Exclude?words(filters.Exclude):[])
 // A project term must occur in catalog fields. A description of the
 // interiors of two shapes does not make a study an interiors guide.
 const project=toolbox.projectFor(clean)
 const wanted=(project||(!med.length&&!terms.length))?words(clean):terms
 const matches=[],related=[],corrections=[]
 const test=Object.entries(filters).filter(([k,v])=>v&&k!=='Exclude')
 const compare=(a,b)=>b.score-a.score
 for(const {g,name,bank,fields,facets,labels,list} of guideIndex){
  if(excluded.some(t=>bank.includes(t)||bank.includes(aliases[t])))continue
  if(!test.every(([k,v])=>{
   if(k==='Discipline'||k==='Features')return facets[k].includes(v)
   return k==='Medium'?g.best.includes(v):k==='Family'?g.family===v:list.includes(v)
  }))continue
  const exact=!!clean&&name===clean,alias=!!clean&&labels.includes(clean)
  if(!exact&&!alias&&med.some(m=>!g.best.includes(m)))continue
  const hits=[],missing=[]
  let score=exact?1000:alias?500:clean&&name.includes(clean)?40:0
  if(exact||alias)hits.push(exact?g.name:g.aliases[labels.indexOf(clean)])
  else if(clean){
   const scope=project?fields:bank
   const nameWords=name.split(' ')
   for(const t of wanted){
    // A short piece such as the final "e" in Ukiyo-e must be a word.
    const key=scope.includes(t)?t:scope.includes(aliases[t])?aliases[t]:t.length>=3&&scope.some(w=>w.startsWith(t))?t:''
    if(!key){missing.push(t);continue}
    hits.push(key)
    score+=nameWords.includes(key)?7:list.includes(key)?5:bank.includes(key)?4:2
   }
  }
  hits.push(...med.map(m=>mediumNames[m]))
  const row={g,score,hits:uniq(hits),exact,alias}
  if(!missing.length)matches.push(row)
  else if(!neg.length&&nearTitle(clean,name))corrections.push(g)
  else if(!project&&missing.length===1&&wanted.length>=3)related.push({...row,missing:missing[0]})
 }
 matches.sort(compare)
 // An exact title gets its own result. Other hits stay out of counts and shortlists.
 if(clean&&guideIndex.some(r=>r.name===clean))related.unshift(...matches.splice(matches[0]?.exact?1:0))
 return {matches,related:related.sort(compare),corrections}
}
const rank=(text,filters)=>guideSearch(text,filters).matches
// A complete museum number includes every digit and, for a part, its suffix.
// Keep the group discoverable if this collection has parts but no parent record.
const accessionKeys=new Map(works.map(w=>[w.accession.toLowerCase(),w.key]))
function accessionMatch(text){
 const number=text.trim().toLowerCase()
 if(!/^\d{4}\.\d+(?:\.[a-z0-9]+)*$/.test(number))return null
 const exact=accessionKeys.get(number)
 if(exact)return g=>g.key===exact
 const prefix=number+'.'
 return g=>!!g.accession&&g.accession.toLowerCase().startsWith(prefix)
}
function queryCollection(arr,q){
 const byNumber=arr!==dictionary&&accessionMatch(q)
 if(byNumber)return arr.filter(byNumber)
 const s=fmt(q)
 if(!s)return arr
 if(arr===dictionary&&arr.length&&!blobs.has(arr[0].key))for(const v of arr)blobs.set(v.key,lexText(v))
 const wt=words(s).filter(t=>t.length>1)
 const found=arr.filter(i=>wt.length?wt.every(t=>blobs.get(i.key).includes(t)):blobs.get(i.key).includes(s))
 // Keep catalog order within each group. Normalize each name just once per search.
 const buckets=[[],[],[],[]]
 for(const g of found){
  const name=fmt(g.name)
  let i=name.includes(s)?2:3
  if(arr===dictionary&&name.startsWith(s))i=fmt(g.name.split(' (')[0])===s?0:1
  buckets[i].push(g)
 }
 return buckets.flat()
}
function distance(a,b){
 return (a.layout!==b.layout)*4+(a.font!==b.font)*2+(bright(a.palette[0])!==bright(b.palette[0]))*1.5+Math.abs(a.density-b.density)+(a.family!==b.family)*2+(a.era!==b.era)-a.moods.filter(t=>b.moods.includes(t)).length-a.materials.filter(t=>b.materials.includes(t)).length
}
function five(origin,hold='',pool=guides){
 const candidates=pool.filter(a=>a!==origin&&(!hold||tags(a).includes(hold)))
 const seen=[origin]
 while(seen.length<5&&candidates.length){
  const objective=g=>Math.min(...seen.map(a=>distance(a,g)))+distance(origin,g)*(seen.length-2)*.29
  const scores=new Map(candidates.map(g=>[g,objective(g)+Math.random()*2]))
  candidates.sort((a,b)=>scores.get(b)-scores.get(a))
  seen.push(candidates.shift())
 }
 return [origin,...seen.slice(1).sort((a,b)=>distance(a,origin)-distance(b,origin))]
}
// Use small individual cover crops in the grid. The inspector keeps the original art.
function thumb(g){
 if(g.image)return artView(g)
 const alt=g.art.alt||(g.art.work?g.name+' · '+g.look:g.name+' illustration')
 return '<span class="art" style="background:'+g.palette[0]+'"><img loading="lazy" decoding="async" src="assets/covers/'+g.key+'.webp" alt="'+e(alt)+'"></span>'
}
function artView(g,cls=''){
 if(g.image)return `<span class="art ${cls}${g.wholeCard?' wholeCard':''}"><img loading="lazy" alt="${e(g.alt||g.name)}" src="${g.image}"></span>`
 const a=g.art
 if(g.vessel||g.values)return '<span class="art '+cls+'" style="background:#302f2d"><img loading="lazy" src="'+item(a.work).image+'" style="object-fit:contain" alt="'+e(g.name+' · '+g.look)+'"></span>'
 if(a.work)return '<span class="art '+cls+'"><img loading="lazy" src="'+item(a.work).image+'" style="object-position:'+a.x+'% '+a.y+'%" alt="'+e(g.name+' · '+g.look)+'"></span>'
 if(a.vector)return '<span class="art '+cls+'"><img loading="lazy" src="'+a.vector+'" alt="'+e(a.alt)+'"></span>'
 if(a.sheet){
  let i=a.panel-1
  return `<span class="art ${cls}" style="background:${g.palette[0]}"><img loading="lazy" alt="${e(a.alt||g.name+' illustration')}" class="sheet p${i} sheet-${a.sheet.split('/').at(-1).split('.')[0]}" src="${a.sheet}"></span>`
 }
 let [B,F,A,D]=g.palette,id=++serial
 let body=art(g.key,B,F,A,D,id)
 return `<span class="art ${cls}" style="background:${B}"><svg aria-label="${e(g.name)} study" role="img" viewBox="-60 0 360 240"><defs><linearGradient id="g${id}"><stop stop-color="${A}"/><stop offset="1" stop-color="${D}"/></linearGradient><linearGradient id="h${id}"><stop stop-color="${F}"/><stop offset="1" stop-color="${A}"/></linearGradient></defs>${body||word('Aa',120,183,172,F,fonts[g.font],500,'middle')}</svg></span>`
}
const colorBands=pal=>'<span class="bands">'+html(pal,c=>'<i style="background:'+c+'"></i>')+'</span>'
const palette=pal=>'<div class="palette">'+html(pal,c=>btn('color','<i style="background:'+c+'"></i>'+c.toUpperCase(),'color',c,'Copy '+c))+'</div>'
let storageUnreadable=false,visitOnly=false,storedCollection=null,storageChanged=false
function stateRead(){
 try{
  storedCollection=localStorage.getItem('forma.v1')
  const data=JSON.parse(storedCollection)||{}
  if(typeof data!=='object'||Array.isArray(data)||['saved','history','mixes','compare'].some(k=>k in data&&!Array.isArray(data[k])))throw new Error('Unreadable collection')
  return data
 }catch{
  // Protect the original when reading storage fails, even if writes still work.
  storageUnreadable=visitOnly=true
  return {}
 }
}
const defaultMix=['news','synth','map']
const freshState=()=>({saved:[],compare:[],mix:defaultMix.slice(),locks:[false,false,false],medium:'m',case:'Field guide',selected:0,custom:{title:'',subtitle:'',list:'',brief:''},mixes:[],small:false,history:[]})
const S={...freshState(),...stateRead()}
// Check for prior changes from other tabs before replacing the full record.
// Reconcile recent views only when everything else still matches our last read.
function recentViews(raw){
 if(!raw)return null
 const peer=JSON.parse(raw),before=JSON.parse(storedCollection)||{}
 if(!peer||typeof peer!=='object'||Array.isArray(peer)||!Array.isArray(peer.history)||
    !peer.history.every(key=>typeof key==='string'))return null
 const other=data=>JSON.stringify({...freshState(),mixLocks:[],...data,history:[]})
 if(other(peer)!==other(before))return null
 const changed=S.history.filter(key=>!before.history?.includes(key))
 return uniq([...changed,...peer.history,...S.history]).slice(0,20)
}
function persist(){
 const limited=visitOnly
 if(!storageUnreadable){
  try{
   const raw=localStorage.getItem('forma.v1')
   storageChanged=raw!==storedCollection
   const history=storageChanged?recentViews(raw):S.history
   if(!history){visitOnly=true;storageNotice();return false}
   storageChanged=false
   const next=JSON.stringify({...S,history})
   localStorage.setItem('forma.v1',next)
   S.history=history
   storedCollection=next
   visitOnly=false
  }
  catch{visitOnly=true}
 }
 if(visitOnly||limited)storageNotice()
 return !visitOnly
}
function saveFeedback(confirmed,temporary){
 toast(visitOnly?temporary+' · This visit only':confirmed)
}
function toast(txt){
 let n=$('#status')
 if(!n)return
 if($('#modal').open)$('#modal').append(n)
 else ($('#pictureSearch[open]')||document.body).append(n)
 n.textContent=txt
 clearTimeout(toast.timer);toast.timer=setTimeout(()=>{n.textContent=''},2400)
}
function download(file,data,type='text/plain'){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([data],{type:type+';charset=utf-8'}));a.download=file;a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
async function copy(t){
 try{await navigator.clipboard.writeText(t);toast('Copied to clipboard')}
 catch{
  let v=document.createElement('textarea');v.value=t;($('#modal').open?$('#modal'):$('#pictureSearch[open]')||document.body).append(v);v.select()
  if(document.execCommand('copy')){v.remove();toast('Copied to clipboard')}else{toast('Use Ctrl + C to copy the selected text')}
 }
}
