/* Build a local, offline contact sheet from the exact public files. */
const fs=require('node:fs')
const path=require('node:path')
const root=path.resolve(__dirname,'..')
const read=name=>JSON.parse(fs.readFileSync(path.join(root,'catalog',name+'.json'),'utf8'))
const sets=read('examples'),guides=new Map(read('guides').map(g=>[g.key,g.name]))
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const roles=['anchor','variation','transfer','miss','repair']
const titles=['Start','Vary','Adapt','Miss','Repair']
let bytes=0
function proof([key,set],index){
 if(!guides.has(key)||!/^[a-z0-9-]+$/.test(key)||set.examples.map(entry=>entry.key).join()!==roles.join())throw Error('Review the keys for '+key)
 const name=escape(guides.get(key))
 const sources=roles.map(role=>'assets/examples/'+key+'/'+role+'.webp')
 const cells=set.examples.map((item,i)=>{
  const size=fs.statSync(path.join(root,sources[i])).size
  bytes+=size
  return `<figure><a href="../../${sources[i]}"><img width="1536" height="1024" loading="lazy" src="../../${sources[i]}" alt="${escape(item.alt)}"></a>
   <figcaption><b>${titles[i]} · ${escape(item.title)}</b>
   <p>${escape(item.caption)}</p><small>Alt text · ${escape(item.alt)}</small>
   <small>${escape(item.credit||set.credit)} · ${escape(item.rights||set.rights)} · ${Math.ceil(size/1024)} KiB</small>
   <a href="../../index.html#style/${key}/example-${item.key}">Open in the library</a></figcaption></figure>`
 }).join('')
 return `<section id="${key}"><h2><span>${index+1}</span> <a href="#${key}">${name}</a></h2>
 <p>${escape(set.rule)}</p><div class="row">${cells}</div>
 <details><summary>Check alignment</summary>
 <label>Miss on left · repair on right <input type="range" min="0" max="100" value="50" aria-label="Near miss visible percentage for ${name}"></label>
 <div class="pair"><img loading="lazy" src="../../${sources[4]}" alt="${escape(set.examples[4].alt)}">
 <img loading="lazy" src="../../${sources[3]}" alt="${escape(set.examples[3].alt)}"></div></details></section>`
}
const rows=Object.entries(sets).map(proof).join('\n')
const page=`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Review example sets · Design Style Library</title>
<style>
*{box-sizing:border-box}
body{background:#faf9f5;color:#211f1a;font:16px/1.48 system-ui;margin:0 auto;padding:0 3vw 60px;max-width:1840px}
a{color:#254989;text-underline-offset:.18em}
h1,h2{letter-spacing:-.04em;line-height:1.1}
header,section{padding:24px 0;border-bottom:1px solid #bfbdb7}
h2 span,small{color:#5c564f}
.row{display:grid;gap:18px;grid-template-columns:repeat(5,minmax(0,1fr))}
figure{margin:0;overflow-wrap:anywhere}
img{display:block;width:100%;height:auto;aspect-ratio:3/2}
small,b{display:block;margin:10px 0}
details{margin-top:1em}
summary,label{cursor:pointer;padding:10px 0;font-weight:650}
label{display:block}
input[type=range],.pair{display:block;width:100%;max-width:940px}
input{accent-color:#b0330e;min-height:30px}
.pair{position:relative}
.pair img+img{position:absolute;inset:0;clip-path:inset(0 calc(100% - var(--cut,50%)) 0 0)}
body:has(#blind:checked) :is(figcaption,h2 a,section>p,details){display:none}
body:has(#blind:checked) .row{grid-template-columns:repeat(5,minmax(0,150px))}
@media(max-width:1000px){.row{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:550px){.row{grid-template-columns:1fr}body:has(#blind:checked) .row{grid-template-columns:repeat(2,minmax(0,150px))}}
</style></head><body><header>
<h1>Review example sets</h1>
<p>${Object.keys(sets).length} guides · ${Object.keys(sets).length*5} pictures · ${(bytes/1e6).toFixed(2)} MB</p>
<p>Start with the thumbnails. Can you tell which decision each set demonstrates? Reveal the notes to check the captions, descriptions and credit. Open a picture for full size.</p>
<label><input id="blind" type="checkbox"> Hide labels and compare thumbnails</label></header>
<main>${rows}</main>
<script>
document.addEventListener('input',event=>{
 if(event.target.type==='range')event.target.closest('details').style.setProperty('--cut',event.target.value+'%')
})
</script></body></html>`
const folder=path.join(root,'_local','verification')
fs.mkdirSync(folder,{recursive:true})
fs.writeFileSync(path.join(folder,'example-review.html'),page)
console.log('Review the offline contact sheet in _local/verification/example-review.html')
