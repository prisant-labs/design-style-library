/* Build small guide covers and a GitHub-native visual directory. Optional Sharp dependency. */
const check=process.argv.includes('--check')
const covers=!check&&!process.argv.includes('--markdown')
const sharp=covers?require('sharp'):null
const fs=require('node:fs')
const vesselShape=require('../vessel-shape.js')
const guides=require('../catalog/guides.json')
const pairs=new Map(require('../catalog/pairs.json').flatMap(p=>[[p.key,p.key],[p.other,p.key]]))
const works=new Map(require('../catalog/objects.json').map(w=>[w.key,w]))
const base='https://projects.prisantlabs.com/design-style-library/'
const labels={w:'Web',d:'Desktop',m:'Mobile',p:'Print'}
const slug=s=>s.toLowerCase().replace(/[&,]/g,'').replaceAll(' ','-')
// Keep the full height of each photograph. A facing profile drawing shows
// what to look for even at thumbnail size. Source and drawing share a record.
async function vesselCover(g,w){
 const radius=vesselShape.curve(g.vessel.profile)
 const points=Array.from({length:101},(_,i)=>[i*10,radius(i*10)])
 const scale=Math.min(.265,91/Math.max(...points.map(p=>p[1])))
 const y=t=>Math.round(187+(500-t)*scale)
 const side=sign=>points.map(([t,r])=>[Math.round(110+sign*r*scale),y(t)].join(' '))
 const path=side(1).concat(side(-1).reverse()).join('L')
 const [paper,ink,accent]=g.palette
 const lines=g.vessel.stations.map(t=>'<path d="M22 '+y(t)+'h176" stroke="'+accent+'" stroke-dasharray="5 4"/>').join('')
 const drawing='<svg xmlns="http://www.w3.org/2000/svg" width="220" height="374"><rect width="220" height="374" fill="'+paper+'"/><path fill="'+ink+'" d="M'+path+'Z"/>'+lines+'<path d="M110 24V350" stroke="'+accent+'"/></svg>'
 const img=await sharp(w.image).resize(340,374,{fit:'contain',background:'#302f2d'}).png().toBuffer()
 return sharp({create:{width:560,height:374,channels:3,background:paper}}).composite([{input:Buffer.from(drawing),left:0,top:0},{input:img,left:220,top:0}])
}
async function build(){
 if(covers)fs.mkdirSync('assets/covers',{recursive:true})
 const picks=require('../catalog/index-picks.json'),links=require('../catalog/connections.json')
 if(covers)fs.mkdirSync('assets/index',{recursive:true})
 for(const [key,position] of Object.entries(picks)){
  const w=works.get(links[key].work),dest='assets/index/'+w.key+'.webp'
  if(covers&&!process.argv.includes('--vessels')&&(!process.argv.includes('--missing')||!fs.existsSync(dest))){
   await sharp(w.image).resize(384,292,{fit:'cover',position}).webp({quality:81}).toFile(dest)
  }else if(!fs.existsSync(dest))throw Error('Missing index cover '+dest)
 }
 const sorted=guides.slice().sort((a,b)=>a.name.localeCompare(b.name,'en'))
 const families=[...new Set(guides.map(g=>g.family))].sort()
 const count=kind=>guides.filter(g=>g.art[kind]).length
 const lines=["<a name=\"forma-visual-directory\"></a>",'','# Design Style Library visual directory','Browse all '+guides.length+' guides right here on GitHub. Select a picture to see a larger view on GitHub. Select the title to open the interactive guide.','','[Directory]('+base+'directory.html) · [Atlas]('+base+'#atlas) · [Moodboard]('+base+'wall.html) · [Catalog]('+base+'catalog.html) · [Download the whole library for offline use](https://codeload.github.com/prisant-labs/design-style-library/zip/refs/heads/main)','',count('sheet')+' concepts use AI illustrations. '+count('vector')+' original vector studies include editable SVGs. The '+count('work')+' museum studies use open-access works from the Cleveland Museum of Art. Museum links point to the original records. Era labels are visual cues.','',families.map(f=>'['+f+'](#'+slug(f)+')').join(' · ')]
 for(const family of families){
  lines.push('','## '+family,'','| Preview | Style and qualities | What to try |','|---|---|---|')
  for(const g of sorted.filter(g=>g.family===family)){
   const art=g.art,w=works.get(art.work),dest='assets/covers/'+g.key+'.webp'
   let picture
   const render=covers&&(!process.argv.includes('--vessels')||g.vessel)&&(!process.argv.includes('--missing')||!fs.existsSync(dest))
   if(render&&w)picture=g.vessel?await vesselCover(g,w):sharp(w.image)
   else if(render&&art.sheet){
    picture=sharp(art.sheet)
    const {width,height}=await picture.metadata(),i=art.panel-1
    const seam=art.sheet.endsWith('/7.webp')?.475:art.sheet.endsWith('/12.webp')?.489:.5
    const top=i<2?0:Math.round(seam*height),bottom=i<2?Math.round(seam*height):height
    const half=Math.floor(width/2)
    picture=picture.extract({left:i%2*half+5,top:top+5,width:half-10,height:bottom-top-10})
   }
   if(picture)await picture.resize(560,374,{fit:'cover'}).webp({quality:85}).toFile(dest)
   else if(!fs.existsSync(dest))throw new Error('Missing guide cover '+dest)
   const link=(w?'[Museum record]('+w.url+')':art.sheet?'AI study':art.vector?'[Editable SVG](../'+art.vector+')':'Code-drawn motif')+(g.values?' · [Value studio]('+base+'#values/'+g.key+')':'')+(g.vessel?' · [Vessel studio]('+base+'#vessel/'+g.key+')':'')+(g.printRoom?' · [Print Room]('+base+'#print-room/'+g.key+')':'')+(pairs.has(g.key)?' · [Look twice]('+base+'#pair/'+pairs.get(g.key)+')':'')
   const alt=(art.sheet?art.alt:g.name).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;').replaceAll('|','&#124;')
   lines.push('| [<img src="../'+dest+'" alt="'+alt+'" width="260">](../'+(w?w.image:art.vector||dest)+') | **['+g.name+']('+base+'#style/'+g.key+')**<br>'+g.era+' · '+g.moods.join(', ')+'<br>'+g.best.map(k=>labels[k]).join(' / ')+'<br>'+link+' | '+g.rule+' |')
  }
  lines.push('','[Back to the top](#design-style-library-visual-directory)')
 }
 const file='catalog/gallery.md', markdown=lines.join('\n')+'\n'
 if(check){
  if(fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n')!==markdown)throw Error('Stale gallery. Run node tools/gallery.cjs --markdown')
 }else fs.writeFileSync(file,markdown)
}
build().catch(e=>{console.error(e);process.exitCode=1})
