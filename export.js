/* Assemble an independent offline proof with live selection, no library data outside this project. */
function prototypeRuntime(revealRecord,navigateRecord,drawerEvent){
 const root=document.getElementById('view')
 const $=s=>root.querySelector(s)
 const preview=document.getElementById('edition')
 const data=JSON.parse(document.getElementById('project').textContent)
 let selected=data.selected,edition
 function paint(i){
  selected=i
  const model=data.states[preview.value]
  if(edition!==preview.value||!data.register||preview.value==='p')root.innerHTML=model.frame
  edition=preview.value
  if(model.leads[i])$('.lead').outerHTML=model.leads[i]
  $('.pHead b').textContent=(data.count?String(i+1).padStart(2,'0'):'0')+' / '+data.count
  root.querySelectorAll('.entry').forEach((entry,j)=>{
   entry.classList.toggle('selected',i===j)
   entry.setAttribute('aria-pressed',String(i===j))
  })
  if($('.pNext'))$('.pNext').dataset.id=String((i+1)%model.leads.length)
  if(preview.value==='p'&&!data.register){
   const page=$('.page:last-child')
   root.querySelectorAll('.page .pHead')[1].textContent='Selected entry / '+String(i+1).padStart(2,'0')
   const first=$('.page')
   first.querySelector('.pHead b').textContent=data.count+' entries'
   first.querySelectorAll('.entry').forEach((row,j)=>{
    if(row.querySelector('.paper-ref'))return
    const ref=document.createElement('span')
    ref.className='paper-ref';ref.textContent='p. '+String(j+2).padStart(2,'0');row.append(ref)
   })
   page.querySelector('.folio').textContent=data.title+' · '+data.section+String(i+2).padStart(2,'0')
   page.classList.add('screen-detail')
   for(let j=0;j<data.count;j++){
    let p=page.cloneNode(true)
    p.classList.remove('screen-detail');p.classList.add('printonly')
    p.querySelector('.lead').outerHTML=model.leads[j]
    p.querySelector('.pHead').textContent='Entry / '+String(j+1).padStart(2,'0')
    p.querySelector('.folio').textContent=data.title+' · '+data.section+String(j+2).padStart(2,'0')
    page.parentNode.append(p)
   }
   if(data.field)root.querySelectorAll('.page:not(.screen-detail)').forEach((pg,n)=>{
     const block=document.createElement('div')
     block.className='fieldpad'
     block.innerHTML=n?'<b>Field notes</b><div></div>':'<b>On the river path</b><p>Six stops from the garden to the marsh. Follow the numbered line. At each stop, sketch one detail you could recognize on the way back.</p><small>Fictional trail · Illustrations are interpretive</small>'
     pg.insertBefore(block,pg.querySelector('.folio'))
   })
  }
  revealRecord(root)
  root.querySelectorAll('[data-photo]').forEach(n=>{if(!n.hasAttribute('src'))n.src=data.images[n.dataset.photo]})
 }
 root.onclick=ev=>{
  const b=ev.target.closest('[data-act=entry]')
  if(b&&data.count){
   const kind=recordTarget(b),onLine=!!b.closest('.routeStrip')
   if($('.drawerRack')){
    $('.drawerFind').value=''
    $('.drawerResults').replaceChildren()
   }
   paint(Number(b.dataset.id));$(kind)?.focus({preventScroll:true})
   revealRecord(root,!onLine)
  }
 }
 for(const k of ['input','change','keydown','click'])root.addEventListener(k,drawerEvent)
 root.addEventListener('keydown',navigateRecord)
 const saveTicket=document.getElementById('saveTicket')
 if(saveTicket)saveTicket.onclick=async()=>{
  const records=Array.from(root.querySelectorAll('.entry'),row=>[
   row.querySelector('.rName').textContent,row.querySelector('.rMeta').textContent
  ])
  const svg=await routeTicket({title:data.title,records},selected,data.ticket,true,document.querySelector('style').textContent)
  download('design-style-library-ticket.svg',svg,'image/svg+xml')
 }
 preview.onchange=()=>paint(selected)
 document.querySelector('#print').onclick=()=>{preview.value='p';paint(selected);window.print()}
 paint(selected)
}
let pendingKit
function fetchKit(){
 if(!pendingKit)pendingKit=new Promise((resolve,reject)=>{
  let script=document.createElement('script')
  script.onload=()=>resolve(window.FORMA_KIT)
  script.onerror=()=>{pendingKit=null;reject(Error('Rebuild with node build.js to create the export kit.'))}
  script.src='kit.js?v=21'
  document.head.append(script)
 })
 return pendingKit
}
// Print a short direction once. Full titles, credits and source links stay in the interactive file.
function printDirection(mix,scenario){
 const single=new Set(mix).size===1
 const records=parts.record(mix)
 const names=(single?records.slice(0,1):records).map(r=>{
  const g=mixItem(r.key),work=g.image?g:item(g.art.work)
  const source=work?'Cleveland Museum of Art '+work.accession+' · CC0':''
  const reading=r.role==='palette'&&parts.textile(r.key)
  if(reading)return r.label+' · '+reading.name+' · '+source
  const name=g.image?source:r.name+(source?' · '+source:'')
  return single?name:r.label+' from '+name
 })
 if(single&&parts.textile(mix[3]))names.push('Palette · '+parts.textile(mix[3]).name)
 if(scenario==='Museum register')names.push('Works from Cleveland Museum of Art · CC0')
 return siteName+' · '+names.join(' / ')
}
async function exportPrototype(mix,m,sample=null){
 const kit=await fetchKit(),p=sample?.p||project(),scenario=sample?.scenario||S.case
 const requested=sample?.selected??S.selected
 const selected=Number.isInteger(requested)&&requested>=0&&requested<p.records.length?requested:0
 const drawer=mixItem(mix[2]).drawer
 const register=p.records.length>12||!!drawer&&p.records.length>0
 const direction=e(printDirection(mix,scenario))
 const credit='<span class="printDirection">'+direction+'</span>'
 const states={},images={}
 for(let medium of Object.keys(media)){
  let frame,leads=[]
  for(let i=0;i<Math.max(1,p.records.length);i++){
   const fragment=document.createElement('template')
   fragment.innerHTML=i?proofLead(mix,medium,i,p.records,scenario):proof(mix,medium,i,p,scenario)
   let root=fragment.content
   let lead=$('.lead',root)
   const photos=$$('img',root).concat($$('template',root).flatMap(t=>$$('img',t.content)))
   for(let node of photos){
    const path=node.getAttribute('src')
    if(kit.images[path]){images[path]=kit.images[path];node.removeAttribute('src');node.dataset.photo=path;node.loading='eager'}
    else{
     const a=mixItem(parts.paletteKey(mix))
     const colors=a.colors||a.palette
     node.parentElement.outerHTML='<span class="art tokenTile" style="background:linear-gradient(130deg,'+colors.join(',')+')"></span>'
    }
   }
   leads.push(lead.outerHTML)
   if(!i){
    lead.innerHTML=''
    if(!register&&medium==='p')$('.folio',root).insertAdjacentHTML('afterbegin',credit)
    frame=(!register&&medium!=='p'?credit:'')+fragment.innerHTML
   }
  }
  states[medium]={frame,leads}
 }
 // Long indexes have no fixed page count. Print each record once under repeating headings.
 const ink=tokens(mix)
 const printed=register?`<table class="printRegister" style="--display:${ink.display};--reading:${ink.reading};--accent:${ink.accent}">
 <caption class="printDirection">${direction}</caption>
 <colgroup><col style="width:${drawer?21:12}%"><col style="width:${drawer?37:46}%"><col style="width:42%"></colgroup><thead><tr><th colspan="3">${e(p.title)}<small>${e(p.subtitle)} · ${p.records.length} records</small></th></tr>
 <tr><th scope="col">${drawer?'Drawer':'No.'}</th><th scope="col">Record</th><th scope="col">Notes</th></tr></thead>
 <tbody>${html(p.records,([name,meta,note],i)=>'<tr><th scope="row">'+(drawer?nightRegister.code(i):pad(i))+'</th><td><strong>'+e(name)+'</strong><small>'+e(meta||'Details pending')+'</small></td><td>'+e(note||'')+'</td></tr>')}</tbody>
 </table>`:''
 const ticket=mix[2]==='map'&&p.records.length?ink:null
 const section=ticket&&scenario==='Your content'?'§ ':''
 const title=e(p.title),payload=JSON.stringify({states,images,selected,register,ticket,section,field:scenario==='Field guide',title:p.title,count:p.records.length}).replaceAll('<','\\u003c')
 const file=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <title>${title} · Design proof</title>
 <style>${kit.css}
 body{padding:2vw;background:#eeede8}#view,.controls{max-width:1040px;margin:20px auto}.controls{display:flex;align-items:center;gap:12px;flex-wrap:wrap}.controls strong{margin-right:auto}.printonly{display:none!important}
 @media print{body{padding:0;margin:0}.controls{display:none}#view{margin:0}.m-p .proof{display:block;font-size:12pt}.m-p .page,.printonly{display:flex!important;break-after:page;padding:6%;box-shadow:none;min-height:0}.m-p .page:last-child{break-after:auto}.page .visual{max-width:84%;margin:auto}.m-p .page .pHead{break-after:avoid}.m-p .entry{break-inside:avoid}.m-p .folio{margin-top:1em}}
 .paper-ref,.fieldpad,.printDirection{display:none}
 @page{size:A5;margin:0}
 @media print{
 html{scrollbar-gutter:auto}
 .printDirection{display:block;font:8.5pt/1.3 DM,sans-serif;color:#37332e;text-align:left;letter-spacing:normal;text-transform:none;overflow-wrap:anywhere;text-wrap:balance;break-inside:avoid}
 .printRegister caption.printDirection{display:table-caption;padding-bottom:5pt}
 .m-p .page .folio:has(.printDirection){flex-wrap:wrap;gap:3pt 9pt;break-inside:avoid}
 .folio .printDirection{margin-right:auto}
 .m-p .proof{font-size:10.5pt;border:none;outline:0;box-shadow:none}
 .m-p .page,.printonly{min-height:calc(100vh - 1px);padding:7.2% 7.5% 6%;background:#f6efdd;color:#2c2721;border-inline:2.5mm solid #824c2e;border-block:none!important}
 .m-p .page.screen-detail{display:none!important}
 .m-p .proofTitle{font-size:30pt}
 .m-p .proofDeck{font-size:10pt;margin:1.1em 0 2.3em}
 .m-p .page .pHead{color:#2c2721;font-size:9.5pt;margin:0 0 1.55em}
 .m-p .page .visual{width:83%;max-width:83%;color:var(--ink);margin-inline:auto}
 .m-p .page .proofTitle,.m-p .page .folio{border-color:#824c2e}
 .m-p .page .caption{margin:1.1em 0 .3em;padding:.3em 1em}
 .m-p .page .caption strong{font-size:21pt}
 .m-p .page .caption p{font-size:11pt;line-height:1.5}
 .m-p .page .lead{margin-bottom:0}
 .m-p .page .folio{margin-top:auto;font-size:9pt}
 .m-p .page .entry{color:#2c2721!important;background:transparent!important;box-shadow:none!important;padding:1.05em 0 1.05em .3em;gap:1em;border-top:1px solid #824c2e55}
 .m-p .page .rMeta{font-size:8.5pt}
 .m-p .page .selected .rName{text-decoration:none}
 .m-p .proof:not(.k-route) .page .entry:after{display:none}
 .m-p .k-route .page .entry{border-top:0}
 .m-p .k-route .page .entry:before,.m-p .k-route .page .entry:after{background:#824c2e}
 .m-p .layout-map .routeStrip,.m-p .layout-map .onward{--paper:#f6efdd;--ink:#2c2721;--accent:#824c2e;--marked:#f6efdd;--rule:#824c2e}
 .m-p .layout-map .lineMap{font-size:8pt;height:9.8em}
 .m-p .layout-map .printonly .pHead{display:none}
 .m-p .layout-map .printonly .visual{width:68%}
 .m-p .layout-map .printonly .caption{margin:.65em 0 0;padding-block:.12em}
 .m-p .layout-map .printonly .caption p{margin-bottom:.2em}
 .m-p .layout-map .printonly .onward{margin-top:.7em;padding:.65em 0 .2em}
 .m-p .layout-map .printonly .folio{padding-top:.5em}
 .m-p .layout-map .page:has(.entry:nth-child(8)) .entry{padding-block:.37em;font-size:9.5pt;line-height:1.22;gap:.72em}
 .m-p .layout-map .page:has(.entry:nth-child(8)) :is(.rName,.rMeta){display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
 .m-p .layout-map .printonly:has(.art img) .caption strong{font-size:16pt;line-height:1.1}
 .m-p .layout-map .printonly:has(.art img) .caption p{font-size:10pt;line-height:1.35}
 .m-p .page .num{background:#28251e!important;color:#f6efdd!important;outline:1px solid #824c2e}
 .paper-ref{display:inline;white-space:nowrap;font:8pt DMMono;color:#814326}
 .fieldpad{display:block;margin:.8em 0 .4em;padding-top:.65em;border-top:2px solid #83441e}
 .fieldpad b{font:9pt DMMono;text-transform:uppercase;letter-spacing:.1em}
 .fieldpad small{font-size:8pt;color:#6d5344}
 .fieldpad div{height:12vh;background:repeating-linear-gradient(180deg,transparent 0 calc(4vh - 1px),#6a625c50 calc(4vh - 1px) 4vh)}
 }
 .printRegister{display:none}
 @page ledger{size:A5;margin:12mm 10mm 14mm}
 @media print{
 body:has(.printRegister) #view{display:none}
 .printRegister{display:table;page:ledger;table-layout:fixed;width:100%;border-collapse:collapse;color:#191916;font:10pt/1.3 var(--reading),sans-serif;text-align:left;overflow-wrap:anywhere}
 .printRegister thead{display:table-header-group;break-inside:avoid}
 .printRegister thead tr:first-child th{font:700 16pt/1.1 var(--display),sans-serif;border-top:5pt solid var(--accent);padding:7pt 0}
 .printRegister thead tr:last-child th{border-block:1pt solid;font:9pt DMMono,monospace}
 .printRegister tr{break-inside:avoid;page-break-inside:avoid}
 .printRegister td,.printRegister th{padding:6pt 5pt 6pt 0;vertical-align:top;border-bottom:.5pt solid #918c83}
 .printRegister tbody th{font:9pt DMMono,monospace}
 .projectCredits{align-items:stretch;gap:12px;line-height:1.4}
 .projectCredits>div{flex:1 1 210px;padding:14px;border-top:1px solid #c4c2b8;overflow-wrap:anywhere}
 .projectCredits a{color:inherit;text-decoration:underline;display:inline;font:inherit}
 .printRegister small{display:block;color:#373735;font:8.5pt/1.4 DMMono,monospace;margin-top:3pt}
 .printRegister thead tr:last-child th:first-child{width:12%}
 .printRegister td:last-child{padding-right:0}
 }
 </style><body>${printed}<div class="controls"><strong>${title}</strong><select id="edition" aria-label="Medium">${options(Object.entries(mediumNames),m)}</select>${ticket?'<button class="outline" id="saveTicket">Save route ticket SVG</button>':''}<button class="outline" id="print">${register?'Print register':'Print full guide'}</button></div>
 <div id="view"></div>${parts.credits(mix)}<div class="controls">${e(mixName(mix))} · ${siteName} study · ${scenario==='Museum register'?'Cleveland Museum of Art · CC0':scenario==='Your content'?'Sample artwork replaced by a palette study':'Illustrative artwork'}</div>
 <script id="project" type="application/json">${payload}</script><script>${ticket?routeTicket.toString()+'\n'+download.toString()+'\n':''}${recordTarget.toString()}\n${syncDrawer.toString()}\n(${prototypeRuntime.toString()})(${revealRecord.toString()},${navigateRecord.toString()},${drawerEvent.toString()});</script></body></html>`
 download('design-style-library-prototype.html',file,'text/html')
}
