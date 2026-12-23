// Optional catalog maintenance tool. Requires sharp. Reads locally bundled art only.
const fs=require('node:fs'),sharp=require('sharp'),measure=require('../features.js')
const works=require('../catalog/objects.json'),guides=require('../catalog/guides.json')
const metrics={}
async function processImages(){
 for(const g of [...works,...guides]){
  if(g.art?.work){metrics[g.key]=metrics[g.art.work];continue}
  // tools/vector-covers.py measures the SVG drawings in the same renderer as their thumbnails.
  if(g.art?.vector)continue
  if(!g.image&&!g.art.sheet) continue
  const source=sharp(g.image||g.art.sheet)
  if(g.art){
   const {width,height}=await source.metadata()
   const i=g.art.panel-1,w=Math.floor(width/2),h=Math.floor(height/2)
   source.extract({left:i%2*w,top:i>=2?h:0,width:w,height:h})
  }
  const pixels=await source.resize(108,108,{fit:'fill'}).toColourspace('srgb').ensureAlpha().raw().toBuffer()
  metrics[g.key]=measure(pixels)
 }
 fs.writeFileSync('catalog/vision.json',JSON.stringify(metrics)+'\n')
 console.log('Visual measurements',Object.keys(metrics).length)
}
processImages().catch(err=>{console.error(err);process.exitCode=1})
