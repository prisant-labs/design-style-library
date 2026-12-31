"use strict"
// The small reverse index travels with the pictures. Fetch the full Getty notes
// only on first use. The same relative path works on disk and online.
const research=(()=>{
 const {count,edition,links}=LIBRARY.researchIndex
 const fields={technique:'Technique',title:'Title',culture:'Place or period'}
 const sources={technique:'technique',title:'name',culture:'place'}
 const isTerm=k=>/^aat-\d{9}$/.test(k)
 const picks=LIBRARY.researchIndex.picks
 const featured=picks.map(k=>links[k].key)
 let state='idle',field='',pending
 function refresh(){
  if(page==='index')showTerms()
  if(page==='saved'&&S.saved.some(isTerm))draw()
  const key=modal.open&&$('.loadingTerm [data-wait-key]')?.dataset.waitKey
  if(key)showDetail(key)
 }
 function valid(entries){
  return Array.isArray(entries)&&entries.length===count&&new Set(entries.map(t=>t?.key)).size===count&&entries.every(t=>
   isTerm(t?.key)&&t.name&&Array.isArray(t.path)&&t.description&&t.url&&t.group&&
   (!t.example||links[t.example.work]?.key===t.key&&links[t.example.work].field===t.example.field))
 }
 function load(){
  if(state==='loading'||state==='ready')return pending
  state='loading'
  let finish
  pending=new Promise(resolve=>{finish=resolve})
  const script=document.createElement('script')
  script.src='terms.js?v='+edition
  script.onerror=()=>{
   script.remove()
   state='failed'
   finish(false)
   refresh()
  }
  script.onload=()=>{
   const data=window.FORMA_TERMS
   if(data?.edition!==edition||!valid(data.entries))return script.onerror()
   dictionary.push(...data.entries)
   for(const t of dictionary)byKey.set(t.key,t)
   state='ready'
   finish(true)
   refresh()
  }
  document.head.appendChild(script)
  return pending
 }
 function wait(){
  if(state==='idle')load()
  return '<div class="wordWait" role="status">'+(state==='failed'
   ?'<p>Couldn’t open the design index. Check your connection or keep terms.js beside the other local files.</p>'+btn('retryTerms','Try again','outline')
   :'<p>Opening '+number(count)+' index entries…</p>')+'</div>'
 }
 function deferDetail(key){
  current=null
  const message=state==='ready'?'<p>This entry is unavailable.</p>'+route('index','Browse the index','outline'):wait()
  show('Design index','<div data-wait-key="'+e(key)+'">'+message+'</div>','loadingTerm')
 }
 function read(dest){
  const [,mode,id]=dest.split('/')
  illustrated=mode==='pictures'
  field=illustrated&&Object.hasOwn(fields,id)?id:''
  limit=32
  return 'index'+(illustrated?'/pictures'+(field?'/'+field:''):'')
 }
 function sync(id=''){
  const target=read(illustrated?'index/pictures/'+id:'index')
  if(location.hash!=='#'+target)history.replaceState({},'','#'+target)
 }
 const label=t=>t.name.split(' (')[0]
 function resultsForQuery(){
  let arr=queryCollection(dictionary,q).filter(t=>(!refGroup||t.group===refGroup)&&(!illustrated||t.example))
  if(illustrated&&!fmt(q)){
   const order=t=>featured.includes(t.key)?featured.indexOf(t.key):featured.length
   arr.sort((a,b)=>order(a)-order(b))
  }
  return arr
 }
 const subset=arr=>field?arr.filter(t=>t.example?.field===field):arr
 const matches=()=>subset(resultsForQuery())
 function shelf(){
  const n=Object.keys(links).length
  return `<section class="wordShelf"><div class="between"><h2>Words in pictures</h2>${route('index/pictures','See all '+n+' '+icon('arrow'),'text')}</div>
   <div class="wordStrip">${html(picks,key=>{
    const t=links[key]
    return btn('detail','<span class="art"><img loading="lazy" src="assets/index/'+key+'.webp" alt="'+e(item(key).name)+'"></span><strong>'+e(label(t))+'</strong>','wordPick',t.key,t.name)
   })}</div></section>`
 }
 function suggest(text){
  const s=fmt(text)
  if(s.length<3)return ''
  const key=Object.keys(links).find(k=>fmt(label(links[k]))===s)
  if(!key)return ''
  const w=item(key),t=links[key]
  return btn('detail',artView(w)+'<span><small>From the picture index · '+e(t.name)+'</small><strong>'+e(w.name)+'</strong></span>'+icon('arrow'),'wordHint',t.key)
 }
 function card(t){
  const w=item(t.example.work)
  return `<article class="wordCard">
  ${btn('detail',artView(w),'cover',t.key,'Explore '+t.name+' with '+w.name)}
  <div class="meta"><div>${btn('detail',e(t.name),'name',t.key)}
  <small>${e(t.group)} · ${e(w.date)}</small></div>${saveButton(t.key)}</div></article>`
 }
 function filters(arr){
  return `<section class="wordFilters"><h2>Words in pictures</h2>
   <p>Follow a word into the Cleveland Museum of Art collection. Choose where it appears in the record.</p>
   <div class="line" role="group" aria-label="Where the word appears">${html([['','All'],...Object.entries(fields)],([id,name])=>{
    const n=id?arr.filter(t=>t.example.field===id).length:arr.length
    return btn('wordField',name+' <span>'+n+'</span>',field===id?'black':'outline',id,'','aria-pressed="'+(field===id)+'"')
   })}</div></section>`
 }
 function render(){
  const dice=$('[data-act="randomTerm"]')
  const strip=$('.wordShelf')
  if(illustrated||q||refGroup)strip?.remove()
  else if(!strip)$('#indexRows').insertAdjacentHTML('beforebegin',shelf())
  dice.disabled=true
  if(state!=='ready'){queue=[];$('#indexRows').innerHTML=wait();return}
  const pool=resultsForQuery(),arr=subset(pool)
  dice.disabled=!arr.length
  queue=arr.slice(0,limit)
  const preview=illustrated?filters(pool):''
  const results=illustrated?'<div class="wordGrid">'+html(queue,card)+'</div>':html(queue,termRow)
  $('#indexRows').innerHTML=preview+`<div class="between wordCount"><p role="status">${number(arr.length)} ${arr.length===1?'entry':'entries'}</p>${q||refGroup||illustrated?btn('reset','Reset','text'):''}</div>`+
   (arr.length?results:'<div class="empty">No matching terms. '+btn('reset','Browse all terms','outline')+'</div>')
  const host=$('#indexRows')
  const first=$(illustrated?'.wordGrid':'.term',host)
  addPages(host,first,arr,rows=>{
   if(illustrated)first.insertAdjacentHTML('beforeend',html(rows,card))
   else $('.flowEnd',host).insertAdjacentHTML('beforebegin',html(rows,termRow))
  })
 }
 function workLink(w){
  const t=links[w.key]
  if(!t)return ''
  return btn('detail','<span><small>Design index · '+fields[t.field]+'</small><strong>'+e(t.name)+'</strong></span>'+icon('arrow'),'wordLink',t.key)
 }
 // Preserve the museum's exact spelling, hyphens and singulars in the excerpt.
 function mark(t,value){
  const raw=label(t).toLowerCase().replaceAll('-',' '),text=value.toLowerCase().replaceAll('-',' ')
  const word=text.includes(raw)?raw:raw.replace(/s$/,'')
  const i=text.indexOf(word)
  return i===-1?e(value):e(value.slice(0,i))+'<mark>'+e(value.slice(i,i+word.length))+'</mark>'+e(value.slice(i+word.length))
 }
 function note(t){
  const text=t.name+'\n'+t.description+'\nGetty AAT (CC0) · '+t.url
  if(!t.example)return text
  const w=item(t.example.work),f=t.example.field
  return [text,'','Research lead · shared wording in the museum record',
   w.name+' · '+w.date,fields[f]+' · '+w[sources[f]],
   'Cleveland Museum of Art · '+w.accession+' · CC0 · '+w.url,w.credit].join('\n')
 }
 function detail(t,related,records,extra){
  const k=t.key
  const note=`<small>${e([t.group,...t.path].join(' / '))}</small><p>${e(t.description)}</p>${external(t.url,'Getty AAT · full record (CC0)')}`
  const tools=`${related.length?'<h3>Nearby terms</h3><div class="line">'+html(related,v=>btn('detail',e(v.name),'soft',v.key))+'</div>':''}
   <h3>Take a note</h3><div class="line">${btn('copyTerm',icon('copy')+(t.example?' Copy both sources':' Copy with citation'),'outline',k)}${btn('useTerm','Add to project brief','black',k)}</div>`
  if(!t.example){
   const results=records.length?'<h3>Matching museum records</h3>'+grid(records):''
   return show(t.name,'<div class="reading">'+note+results+tools+'</div>','',extra)
  }
  const w=item(t.example.work),f=t.example.field
  show(t.name,`<div class="detail reading wordDetail"><div>
   ${btn('detail',artView(w)+'<strong>'+e(w.name)+'</strong>','studyFull',w.key)}
   <p>${e(w.date)} · ${external(w.url,'Cleveland Museum of Art · CC0')}</p>
   <div class="line">${btn('detail',icon('focus')+' Inspect work','outline',w.key)}${btn('borrow','Use palette','black',w.key)}</div></div>
   <div>${note}<div class="wordSource"><small>Museum record · ${fields[f]}</small>
   <p>${mark(t,w[sources[f]])}</p><small>Shared wording is a research lead. The museum and Getty catalog these records separately.</small></div>
   ${tools}</div></div>`,'wide',extra)
 }
 const actions={
  retryTerms:()=>{load();refresh()},
  wordField:id=>{sync(id);render();$('[data-act="wordField"][aria-pressed="true"]').focus({preventScroll:true})},
  randomTerm:()=>{const t=sample(matches());if(t)showDetail(t.key)}
 }
 return {load,isTerm,suggest,wait,deferDetail,read,sync,matches,render,workLink,note,detail,actions}
})()
