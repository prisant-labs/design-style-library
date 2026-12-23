/* Local color discovery. No network request, persisted data or editing. */
icons.picture='<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m4 17 5-4 3 2 5-6 4 5"/>'
const filePick=document.createElement('input')
filePick.type='file';filePick.accept='image/png,image/jpeg,image/webp'
function visualSearch(){
 current=null
 show('Find by image',`<label class="dropImage" tabindex="0">${icon('picture')}<strong>Drop or paste a picture here</strong><span>or choose a local file</span></label><p>Match the color, composition or texture of a photograph, screenshot or scan to the collection. The picture stays in this tab and is never saved.</p>`)
 const target=$('.dropImage')
 target.onclick=()=>filePick.click()
 target.onkeydown=ev=>{if(ev.key==='Enter'||ev.key===' ')filePick.click()}
}
filePick.onchange=()=>{if(filePick.files[0])readPicture(filePick.files[0]);filePick.value=''}
document.addEventListener('paste',event=>{
 if(event.target.matches('textarea,input')&&!$('.dropImage'))return
 const file=event.clipboardData?.files[0]
 if(file?.type.startsWith('image/')){event.preventDefault();readPicture(file)}
})
document.addEventListener('dragover',event=>{if(event.dataTransfer.types.includes('Files'))event.preventDefault()})
document.addEventListener('drop',event=>{
 if(!event.dataTransfer.files.length)return
 event.preventDefault();readPicture(event.dataTransfer.files[0])
})
function colorSpace(c){
 const [r,g,b]=rgb(c).map(x=>x<11?x/3294.6:((x/255+.055)/1.055)**2.4)
 const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b)
 const m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b)
 const s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b)
 return [.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s]
}
function nearestColors(colors,collection){
 const ds=paletteDistances(colors,collection)
 return collection.slice().sort((a,b)=>ds.get(a)-ds.get(b))
}
function paletteDistances(colors,collection){
 const distance=(a,b)=>Math.hypot(.68*(a[0]-b[0]),a[1]-b[1],a[2]-b[2])
 const measure=(a,b)=>a.reduce((t,c)=>t+Math.min(...b.map(x=>distance(c,x))),0)/a.length
 const src=colors.map(colorSpace)
 return new Map(collection.map(g=>{let p=(g.colors||g.palette).map(colorSpace);return [g,measure(src,p)+measure(p,src)]}))
}
async function readPicture(file){
 current=null
 if(!['image/png','image/jpeg','image/webp'].includes(file.type)){toast('Choose a PNG, JPEG or WebP picture');return}
 let bitmap
 try{bitmap=await createImageBitmap(file)}catch{toast('Could not read that picture');return}
 const cv=document.createElement('canvas')
 const size=108
 cv.width=size;cv.height=size
 const ctx=cv.getContext('2d',{willReadFrequently:true})
 ctx.drawImage(bitmap,0,0,size,size);bitmap.close()
 let pixels=ctx.getImageData(0,0,size,size).data,buckets=new Map()
 for(let j=0;j<pixels.length;j+=4){
  if(pixels[j+3]<160)continue
  const key=(pixels[j]>>5)*64+(pixels[j+1]>>5)*8+(pixels[j+2]>>5)
  let a=buckets.get(key)||[0,0,0,0]
  for(let k=0;k<3;k++)a[k]+=pixels[j+k]
  a[3]++;buckets.set(key,a)
 }
 let sorted=[...buckets.values()].sort((a,b)=>b[3]-a[3])
 let colors=[]
 for(let [r,g,b,n] of sorted){
  const color='#'+[r,g,b].map(c=>Math.round(c/n).toString(16).padStart(2,'0')).join('')
  if(colors.every(h=>Math.hypot(...rgb(h).map((v,i)=>v-rgb(color)[i]))>64))colors.push(color)
  if(colors.length===6)break
 }
 if(!colors.length){toast('That picture is transparent. Try another.');return}
 const input={colors,metrics:measureImage(pixels)}
 show('Your picture, through the collection',`<div class="seed"><img class="sourcePic" alt="Your local reference"><div>${palette(colors)}<small>Analyzed on this device · click a swatch to copy</small></div></div>
 <div class="seg lenses" id="picModes">${html(Object.entries(lensNames).slice(0,4),([k,name])=>btn("findLens",name,"",k))}</div><div id="picResults"></div>`,'wide echoes')
 function find(k){
  const best=list=>scoreImages(input,list,k).slice(0,6).map(x=>x.g)
  const g=best(guides),w=best(works)
  queue=[...g,...w]
  $$('#picModes button').forEach(b=>b.classList.toggle('on',b.dataset.id===k))
  $('#picResults').innerHTML='<p>'+lensNotes[k]+'</p><h3>Style guides</h3>'+grid(g)+'<h3>Museum works</h3>'+grid(w)
 }
 $('#picModes').onclick=ev=>{const b=ev.target.closest('button');if(b)find(b.dataset.id)}
 find('balance')
 const src=URL.createObjectURL(file)
 const img=$('.sourcePic');img.onload=img.onerror=()=>URL.revokeObjectURL(src);img.src=src
}
