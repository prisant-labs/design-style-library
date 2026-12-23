/* Bundle only the six CC0 examples. A local HTML page can read these pixels
   without a server or a cross-origin canvas exception. No image processing. */
const fs=require('node:fs')
const studies=require('../catalog/details.json')
const works=require('../catalog/objects.json')
const check=process.argv.includes('--check')
const pack={}
const unique=new Set()
for(const {id,key,lens,regions} of studies){
 const g=works.find(w=>w.key===key)
 if(!g||g.license!=='CC0'||unique.has(id)||pack[key]||!['hue','form','grain'].includes(lens))throw Error('Check example '+id)
 for(const {box:[x,y,w,h],label,note} of regions){
  if(!label||!note||x<0||y<0||w<10||h<10||x+w>100||y+h>100)throw Error('Check region '+id)
 }
 unique.add(id)
 pack[key]='data:image/webp;base64,'+fs.readFileSync(g.image).toString('base64')
}
const target='assets/details.js'
const code='window.FORMA_DETAILS='+JSON.stringify(pack,null,1)+'\n'
if(check){
 if(fs.readFileSync(target,'utf8').replaceAll('\r\n','\n')!==code)throw Error('Rebuild with node tools/details.cjs')
}else fs.writeFileSync(target,code)
console.log(studies.length+' picture search examples, '+code.length+' bytes')
