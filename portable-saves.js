"use strict"
// Local JSON only. Read public keys from a legacy collection, never render its embedded records.
const portableSaves=(()=>{
 const format='forma-backup',version=1,limit=8*1024*1024
 // Version 1 remains the default. Only opted-in pins require version 2.
 const shelf=parts.shelf
 const fields=['title','subtitle','list','brief']
 const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x)
 const shape=(x,keys)=>object(x)&&Object.keys(x).every(k=>keys.includes(k))
 const text=(x,n)=>typeof x==='string'&&x.length<=n
 const list=(x,n)=>Array.isArray(x)&&x.length<=n
 const key=x=>text(x,128)&&/^[a-z0-9][a-z0-9~-]*$/.test(x)
 const hasText=x=>fields.some(k=>x?.[k])
 const projectOK=x=>shape(x,fields)&&fields.every(k=>text(x[k],2*1024*1024))
 const prefsOK=x=>shape(x,['small','medium','infinite'])&&typeof x.infinite==='boolean'&&typeof x.small==='boolean'&&text(x.medium,1)&&Object.hasOwn(mediumNames,x.medium)
 const describe=x=>(x.small?'Small':'Large')+' thumbnails · '+mediumNames[x.medium]+' · '+(x.infinite?'Infinite scroll':'Show more')
 class Problem extends Error{}
 function check(ok,message='This file has invalid data. Choose a complete backup or collection file.'){
  if(!ok)throw new Problem(message)
 }
 function decode(data){
  check(object(data))
  const legacy=!Object.hasOwn(data,'format')&&!Object.hasOwn(data,'version')
  if(legacy)check(shape(data,['saved','mixes','sourceKeys','locks']),'Choose a backup or collection file. A project file cannot restore Saved.')
  else{
   const withPins=data.version===2&&Object.hasOwn(data,'shelf')
   check(data.format===format&&(data.version===version||withPins),'This backup format or version is unsupported. Open it in the edition that created it.')
   check(shape(data,['format','version','saved','mixes','locks','preferences','searches','project',...(withPins?['shelf']:[])]))
   if(withPins)check(shelf.validPins(data.shelf)&&Object.keys(data.shelf).length>0)
   if('preferences' in data)check(prefsOK(data.preferences))
   if('project' in data)check(projectOK(data.project)&&data.project.title.trim())
   if('searches' in data)check(list(data.searches,250)&&data.searches.every(v=>
    shape(v,['name','params'])&&text(v.name,60)&&v.name.trim()&&text(v.params,8192)))
  }
  check(list(data.saved,12000)&&list(data.mixes,1000))
  const record=r=>r===null?'':typeof r==='string'?r:r?.key
  const saved=legacy?data.saved.map(record):data.saved
  check(saved.every((v,i)=>key(v)||legacy&&data.saved[i]===null))
  const mixes=legacy&&'sourceKeys' in data?data.sourceKeys:data.mixes
  check(list(mixes,1000)&&mixes.length===data.mixes.length)
  const sources=mixes.map((m,i)=>{
   check(list(m,4)&&m.length>=3)
   if(!legacy){check(m.every(key));return m}
   const row=data.mixes[i]
   check(Array.isArray(row)&&row.length===m.length)
   const ids='sourceKeys' in data?m:m.map(record)
   check(ids.every((id,j)=>row[j]===null?(id===''||key(id)):key(id)&&(record(row[j])===id||record(row[j])===id.split('~')[0])))
   return ids
  })
  const locks=legacy&&!('locks' in data)?sources.map(m=>m.map(()=>false)):data.locks
  check(list(locks,1000)&&locks.length===sources.length&&locks.every((row,i)=>
   Array.isArray(row)&&row.length===sources[i].length&&row.every(v=>typeof v==='boolean')))
  return {legacy,version:data.version,shelf:data.shelf,saved,mixes:sources,locks,preferences:data.preferences,searches:data.searches||[],project:data.project}
 }
 let filters
 async function options(){
  if(typeof library==='undefined'){
   if(!filters)filters=new Promise(resolve=>{
    const script=document.createElement('script')
    script.src='directory.js?v=25'
    script.onload=()=>resolve(true)
    script.onerror=()=>{script.remove();filters=null;resolve(false)}
    document.head.appendChild(script)
   })
   await filters
  }
  check(typeof library!=='undefined'&&library.searchOptions,'Cannot check saved filters. Keep directory.js with this copy of the library and try again.')
  return library.searchOptions
 }
 // Invalid filter values could silently broaden a search. Skip the entire search instead.
 function validSearch(raw,catalog){
  try{decodeURIComponent(raw)}catch{return false}
  const {sourceNames,groups,sorts,choices,guideFacets,workFacets,universal}=catalog
  const params=new URLSearchParams(raw),set=params.get('set')
  if(!Object.hasOwn(sourceNames,set))return false
  const facets=set==='guides'?guideFacets:set==='works'?workFacets:universal
  const picture=id=>!!item(id)&&!item(id).group
  const picks=params.get('picks')?.split(',')||[]
  const checks={
   set:()=>true,q:t=>text(t,160),omit:t=>text(t,120),group:t=>Object.hasOwn(groups,t),sort:t=>Object.hasOwn(sorts,t),
   near:t=>/^#[a-f0-9]{6}$/i.test(t),focus:picture,seed:t=>/^\d{1,5}$/.test(t),
   picks:()=>params.get('five')==='1'&&picks.length<=5&&picks.every(picture)&&uniq(picks).length===picks.length,
   held:t=>t.split(',').length<=5&&t.split(',').every(id=>picks.includes(id))
  }
  for(const k of ['saved','unseen','allMoods','five'])checks[k]=v=>v==='1'
  const seen=new Set()
  for(const [k,v] of params){
   if(/[\u0000-\u001f]/.test(v))return false
   if(facets.includes(k)){if(!choices[k].includes(v))return false}
   else if(seen.has(k)||!Object.hasOwn(checks,k)||!checks[k](v))return false
   seen.add(k)
  }
  return true
 }
 async function read(file){
  check(/\.json$/i.test(file.name)&&['','application/json','text/json','text/plain'].includes(file.type),'Choose a JSON file ending in .json.')
  check(file.size>0&&file.size<=limit,'Choose a nonempty file up to 8 MiB.')
  let data
  try{data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer()))}
  catch{throw new Problem('Could not read this JSON file. Choose a complete UTF-8 download.')}
  const entry=decode(data)
  if(entry.saved.some(research.isTerm))check(await research.load(),'Cannot check index entries. Keep terms.js with this copy of the library and try again.')
  if(entry.searches.length)entry.catalog=await options()
  return entry
 }
 const mixName=m=>m.map(id=>mixItem(id)?.name||id||'Missing source').join(' / ')
 function plan(data){
  const saved=[],mixes=[],locks=[],searches=[],skipped=[]
  const seen=new Set(S.saved),known=new Map(S.mixes.map((m,i)=>[m.join('|'),S.mixLocks[i]]))
  const names=new Map((S.searches||[]).map(v=>[v.name,v.params]))
  for(const id of data.saved){
   if(!item(id))skipped.push('Unavailable item · '+(id||'Missing record'))
   else if(seen.has(id))skipped.push('Already saved · '+item(id).name)
   else{seen.add(id);saved.push(id)}
  }
  data.mixes.forEach((m,i)=>{
   const id=m.join('|'),prior=known.get(id),row=data.locks[i]
   if(parts.missing(m))skipped.push('Missing or incompatible source · '+m.join(' / '))
   else if(prior)skipped.push((row.some((v,j)=>v!==prior[j])?'Kept earlier locks':'Duplicate mix')+' · '+mixName(m))
   else{known.set(id,row);mixes.push(m);locks.push(row)}
  })
  for(const v of data.searches){
   if(!validSearch(v.params,data.catalog))skipped.push('Unsupported search filters · '+v.name)
   else if(names.has(v.name))skipped.push((names.get(v.name)===v.params?'Duplicate search':'Search name in use')+' · '+v.name)
   else{names.set(v.name,v.params);searches.push(v)}
  }
  const pins={}
  if(data.shelf){
   check(shelf.readable(),'This browser has an unfamiliar shelf format. Try a fresh profile.')
   for(const [role,id] of Object.entries(data.shelf)){
    const g=shelf.guide(id),existing=shelf.pins()[role]
    if(!g)skipped.push('Unavailable guide · '+shelf.names[role]+' · '+id)
    else if(existing)skipped.push((existing===id?'Already pinned':'Kept local pin')+' · '+shelf.names[role]+' · '+g.name)
    else pins[role]=id
   }
  }
  let {preferences,project}=data
  if(project&&hasText(S.custom)){project=null;skipped.push('Kept your existing project text')}
  if(preferences&&preferences.small===S.small&&preferences.medium===S.medium&&preferences.infinite===(S.infinite===true)){
   preferences=null
  }
  return {saved,mixes,locks,searches,skipped,preferences,project,shelf:Object.keys(pins).length?pins:null}
 }

 // A restore changes one storage key, then mirrors that change into this tab.
 // Keep the exact previous bytes in memory only while the result dialog is open.
 const stateKey='forma.v1'
 const stale='Saved changed in this or another tab. Back up this tab before reloading and reviewing the file again.'
 const blocked='Only this visit can be backed up. Keep your file and try restoring again with browser storage available.'
 function snapshot(){
  check(!storageUnreadable&&!visitOnly,blocked)
  let raw
  try{raw=localStorage.getItem(stateKey)}catch{throw new Problem(blocked)}
  check(raw===storedCollection,stale)
  check((raw===null||object(JSON.parse(raw)))&&(!('searches' in S)||Array.isArray(S.searches))&&
   (!('custom' in S)||shape(S.custom,fields)),'This browser has an unfamiliar Saved format. Keep your files and try a fresh profile.')
  return {raw,state:JSON.stringify(S)}
 }
 function write(before,raw){
  const current=snapshot()
  check(before.raw===current.raw&&before.state===current.state,stale)
  try{
   if(raw===null)localStorage.removeItem(stateKey)
   else localStorage.setItem(stateKey,raw)
  }catch{throw new Problem('The browser could not write these changes. Check storage permissions and available space.')}
  storedCollection=raw
 }
 function refresh(){
  draw()
  restoring=$('[data-act="portable"]',content)
 }
 function merge(data,choices,before){
  const next={}
  if(data.saved.length)next.saved=S.saved.concat(data.saved)
  if(data.mixes.length){
   next.mixes=S.mixes.concat(data.mixes)
   next.mixLocks=S.mixLocks.concat(data.locks)
  }
  if(choices.searches)next.searches=(S.searches||[]).concat(choices.searches)
  if(choices.shelf)next.shelf={...shelf.pins(),...choices.shelf}
  if(choices.project)next.custom=choices.project
  if(choices.preferences)Object.assign(next,choices.preferences)
  check(Object.keys(next).length,'Choose something to restore.')
  const old={...S},raw=JSON.stringify({...old,...next})
  write(before,raw)
  Object.assign(S,next)
  const after={raw,state:JSON.stringify(S)}
  refresh()
  const result=panel('Restored to Saved',`<h3>${summary(data,choices)}</h3>
   <p>New items follow your existing collection. Your previous copy is held in this tab only until you close this dialog.</p>
   ${choices.project?'<p>Open Mixer and choose Your content to see the project text.</p>':''}
   ${choices.searches?'<p>Find searches under Saved searches in the library views.</p>':''}
   <div class="portableActions"><button class="black" data-act="close">Done</button>
   <button class="outline" id="undoRestore">Undo restore</button></div>`)
  $('#undoRestore',result).onclick=()=>{
   try{write(after,before.raw)}
   catch(err){return report(result,err,'Restore is still in place.')}
   for(const k of Object.keys(next)){
    if(Object.hasOwn(old,k))S[k]=old[k]
    else delete S[k]
   }
   refresh()
   panel('Restore undone','<p>The previous collection is back in this browser.</p><button class="black" data-act="close">Done</button>')
  }
 }
 const count=(n,single,many=single+'s')=>number(n)+' '+(n===1?single:many)
 function summary(data,choices){
  return [count(data.saved.length,'item'),count(data.mixes.length,'mix','mixes'),
   choices.searches&&count(choices.searches.length,'search','searches'),
   choices.shelf&&count(Object.keys(choices.shelf).length,'shelf pin'),
   choices.preferences&&'display settings',choices.project&&'project text'].filter(Boolean).join(' · ')
 }
 function panel(title,body){
  show(title,'<section class="portablePanel">'+body+'<p role="alert"></p></section>','portable')
  const el=$('.portablePanel',modal)
  // Release sensitive previews and the temporary undo snapshot on dismissal.
  modal.addEventListener('close',()=>{if(!modal.open)el.remove()},{once:true})
  return el
 }
 function report(el,err,message='Nothing changed.'){
  const warning=$('[role="alert"]',el)
  if(message==='Nothing changed.'&&$('.portableRead',el))$('.portableRead',el).after(warning)
  warning.textContent=(err instanceof Problem?err.message:'The file could not be processed.')+' '+message
  warning.scrollIntoView({block:'nearest'})
 }
 function detail(title,rows){
  return rows.length?`<details><summary>${e(title)}</summary><ul>${html(rows,row=>'<li><bdi>'+e(row)+'</bdi></li>')}</ul></details>`:''
 }
 function included(data){
  const items=data.saved.map(id=>item(id)?.name||id)
  const mixes=data.mixes.map((m,i)=>{
   const locked=data.locks[i].map((v,j)=>v?parts.label(j,m):'').filter(Boolean)
   return mixName(m)+(locked.length?' · Locked · '+locked.join(', '):' · No locks')
  })
  return detail(count(items.length,'saved item'),items)+detail(count(mixes.length,'mix','mixes')+' with lock settings',mixes)
 }
 function extras(data,importing){
  const {preferences,project,searches}=data
  const options=[]
  if(preferences)options.push(`<label><input type="checkbox" name="preferences" ${importing?'':'checked'}>
   <span>Display settings<small>${importing?'Change '+e(describe(S))+' to ':''}${e(describe(preferences))}</small></span></label>`)
  if(data.shelf)options.push(`<label><input type="checkbox" name="shelf"><span>Ingredient shelf
   <small>${e(Object.entries(data.shelf).map(([role,id])=>shelf.names[role]+' · '+shelf.guide(id).name).join(' / '))}</small>
   <small>${importing?'Fill empty slots only.':'Creates a version 2 backup. Restore in an edition with a shelf.'}
   Only guide keys travel. The library looks up the credits locally.</small></span></label>`)
  if(project)options.push(`<label><input type="checkbox" name="project"><span>Project text
   <small>Includes your title, subtitle, records and brief. These can be private.</small></span></label>
   <details class="portablePrivate"><summary>Inspect project text</summary>${html(fields,(k,i)=>'<h4>'+['Title','Subtitle','Records','Brief'][i]+'</h4><pre>'+e(project[k]||'Empty')+'</pre>')}</details>`)
  if(searches.length)options.push(`<details><summary>Choose searches (${searches.length})</summary>
   <p>Names and typed filters can reveal private information. Choose each search to include.</p>
   ${html(searches,(v,i)=>`<label><input type="checkbox" name="search" value="${i}"><span><bdi>${e(v.name)}</bdi>
   <small><bdi>${e([...new URLSearchParams(v.params)].map(pair=>pair.join(' = ')).join(' · '))}</bdi></small></span></label>`)}</details>`)
  return options.length?'<section class="portableOptions"><h3>Optional</h3>'+options.join('')+'</section>':''
 }
 function selection(data,el){
  const choices={}
  const searches=$$('input[name="search"]:checked',el).map(box=>data.searches[+box.value])
  if(searches.length)choices.searches=searches
  if($('input[name="preferences"]:checked',el))choices.preferences=data.preferences
  if($('input[name="shelf"]:checked',el))choices.shelf=data.shelf
  if($('input[name="project"]:checked',el))choices.project=data.project
  return choices
 }
 function update(el,data){
  const choices=selection(data,el)
  const available=!!(data.saved.length||data.mixes.length||Object.keys(choices).length)
  $('[role="status"]',el).textContent=available?summary(data,choices):'Nothing selected'
  $('[data-confirm]',el).disabled=!available
 }
 function preview(file,entry){
  const before=snapshot(),data=plan(entry)
  const empty=!data.saved.length&&!data.mixes.length&&!data.searches.length&&!data.preferences&&!data.project&&!data.shelf
  const el=panel('Review restore',`<small><bdi>${e(file.name)}</bdi> · ${entry.legacy?'Collection JSON · only keys and locks':'Backup · version '+entry.version}</small>
   <h3>${empty?'Nothing new to restore':'Add to this browser'}</h3>
   <p>Keep local order and locks. Skip duplicates and unavailable sources.${entry.project&&!data.project?' Your existing project text stays in place.':''}</p>
   ${included(data)}
   ${data.skipped.length?'<div class="portableSkipped">'+detail('Skipping '+data.skipped.length+' · See why',data.skipped)+'</div>':''}
   ${entry.preferences&&!data.preferences?'<p>Display settings already match.</p>':''}
   ${extras(data,true)}
   <p>Undo is available until you close the result.</p>
   <div class="portableActions"><button class="black" data-confirm>Restore selection</button>
   <button class="outline" data-act="close">Cancel</button><small role="status"></small></div>`)
  el.onchange=()=>update(el,data)
  update(el,data)
  $('[data-confirm]',el).onclick=()=>{
   try{merge(data,selection(data,el),before)}
   catch(err){report(el,err)}
  }
 }
 function save(data,el){
  try{
   const file={format,version,saved:data.saved,mixes:data.mixes,locks:data.locks,...selection(data,el)}
   if(file.shelf)file.version=2
   decode(file)
   const encoded=JSON.stringify(file,null,2)
   check(new Blob([encoded]).size<=limit,'The backup exceeds 8 MiB. Leave out optional text or searches and try again.')
   download('design-style-library-backup.json',encoded,'application/json')
   $('[role="alert"]',el).textContent=''
   $('[role="status"]',el).textContent='Download requested. Check your downloads before leaving.'
  }catch(err){report(el,err,'No file downloaded.')}
 }
 function open(){
  const data={saved:S.saved,mixes:S.mixes,locks:S.mixLocks,preferences:{small:S.small,medium:S.medium,infinite:S.infinite===true},
   searches:Array.isArray(S.searches)?S.searches:[]}
  const available=Object.entries(shelf.pins()).filter(([,key])=>shelf.guide(key))
  if(available.length)data.shelf=Object.fromEntries(available)
  if(hasText(S.custom))data.project=Object.fromEntries(fields.map(k=>[k,S.custom[k]??'']))
  const el=panel('Back up or restore',`<section class="portableRead">
   <div><h3>Restore from file</h3><p>Review a backup or collection file here before making changes. JSON up to 8 MiB.</p></div>
   <input id="backupFile" type="file" accept=".json,application/json" hidden>
   <button id="chooseBackup" class="outline">Choose file</button></section>
   ${visitOnly?'<p class="portableBlocked">'+blocked+'</p>':''}
   <h3>Save a backup</h3>
   <p>Includes all saved items and mixes. Anyone with the file can read it.</p>
   ${included(data)}
   ${extras(data,false)}
   ${!shelf.readable()||available.length!==Object.keys(shelf.pins()).length?'<p class="portableBlocked">Unavailable or unreadable shelf pins stay out of this file.</p>':''}
   <p>Leaves out history, photos, Compare, the current Mixer setup, studio drafts and unsaved edits. Artwork stays in the library.</p>
   <div class="portableActions"><button data-confirm class="black">${icon('download')}Download backup</button>
   <small role="status"></small></div>`)
  el.onchange=event=>{if(event.target.type==='checkbox')update(el,data)}
  update(el,data)
  $('[data-confirm]',el).onclick=()=>save(data,el)
  const fileInput=$('#backupFile',el),choose=$('#chooseBackup',el)
  choose.disabled=visitOnly
  choose.onclick=()=>fileInput.click()
  fileInput.onchange=async()=>{
   const file=fileInput.files[0]
   if(!file||choose.disabled)return
   fileInput.value=''
   choose.disabled=true
   choose.textContent='Reading…'
   try{
    const entry=await read(file)
    if(modal.open&&el.isConnected)preview(file,entry)
   }catch(err){if(modal.open&&el.isConnected)report(el,err)}
   finally{choose.disabled=visitOnly;choose.textContent='Choose file'}
  }
 }
 return {open}
})()
