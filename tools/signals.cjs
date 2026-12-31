/* Reproduce the editable originals from the same renderer used in the browser. */
const fs=require('node:fs')
const art=require('../signal-art.js')
const guides=require('../catalog/vector-studies.json')
const license=fs.readFileSync('LICENSE','utf8').replaceAll('\r','')
for(const key of art.keys){
 const guide=guides.find(g=>g.key===key)
 if(!guide||guide.family!=='Signal systems')throw Error('Missing signal guide '+key)
 const source=art.render(guide,license)
 const file='assets/vectors/'+key+'.svg'
 if(process.argv.includes('--check')){
  if(fs.readFileSync(file,'utf8').replaceAll('\r','')!==source)throw Error('Stale drawing. Run node tools/signals.cjs for '+key)
 }else fs.writeFileSync(file,source)
}
