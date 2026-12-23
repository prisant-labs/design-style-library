/* Build the thumbnail sheet and the two coordinates used in each Atlas view.
   Rebuilding needs Sharp. A clean checkout can verify the exact inputs without it. */
const fs=require('node:fs')
const {createHash}=require('node:crypto')
const guides=require('../catalog/guides.json')
const keys=guides.map(g=>g.key)
const columns=15,rows=Math.ceil(keys.length/columns),width=150,height=100
const image='assets/atlas.webp',data='atlas-data.js'
const digest=bytes=>createHash('sha256').update(bytes).digest('hex')
const covers=keys.map(k=>{
 if(!/^[a-z0-9-]+$/.test(k))throw Error('Invalid cover key')
 return fs.readFileSync('assets/covers/'+k+'.webp')
})
const inputs=digest(JSON.stringify([keys,covers.map(digest),fs.readFileSync(__filename,'utf8').replaceAll('\r','')]))
const serialize=(signal,art)=>'const ATLAS_DATA='+JSON.stringify({inputs,art:digest(art),columns,rows,signal})+';\n'
function measure(pixels){
 let temperature=0,sum=0,squares=0,edges=0
 const size=pixels.length/3,luma=[]
 for(let i=0;i<size;i++){
  const r=pixels[3*i],g=pixels[3*i+1],b=pixels[3*i+2]
  const a=r-(g+b)*.5,c=.866*(g-b)
  // Strong colors carry more weight than the page or a neutral background.
  temperature-=(.6*a+.65*c)*Math.hypot(a,c)
  const y=.27*r+.62*g+.11*b
  sum+=y;squares+=y*y
  luma.push(y)
  if(i>=96&&i%96)edges+=Math.hypot(y-luma[i-1],y-luma[i-96])>32?1:0
 }
 const light=sum/size
 return [temperature/size,light,Math.sqrt(Math.max(0,squares/size-light*light)),100*edges/size].map(x=>Math.round(x*10)/10)
}
async function build(){
 const sharp=require('sharp')
 const tiles=[],signal={}
 for(const [i,key] of keys.entries()){
  const cover=sharp(covers[i]).removeAlpha().toColourspace('srgb')
  signal[key]=measure(await cover.clone().resize(96,64).raw().toBuffer())
  tiles.push({input:await cover.resize(width,height).png().toBuffer(),left:i%columns*width,top:Math.floor(i/columns)*height})
 }
 const art=await sharp({create:{width:columns*width,height:rows*height,channels:3,background:'#fbfaf7'}})
  .composite(tiles).webp({quality:82,smartSubsample:true}).toBuffer()
 fs.writeFileSync(image,art)
 fs.writeFileSync(data,serialize(signal,art))
 console.log(keys.length+' Atlas covers in '+art.length+' bytes')
}
if(process.argv.includes('--check')){
 const text=fs.readFileSync(data,'utf8').replaceAll('\r','')
 const {signal}=JSON.parse(text.trim().slice('const ATLAS_DATA='.length,-1))
 if(JSON.stringify(Object.keys(signal))!==JSON.stringify(keys)||
   !Object.values(signal).every(a=>a.length===4&&a.every(Number.isFinite))||
   text!==serialize(signal,fs.readFileSync(image)))throw Error('Atlas out of date. Run node tools/atlas.cjs')
}else build().catch(error=>{console.error(error);process.exitCode=1})
