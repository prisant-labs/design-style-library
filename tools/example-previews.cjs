/* Directory previews are derivatives of the existing Start examples.
   Sharp is only needed to make new thumbnails. Build and --check read bytes. */
const fs=require('node:fs')
const {createHash}=require('node:crypto')
const examples=require('../catalog/examples.json')
const textFirst=require('../catalog/example-text-first.json')
const folder='assets/covers/examples/'
const cardsFile=folder+'cards.js'
const safeKeys=Object.keys(examples).filter(k=>!textFirst.includes(k))
const hash=(a,b='')=>createHash('sha256').update(a).update(b).digest('hex').slice(0,16)
const source=k=>'assets/examples/'+k+'/anchor.webp'
const dest=k=>folder+k+'.webp'
const check=(ok,msg)=>{if(!ok)throw Error(msg)}
check(new Set(textFirst).size===textFirst.length&&textFirst.every(k=>Object.hasOwn(examples,k)),'Review text-first example keys')
check(Object.keys(examples).every(k=>/^[a-z0-9-]+$/.test(k)),'Unexpected example key')
function index(write=false){
 const records={}
 let bytes=0
 check(fs.readdirSync(folder).filter(f=>f.endsWith('.webp')).length===safeKeys.length,'Review unlisted thumbnail or missing file in '+folder)
 for(const [key,set] of Object.entries(examples)){
  const entry=set.examples[0]
  check(entry.key==='anchor','Expected Start for '+key)
  const {title,alt}=entry
  const record={title,alt,credit:entry.credit||set.credit,rights:entry.rights||set.rights}
  if(!textFirst.includes(key)){
   const thumb=fs.readFileSync(dest(key))
   check(thumb.length<=32000&&thumb.toString('ascii',0,4)==='RIFF'&&thumb.toString('ascii',8,16)==='WEBPVP8 '&&
    thumb.readUInt16LE(26)===360&&thumb.readUInt16LE(28)===240,'Review thumbnail '+key)
   bytes+=thumb.length
   // A source edit or thumbnail replacement requires a new linked proof.
   record.image=hash(fs.readFileSync(source(key)),thumb)
  }else check(!fs.existsSync(dest(key)),'No preview files for text-first examples')
  records[key]=record
 }
 const version=hash(JSON.stringify(records))
 const script='document.currentScript.formaPreviews='+JSON.stringify({version,records})+';\n'
 bytes+=Buffer.byteLength(script)
 check(bytes<=2000000,'Review Directory preview size')
 if(write)fs.writeFileSync(cardsFile,script)
 else check(fs.readFileSync(cardsFile,'utf8').replace(/\r\n/g,'\n')===script,'Refresh Directory previews with node tools/example-previews.cjs')
 return {textFirst,version,bytes,count:safeKeys.length}
}
async function generate(){
 const sharp=require('sharp')
 fs.mkdirSync(folder,{recursive:true})
 for(const key of safeKeys){
  const small=sharp(source(key)).resize(360,240,{fit:'contain'}).removeAlpha()
  let quality=69,bytes
  do{
   bytes=await small.webp({quality}).toBuffer()
   quality-=6
  }while(bytes.length>18000&&quality>=51)
  fs.writeFileSync(dest(key),bytes)
 }
 console.log(index(true))
}
if(require.main===module){
 if(process.argv.includes('--check'))console.log(index())
 else generate().catch(error=>{console.error(error);process.exitCode=1})
}
module.exports=index
