/* Compiles portable records to a classic script so a double-click works offline. */
const fs = require("node:fs")
const read = file=>fs.readFileSync(file,"utf8").replace(/\r\n/g,'\n')
const check=process.argv.includes('--check')
function output(file,contents){
 if(!check)return fs.writeFileSync(file,contents)
 if(!fs.existsSync(file)||read(file)!==contents){
  console.error('Out of date: '+file+'. Run node build.js and review the generated changes.')
  process.exitCode=1
 }
}
const load = file=>JSON.parse(read(file))
const lines = file=>read('catalog/'+file+'.txt').trim().split(/\r?\n/).filter(s=>s&&!s.startsWith('#')).map(s=>s.split('|'))
const save=(file,data)=>output('catalog/'+file+'.json',JSON.stringify(data,null,1)+'\n')
const {styles,media}=load('catalog/base.json')
for(const [key,name,family,hex,font,best,aliases,rule,caution,variants,ref,url] of lines('additions')){
 styles.push({key,name,family,palette:hex.split(' ').map(c=>'#'+c),font,best,aliases,rule,caution,variants,refs:[{name:ref,url}],type:styles.find(s=>s.font===font).type})
}
const details='de-stijl constructivism new-wave-typo tile press mag lux field ency memphis max dada grunge pop-art sketch scrap synthwave pixel-art cyber solar space horror blue os panel manual topo rpg museum gen organic noir raw executive min neo web-brutalism postmodernism sticky flat-design material-design soft clay skeuomorphism bento saas people civic web1 graph data type'.split(' ')
const panels=Object.fromEntries(details.map((k,i)=>[k,(9+Math.floor(i/4))+''+(i%4+1)]))
const special={
 map:['London Transport Museum · Beck’s diagram','https://library.ltmuseum.co.uk/portal/Default/en-GB/RecordView/Index/106'],
 news:['Library of Congress · Chronicling America','https://www.loc.gov/collections/chronicling-america/about-this-collection/'],
 tape:['CARI · Cassette Futurism','https://cari.institute/aesthetics/cassette-futurism'],
 rpg:['Game UI Database · compare inventory patterns','https://www.gameuidatabase.com/']
}
const names={wood:'Ukiyo-e',iso:'Isometric World',term:'Phosphor Terminal',news:'Newspaper',map:'Transit Atlas',tape:'Cassette Futurism',zine:'Punk Zine','psychedelic-posters':'Psychedelia',ma:'Japanese Minimalism Study',cyano:'Cyanotype',riso:'Risograph',atomic:'Mid-Century Modern',field:'Field Notes',radar:'Mission Control'}
const palettes={wood:'132d45 f5eacb ffb171 537490',riso:'fff1df 141e5b fd3282 294bef','psychedelic-posters':'ff95ac 47102a e72a22 fbba30',y2k:'c4dafe 101937 5266b1 f9fbff',zine:'1833c6 fbf9e9 111111 98b3ff','art-deco':'131312 f3e2b7 d5a85b 895d30',craft:'19332c fff3ca d76136 8da868'}
const guides=lines('directions').map(([key,layout,era,density,moods,materials,panel,exercise])=>{
 const s=styles.find(s=>s.key===key)
 if(!s||!exercise||!s.refs.every(r=>r?.url.startsWith('http')))throw Error(key)
 if(special[key])s.refs.unshift({name:special[key][0],url:special[key][1]})
 if(key==='news')s.type='Use a blackletter nameplate once. Set stories in a stout serif, with a heavy lead and closely spaced deck above tabular dates.'
 if(key==='y2k')s.type='Stretch an italic geometric sans for the display line. Return to regular width for the controls.'
 if(key==='wood')s.rule='Crop the near plane, use flat distant color and a warm circle of light. Carry one ink contour across the gap between them.'
 if(palettes[key])s.palette=palettes[key].split(' ').map(c=>'#'+c)
 let art=panel||panels[key]
 return {...s,name:names[key]||s.name,aliases:s.aliases.split(',').map(s=>s.trim()),best:[...s.best].filter(k=>media[k]),layout,era,density:+density,moods:moods.split(' '),materials:materials.split(' '),exercise,art:art?{kind:'AI illustration',sheet:'assets/plates/'+art.slice(0,-1)+'.webp',panel:+art.at(-1)}:{kind:'Original vector study',motif:key}}
})
if(guides.length!==styles.length||new Set(guides.map(s=>s.key)).size!==styles.length)throw Error('Mismatch in directions')
const works=load('catalog/objects.json')
const studies=lines('studies')
const kind={panorama:'Landscape & depth',strips:'Rhythm & sequence',seal:'Emblems & silhouettes',folio:'Margins & lettering',frame:'Ornament & print'}
for (const row of studies){
 const [key,name,id,focus,layout,font,density,moods,materials,aliases,look,rule,type,exercise,caution,variants,turn,colors]=row
 const work=works.find(w=>w.key==='cma-'+id)
 if(![17,18].includes(row.length)||!work||work.license!=='CC0'||!kind[layout]||
    !/^[a-z0-9-]+$/.test(key)||guides.some(g=>g.key===key||g.art.work===work.key)||
    turn===key||!(guides.some(g=>g.key===turn)||studies.some(s=>s[0]===turn)))throw Error('Invalid study '+key)
 if(colors!==undefined&&!/^[a-f0-9]{6}( [a-f0-9]{6}){3}$/i.test(colors))throw Error('Invalid study palette '+key)
 const [x,y]=focus.split(' ').map(Number)
 const sorted=work.colors.slice().sort((a,b)=>light(a)-light(b))
 function light(c){return [1,3,5].reduce((l,k,i)=>l+[.299,.587,.114][i]*parseInt(c.slice(k,k+2),16),0)}
 const dark=moods.includes('dark'), accent=sorted.slice(1,5).sort((a,b)=>chroma(b)-chroma(a))[0]
 function chroma(c){let v=[1,3,5].map(k=>parseInt(c.slice(k,k+2),16));return Math.max(...v)-Math.min(...v)}
 const palette=colors?colors.split(' ').map(c=>'#'+c.toLowerCase()):[dark?sorted[0]:sorted.at(-1),dark?sorted.at(-1):sorted[0],accent,sorted.find((v,i)=>i>0&&i<5&&v!==accent)||sorted[2]]
 const era=work.year<500?'Ancient':work.year<1500?'Medieval':work.year<1800?'Early modern':Math.floor(work.year/100)*100+'s'
 const mediaByLayout={strips:'wdp',panorama:'wm',folio:'dp',seal:'mpw',frame:'wp'}
 guides.push({key,name,family:kind[layout],art:{kind:'Museum study',work:work.key,x,y,...(colors?{palette:'interpretation'}:{})},look,turn,palette,
  layout,font,density:+density,moods:moods.split(' '),materials:materials.split(' '),era,aliases:aliases.split(', '),
  refs:[{name:'Cleveland Museum of Art · '+work.name,url:work.url}],rule,type,exercise,caution,variants,best:[...mediaByLayout[layout]]})
}
for(const [key,form] of Object.entries(load('catalog/vessels.json'))){
 const guide=guides.find(g=>g.key===key)
 if(!guide?.art.work||!form.prompt||form.stations.length!==5||
    ![form.stations,form.profile.map(p=>p[0])].every(ys=>ys[0]===0&&ys.at(-1)===1000&&ys.every((y,i)=>!i||y>ys[i-1]))||
    !form.profile.every(([y,r])=>Number.isInteger(y)&&Number.isInteger(r)&&r>=50&&r<=900))throw Error('Invalid vessel '+key)
 guide.family='Vessel forms'
 guide.vessel=form
}
// These are hand-drawn value studies, each registered to a full museum image.
for(const [key,study] of Object.entries(load('catalog/values.json'))){
 const guide=guides.find(g=>g.key===key)
 const tone=v=>Number.isInteger(v)&&v>=0&&v<3
 if(!guide?.art.work||guide.vessel||!study.prompt||!tone(study.ground)||
    study.size.length!==2||!study.size.every(n=>Number.isInteger(n)&&n>0&&n<=4096)||
    study.colors.length!==3||!study.colors.every(s=>/^#[a-f0-9]{6}$/i.test(s))||
    study.layers.length!==3||!study.layers.every(layer=>layer.title&&layer.note&&layer.paths.length&&
     layer.paths.every(([t,d])=>tone(t)&&/^M[MLHVQCZ0-9 .-]+Z$/.test(d))))throw Error('Invalid value study '+key)
 guide.family='Painting & drawing'
 guide.values=study
}
const vectorAssets=load('catalog/vector-assets.json')
const vision=load('catalog/vision.json')
// Museum studies use their source pixels and do not require another image measurement.
for(const g of guides)if(g.art.work)vision[g.key]=vision[g.art.work]
for(const record of load('catalog/vector-studies.json')){
 const {key}=record, asset=vectorAssets[key]
 if(!asset||!/^[a-z0-9-]+$/.test(key)||guides.some(g=>g.key===key))throw Error('Invalid vector study '+key)
 guides.push({...record,art:{kind:'Original vector study',vector:'assets/vectors/'+key+'.svg',alt:asset.alt}})
 vision[key]=asset.signal
}
const profiles=load('catalog/profiles.json')
const illustrated=guides.filter(g=>!g.look)
if(Object.keys(profiles).length!==illustrated.length)throw Error('Unexpected profile count')
for(const g of illustrated){
 const text=profiles[g.key]
 if(typeof text!=='string'||text.length<60||text===g.rule)throw Error('Missing visual introduction for '+g.key)
 g.description=text
}
// Describe the actual visible panel of each four-picture sheet.
const coverNotes=load('catalog/cover-notes.json')
const sheetGuides=guides.filter(g=>g.art?.sheet)
if(!coverNotes||Object.keys(coverNotes).length!==sheetGuides.length)throw Error('Expected one description per illustrated sheet panel')
const seenAlt=new Set()
for(const g of sheetGuides){
 const row=coverNotes[g.key]
 if(!row||typeof row.alt!=='string'||row.alt.trim().length<35||seenAlt.has(row.alt)||
    Object.keys(row).some(k=>!['alt','type'].includes(k))||
    ('type' in row&&(typeof row.type!=='string'||!row.type.trim())))throw Error('Invalid sheet notes for '+g.key)
 seenAlt.add(row.alt)
 g.art.alt=row.alt
 if(row.type)g.type=row.type
}
// Profile examples illustrate a guide. Keep their copy separate from museum records and export data.
const examples=load('catalog/examples.json')
const exampleIndex={}
const roles=['anchor','variation','transfer','miss','repair']
const hasText=value=>typeof value==='string'&&value.trim().length
if(!examples||typeof examples!=='object'||Array.isArray(examples))throw Error('Expected a map of guide examples')
// Teaching notes belong to individual examples, never to the museum catalog.
const exampleTextFirst=load('catalog/example-text-first.json')
if(!Array.isArray(exampleTextFirst)||exampleTextFirst.length!==new Set(exampleTextFirst).size||
   exampleTextFirst.some(key=>typeof key!=='string'||!Object.hasOwn(examples,key)))throw Error('Expected unique guide keys in example-text-first.json')
const studyNotes=load('catalog/example-details.json')
const exactFields=(value,keys)=>value&&typeof value==='object'&&!Array.isArray(value)&&
 Object.keys(value).length===keys.length&&keys.every(k=>Object.hasOwn(value,k))
const secureLink=value=>{
 try{return typeof value==='string'&&value.startsWith('https://')&&new URL(value).protocol==='https:'}
 catch{return false}
}
if(!studyNotes||Array.isArray(studyNotes)||typeof studyNotes!=='object')throw Error('Expected a map of example details')
for(const [key,record] of Object.entries(studyNotes)){
 const bad=field=>{throw Error('Invalid '+field+' in example details for '+key)}
 if(!Object.hasOwn(examples,key)||!exactFields(record,['details','reading','task','evidence','context']))bad('guide')
 const {details,reading,task,evidence,context}=record
 if(!exactFields(context,['kind','setting','scope','ingredient','reuse'])||!Object.values(context).every(hasText))bad('context')
 if(!Array.isArray(details)||details.length!==3)bad('details')
 for(const region of details){
  if(!exactFields(region,['role','box','label','note'])||!roles.includes(region.role)||
     ![region.label,region.note].every(hasText)||!Array.isArray(region.box)||region.box.length!==4||
     !region.box.every(Number.isFinite))bad('detail')
  const [x,y,w,h]=region.box
  if(x<0||y<0||w<=0||h<=0||x+w>100||y+h>100)bad('region')
 }
 if(!exactFields(reading,['role','title','text'])||!hasText(reading.text)||!hasText(reading.title)||
    examples[key].examples.find(v=>v.key===reading.role)?.title!==reading.title)bad('reading')
 if(!exactFields(task,['exercise','transfer','check'])||!Object.values(task).every(hasText))bad('exercise')
 if(!Array.isArray(evidence)||!evidence.length)bad('sources')
 for(const source of evidence){
  if(!exactFields(source,['title','creator','institution','date','url','termsUrl','rights','observation','relation','linkOnly'])||
     ![source.title,source.creator,source.institution,source.date,source.rights,source.observation,source.relation].every(hasText)||
     !secureLink(source.url)||(source.termsUrl!==null&&!secureLink(source.termsUrl))||source.linkOnly!==true)bad('source')
 }
}
const worked=require('./tools/worked.cjs')({read,load,output,guides,notes:studyNotes})
for(const [key,set] of Object.entries(examples)){
 if(!/^[a-z0-9-]+$/.test(key)||!guides.some(g=>g.key===key)||!Array.isArray(set?.examples)||set.examples.length!==roles.length||
    ![set.rule,set.credit,set.rights].every(hasText)||
    Object.keys(set).some(k=>!['rule','credit','rights','examples'].includes(k)))throw Error('Invalid example set for '+key)
 for(const [i,picture] of set.examples.entries()){
  const role=roles[i]
  if(picture?.key!==role||![picture.title,picture.caption,picture.alt].every(hasText)||
     Object.keys(picture).some(k=>!['key','title','caption','alt','credit','rights'].includes(k)||!hasText(picture[k]))){
   throw Error('Invalid '+role+' example for '+key)
  }
  const file='assets/examples/'+key+'/'+role+'.webp'
  const bytes=fs.readFileSync(file)
  if(bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,12)!=='WEBP')throw Error('Expected WebP image at '+file)
 }
 // Classic scripts work on file URLs. Only a short rule and cache key travel with the initial gallery.
 const content=studyNotes[key]?{...set,study:studyNotes[key]}:set
 if(worked[key])content.worked=worked[key]
 const version=require('node:crypto').createHash('sha256').update(JSON.stringify(content)).digest('hex').slice(0,12)
 exampleIndex[key]={rule:set.rule,version}
 const record=JSON.stringify({key,version,...content})
 output('assets/examples/'+key+'/notes.js','window.FORMA_NOTES?.('+record+');\n')
}
// Each discipline is an editorial selection of specific, inspectable applications.
// Never infer a label from a guide's output media, family or free text.
const disciplines=load('catalog/disciplines.json')
const labels=['Graphics','Interiors','Physical objects','Painting']
if(!disciplines||Object.keys(disciplines).length!==labels.length)throw Error('Invalid discipline list')
for(const label of labels){
 const applications=disciplines[label],seen=new Set()
 if(!Array.isArray(applications)||!applications.length)throw Error('Missing discipline '+label)
 for(const application of applications){
  const {key,title,note,example,scene}=application||{}
  const guide=guides.find(g=>g.key===key)
  if(!guide||seen.has(key)||!hasText(title)||!hasText(note)||Object.keys(application).some(k=>!['key','title','note','example','scene'].includes(k))||
     ('example' in application&&(!roles.includes(example)||!examples[key]||'scene' in application))||
     ('scene' in application&&(!hasText(scene)||!/^[a-z0-9-]+$/.test(scene)))){
   throw Error('Invalid illustrated application in '+label+' for '+key)
  }
  seen.add(key)
  const path=example?'assets/examples/'+key+'/'+example+'.webp':scene?'assets/transfers/'+scene+'.webp':'assets/covers/'+key+'.webp'
  if(!fs.existsSync(path))throw Error('Missing discipline picture '+path)
 }
}
const pairs=load('catalog/pairs.json')
// Keep the static landing examples accurate even when scripts are disabled.
const labTotals=[guides.length,Object.values(examples).reduce((n,g)=>n+g.examples.length,0),pairs.length]
for(const page of ['folio','bench','brief','studio','color','trips','look','index']){
 const file='labs/landing-pages/'+page+'.html'
 let i=0
 const body=read(file).replace(/(<(?:b|span) data-old="[^"]+">)[\d,]+(?=<)/g,
  (_,label)=>label+labTotals[i++].toLocaleString('en-US'))
 if(['folio','bench','brief'].includes(page)&&i!==labTotals.length)throw Error('Missing landing totals in '+file)
 output(file,body.replace(/(<summary>|>All )[\d,]+ guides\b/g,(_,start)=>start+labTotals[0]+' guides')
  .replace(/<summary>[\d,]+ worked examples/g,'<summary>'+labTotals[1].toLocaleString('en-US')+' worked examples')
  .replace(/\d+ families/g,new Set(guides.map(g=>g.family)).size+' families'))
}
for(const pair of pairs){
 if(![pair.key,pair.other].every(k=>guides.some(g=>g.key===k)))throw Error('Unmatched visual pair '+pair.key)
}
const recipes=load('catalog/recipe-studies.json')
for(const key of ['news','synth','map']){
 const guide=guides.find(g=>g.key===key),study=recipes[key],ref=study?.reference
 if(!guide||!ref?.url?.startsWith('https://')||!ref.name?.trim()||!ref.note?.trim()||
  !['part','role','title','on','off','test','transfer'].every(field=>study[field]?.trim()))throw Error('Invalid recipe study '+key)
 const {reference,...details}=study
 guide.recipeStudy=details
 guide.refs=[reference,...guide.refs.filter(r=>r.url!==reference.url)]
}
for(const [key,lesson] of Object.entries(load('catalog/lessons.json'))){
 const guide=guides.find(g=>g.key===key)
 if(!guide||lesson.points.length!==3||!lesson.sources.length||![1,2].includes(lesson.role))throw Error('Invalid lesson '+key)
 guide.lesson=lesson
 const refs=lesson.sources.map(([name,url,note])=>({name,url,note}))
 guide.refs=[...refs,...guide.refs.filter(r=>!refs.some(s=>r.url===s.url))]
}
for(const [key,poster] of Object.entries(load('catalog/posters.json'))){
 const guide=guides.find(g=>g.key===key)
 if(!guide||!poster.sources.length||poster.ends.length!==2||!Number.isInteger(poster.initial)||
    !Number.isInteger(poster.maximum)||poster.initial<=0||poster.initial>=poster.maximum)throw Error('Invalid poster '+key)
 guide.poster=poster
 const refs=poster.sources.map(([name,url,note])=>({name,url,note}))
 guide.refs=[...refs,...guide.refs.filter(r=>!refs.some(s=>r.url===s.url))]
}
const dictionary=load('catalog/lexicon.json')
const connections=load('catalog/connections.json')
for(const t of dictionary)if(connections[t.key])t.example=connections[t.key]
const register=[0,9,47,95,121,168,198,241,285,327,357,395].map(i=>works[i].key)
const researchIndex={
 count:dictionary.length,
 groups:[...new Set(dictionary.map(t=>t.group))],
 links:Object.fromEntries(dictionary.filter(t=>t.example).map(t=>[t.example.work,{key:t.key,name:t.name,field:t.example.field}])),
 edition:require('node:crypto').createHash('sha256').update(JSON.stringify(dictionary)).digest('hex').slice(0,12)
}
// Classic script for both local files and the hosted edition. Its version follows the records.
output('terms.js','window.FORMA_TERMS='+JSON.stringify({edition:researchIndex.edition,entries:dictionary})+';\n')
researchIndex.picks=Object.keys(load('catalog/index-picks.json')).map(k=>connections[k].work)
const data={guides,works,researchIndex,media,register,vision,pairs,examples:exampleIndex,exampleTextFirst,disciplines,details:load('catalog/details.json'),diagramLicense:read('LICENSE')}
// A brief can be requested before the profile notes load. Keep only missing source citations.
data.briefReading={}
for(const [key,{evidence}] of Object.entries(studyNotes)){
 const linked=new Set(guides.find(g=>g.key===key).refs.map(ref=>ref.url))
 for(const {url,title,creator,institution,date} of evidence){
  if(linked.has(url))continue
  linked.add(url)
  ;(data.briefReading[key]??=[]).push({url,title,creator,institution,date})
 }
}
const encode=(file,type)=>'data:'+type+';base64,'+fs.readFileSync(file).toString('base64')
const css=(read('forma.css')+'\n'+read('proof.css')).replace(/url\((assets\/type\/.+?\.woff2)\)/g,(_,p)=>'url('+encode(p,'font/woff2')+')')
const images=Object.fromEntries(works.filter(w=>register.includes(w.key)).map(w=>[w.image,encode(w.image,'image/webp')]))
// File URLs cannot reliably download sibling files. Keep the originals in the lazy export kit.
const vectors=Object.fromEntries(guides.filter(g=>g.art.vector).map(g=>[g.key,read(g.art.vector)]))
const notices=[...new Set([...read('forma.css').matchAll(/assets\/type\/(\w+)\.woff2/g)].map(m=>m[1]))].map(n=>read('assets/type/'+n+'.txt')).join('\n\n')
const exportCSS=css+'\n/* Font notices\n'+notices.replaceAll('*/','* /')+'\n*/'
for(const id of ['orbit','fan','fern'])vectors['transfer-'+id]=read('assets/transfers/'+id+'.svg')
output('kit.js','window.FORMA_KIT='+JSON.stringify({css:exportCSS,images,vectors})+';\n')
save('guides',guides)
save('media',media)
output('overview.html',require('./tools/overview.cjs')(data,examples))
output('releases.html',require('./tools/releases.cjs')(read('CHANGELOG.md')))
// The image descriptions and thumbnails load only after a reader opts in.
data.previewVersion=require('./tools/example-previews.cjs')().version
output('data.js','const LIBRARY='+JSON.stringify(data)+';\n')
for(const [view,label] of Object.entries({directory:'Directory',wall:'Moodboard',catalog:'Catalog'})){
 const shell=read('index.html').replace('<html lang="en">','<html lang="en" data-library="'+view+'">')
  .replace('<title>Design Style Library</title>','<title>'+label+' · Design Style Library</title>')
  .replace('</head>','<link rel="stylesheet" href="directory.css?v=14">\n'+(view==='directory'?'<link rel="stylesheet" href="clues.css">\n':'')+'</head>')
  .replace('<script src="app.js',(view==='directory'?'<script src="clues.js?v=5"></script>\n':'')+'<script src="directory.js?v=33"></script>\n<script src="app.js')
 output(view+'.html',shell)
}
console.log({guides:guides.length,media:Object.keys(media),aliases:guides.flatMap(s=>s.aliases).length,works:works.length,index:dictionary.length,models:new Set(guides.map(s=>s.layout)).size})
