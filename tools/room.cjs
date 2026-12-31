/* Pack the reading room and a small sampling surface for each painting.
   Only opened by the room tool. Data URLs allow sampling and export from disk.
   Run with sharp installed locally after generating the scene with Blender. */
const fs=require('node:fs')
const sharp=require('sharp')
const {createHash}=require('node:crypto')
const read=p=>fs.readFileSync(p)
const json=p=>JSON.parse(read(p))
const draft='_local/verification/room-'
const url=bytes=>'data:image/webp;base64,'+bytes.toString('base64')
const destination='assets/room.js'
const paintings=json('catalog/objects.json').filter(g=>g.family==='Painting')
async function main(){
 const art={}
 for(const g of paintings){
  if(g.license!=='CC0')throw Error('Check permissions for '+g.key)
  const bytes=read(g.image)
  const preview=await sharp(bytes).resize(380,380,{fit:'inside',withoutEnlargement:true}).webp({quality:86}).toBuffer()
  art[g.key]={hash:createHash('sha256').update(bytes).digest('hex'),src:url(preview)}
 }
 const light=url(await sharp(draft+'model.png').removeAlpha().webp({quality:91,effort:6}).toBuffer())
 const mask=url(await sharp(draft+'mask.png').removeAlpha().webp({lossless:true,effort:6}).toBuffer())
 // Four decimal places resolve the frame to within a tenth of a pixel.
 const frame=json(draft+'frame.json').map(corner=>corner.map(x=>Number(x.toFixed(4))))
 fs.writeFileSync(destination,'window.FORMA_ROOM='+JSON.stringify({frame,light,mask,art},null,1)+'\n')
 console.log(paintings.length+' painting samples, '+fs.statSync(destination).size+' bytes')
}
main().catch(error=>{console.error(error);process.exitCode=1})
