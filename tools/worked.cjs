// Bake a complete example into one offline HTML file. Keep its assets out of the app shell.
const fs=require('node:fs')
const {createHash}=require('node:crypto')
const {Script}=require('node:vm')
const text=s=>typeof s==='string'&&s.trim()===s&&s.length>0
const escape=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const fields=['TITLE','GUIDE','HEAD','INTRO','CHALLENGE','CREDIT','TRANSFER','GUIDANCE']
const snippets={STYLE:'layout.css',STAGE:'stage.html',SCRIPT:'interact.js'}
module.exports=function buildWorked({read,load,output,guides,notes}){
 const root='catalog/worked'
 const template=read('tools/worked.html')
 const results={}
 for(const key of fs.readdirSync(root).sort()){
  const guide=guides.find(g=>g.key===key)
  const reject=reason=>{throw Error('Invalid worked example for '+key+' ('+reason+')')}
  if(!/^[a-z0-9-]+$/.test(key)||!guide||!Object.hasOwn(notes,key))reject('missing guide or study')
  const dir=root+'/'+key+'/'
  const data=load(dir+'content.json')
  if(!data||data.GUIDE!==guide.name||Object.keys(data).length!==fields.length||
     !fields.every(k=>k==='GUIDANCE'||text(data[k])))reject('copy')
  if(!data.GUIDANCE||Object.keys(data.GUIDANCE).length!==4||![...'wmdp'].every(k=>text(data.GUIDANCE[k])))reject('format guidance')
  for(const [name,file] of Object.entries(snippets)){
   const value=read(dir+file).trimEnd()
   if(!value||/<\/?(?:script|style|iframe|link|object|embed|meta|base)\b|@import\b/i.test(value))reject(file)
   data[name]=value
  }
  const html=template.replace(/__([A-Z]+)__/g,(_,id)=>{
   if(Object.hasOwn(snippets,id))return data[id]
   if(!fields.includes(id))reject(id)
   return id==='GUIDANCE'?JSON.stringify(data[id]).replaceAll('<','\\u003c'):escape(data[id])
  })
  if(/__[A-Z]+__/.test(html)||!html.includes('default-src \'none\'')||
     /\b(?:src|href|action|formaction)\s*=\s*["'](?!#|data:)|\burl\(\s*["']?(?!["'#]|data:)|\b(?:fetch|XMLHttpRequest|localStorage|sessionStorage|WebSocket)\b/i.test(html))reject('expected a self-contained example')
  const script=html.match(/<script>([\s\S]+?)<\/script>/)
  if(!script)reject('script')
  new Script(script[1],{filename:key+'/worked.html'})
  output('assets/examples/'+key+'/worked.html',html)
  // Local files cannot rely on the download attribute. Keep this copy out of the initial page.
  output('assets/examples/'+key+'/download.js','document.currentScript.formaWorked='+JSON.stringify(html)+';\n')
  results[key]={title:data.TITLE,intro:data.INTRO,version:createHash('sha256').update(html).digest('hex').slice(0,12)}
 }
 return results
}
