// Editorial selections for the static overview. tests/overview.py checks the tool
// destinations against the actual Tools screen, including the image-picker button.
const fs = require('node:fs')
const tools = {
  Make:[
    ['compose','Poster Bench','Design a poster series','index.html#compose'],
    ['values','Value studio','Paint in three tones','index.html#values'],
    ['vessel','Vessel studio','Shape a ceramic in 3D','index.html#vessel'],
    ['room','Reading room','Color a room from a painting','index.html#room'],
    ['bindery','Bindery','Wrap a notebook','index.html#bindery/shelf'],
    ['icon','Signal systems','Draw a pixel icon','index.html#pair/teletext/010/edit'],
    ['mixer','Style Mixer','Build a website or app','index.html#mixer'],
    ['inks','Risograph','Separate two inks','index.html#lesson/riso/lagoon/4'],
    ['print-room','Print Room','Put your words on a print','index.html#print-room/rotulo'],
    ['clock','Signal systems','Make a working ferry clock','index.html#pair/split-flap/010/edit'],
    ['ridge','Signal systems','Turn a ridge into data','index.html#pair/punch-card/101/edit'],
    ['program','Art Deco','Fold a cinema program','index.html#lesson/art-deco/gala/4/color']
  ],
  Discover:[
    ['atlas','Atlas','Draw a path by color','index.html#atlas'],
    ['night','Night Archive','Find a museum palette','index.html#lesson/cabinet/velvet/43'],
    ['clues','Three clues','Search without words','directory.html#view?set=guides&clues=1'],
    ['five','Find five','Shortlist five styles','directory.html#view?set=guides&five=1'],
    ['picture','Find by image','Choose “Find by image” in Tools','index.html#tools'],
    ['trails','Visual trails','Follow a guided route','index.html#trails'],
    ['drift','Drift','Bridge two distant images','index.html#drift']
  ],
  Study:[
    ['layers','Open layers','Take an illustration apart','index.html#layers/rinpa'],
    ['diagrams','Object diagrams','Trace a museum object','index.html#pair/lotto'],
    ['compare','Compare','Compare three styles','index.html#compare'],
    ['pairs','Look twice','Trace a shared idea','index.html#pair/googie'],
    ['index','Design index','Find a word in a work of art','index.html#index/pictures']
  ]
}
const projects = [
  ['Graphics','graphic/offset','graphic-1.png','Align a poster','Change the type alignment and compare the space left for the caption.'],
  ['Interiors','interiors/petal','interiors-1.jpg','Recolor a room','Try a color from a painting on the wall behind it.'],
  ['Physical objects','objects/wide','objects-2.jpg','Shape a bottle','Change the profile and inspect the silhouette from another angle.'],
  ['Painting','painting/bridge','painting-1.png','Paint in three tones','Separate the bridge from the sky with a small change in value.']
]
const hero = ['wood','swiss-style','y2k','natural','prairie','map','tubular-seating','riso','cloisonne']
const covers = ('bauhaus art-nouveau tape googie zine blue surrealism news seed-packet bento lighthouse swan '+
  'filete gantry imari-porcelain pointillism epaper exploded-axonometric seven-segment spot-marbling bentwood-seating conversation-pit leaded-lampshade frutiger-metro').split(' ')
const marks = [
  '<path d="M3 8l13-5 5 13-13 5zM6 7V4h15v15h-4"/>',
  '<path d="M3 4h18v16H3zM3 15l5-5 5 5 3-3 5 5"/><circle cx="16" cy="8" r="1"/>',
  '<path d="M2 9l10-6 10 6H2zm1 11h18M6 12v5m6-5v5m6-5v5"/>',
  '<path d="M4 16L17 3l4 4L8 20l-5 1 1-5zm10-10 4 4M4 16l4 4"/>'
]
const esc = value=>String(value).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const number = n=>n.toLocaleString('en-US')
const route = (set,field,value)=>'directory.html#view?'+esc(new URLSearchParams({set,[field]:value}))
const style = key=>'index.html#style/'+encodeURIComponent(key)
function groups(list){
  const counts=new Map()
  for(const row of list)counts.set(row.family,(counts.get(row.family)||0)+1)
  return [...counts].sort(([a],[b])=>a.localeCompare(b,'en'))
}
function image(file,alt='',lazy=true){
  if(!fs.existsSync(file))throw Error('Missing overview picture '+file)
  return `<img src="${esc(file)}" alt="${esc(alt)}"${lazy?' loading="lazy"':''}>`
}
module.exports=function overview({guides,works,exampleTextFirst,disciplines,pairs,researchIndex},sets){
  const byKey=new Map(guides.map(g=>[g.key,g]))
  const objects=new Map(works.map(w=>[w.key,w]))
  const families=groups(guides), kinds=groups(works)
  const artwork=new Set(), sources=new Map()
  function picture(key,lazy=true){
    const g=byKey.get(key)
    if(!g||exampleTextFirst.includes(key))throw Error('Choose a visible overview picture for '+key)
    artwork.add(g)
    if(g.art.work)sources.set(g.art.work,objects.get(g.art.work))
    return image('assets/covers/'+key+'.webp','',lazy)
  }
  const reps=new Map(covers.map(key=>[byKey.get(key).family,key]))
  if(families.length!==reps.size||reps.size!==covers.length)throw Error('Select one cover per overview family')
  const total=Object.values(sets).reduce((n,s)=>n+s.examples.length,0)
  const roles=['Start','Vary','Adapt','Miss','Repair']
  const sample='riso', sequence=sets[sample]
  const countTools=Object.values(tools).flat().length
  const applications=new Set(Object.values(disciplines).flat().map(row=>row.key)).size
  const highlights=[[guides.length,'Style guides','guides'],[total,'Worked examples','examples'],[works.length,'Museum works','museum'],[countTools,'Tool entries','tools']]
  const jump=(href,label)=>`<a class="jump" href="${href}">${label}<span aria-hidden="true">↗</span></a>`
  const section=(num,id,title,intro)=>`<section id="${id}" aria-labelledby="${id}-title">
    <div class="intro"><div><span class="tag">${num} / ${id==='museum'?'Collection':id==='projects'?'In practice':id}</span><h2 id="${id}-title">${title}</h2></div><p>${intro}</p></div>`
  const chips=families.map(([family,count])=>{
    const key=reps.get(family)
    return `<a data-family="${esc(family)}" class="family" href="${route('guides','Family',family)}">${picture(key)}<span>${esc(family)}</span><b>${count}</b></a>`
  }).join('\n')
  const mosaic=hero.map(key=>{
    const g=byKey.get(key)
    return `<a href="${style(key)}" title="${esc(g.name)}" aria-label="${esc(g.name)}">${picture(key,false)}<span aria-hidden="true">${esc(g.name)}</span></a>`
  }).join('\n')
  const stats=highlights.map(([value,label,id],i)=>`<a href="#${id}"><svg aria-hidden="true" viewBox="0 0 24 24">${marks[i]}</svg><strong>${number(value)}</strong><span>${label}</span></a>`).join('\n')
  const gallery=sequence.examples.map((x,i)=>`<a href="${style(sample)}/example-${x.key}">${image('assets/examples/'+sample+'/'+x.key+'.webp',x.alt)}<b>${roles[i]}</b><span>${esc(x.title)}</span></a>`).join('\n')
  const cards=projects.map(([label,slug,src,title,desc])=>`<article>
    <a class="project" href="index.html#tools/project/${slug}">${image('tour/'+src)}<h3>${title} <span aria-hidden="true">↗</span></h3></a>
    <p>${desc}</p>${jump(route('guides','Discipline',label),disciplines[label].length+' in '+esc(label))}
  </article>`).join('\n')
  const worksOnView=['cma-95381','cma-119885','cma-680376'].map(key=>{
    const w=objects.get(key)
    sources.set(key,w)
    return `<a href="${style(key)}">${image(w.image,w.name)}<b>${esc(w.family)} <span aria-hidden="true">↗</span></b><span>${esc(w.accession)}</span></a>`
  }).join('\n')
  const toolList=Object.entries(tools).map(([goal,entries])=>`<div class="group"><h3>${goal} <small>${entries.length}</small></h3>
    <ul>${entries.map(([key,name,label,href])=>`<li><a data-tool="${key}" href="${esc(href)}"><span>${esc(name)}</span><b>${esc(label)}</b></a></li>`).join('\n')}</ul>
  </div>`).join('\n')
  const media=[...new Set([...artwork].map(g=>g.art.kind))].map(kind=>{
    const related=[...artwork].filter(g=>g.art.kind===kind)
    return `<p><b>${esc(kind)}</b> · ${related.map(g=>`<a href="${style(g.key)}">${esc(g.name)}</a>`).join(', ')}</p>`
  }).join('\n')
  const credits=[...sources.values()].map(w=>{
    if(!w||w.license!=='CC0'||!w.url.startsWith('https://'))throw Error('Review overview attribution')
    return `<li><a href="${esc(w.url)}">${esc(w.name)}</a> · ${esc(w.artist||'Maker unlisted')} · ${esc(w.credit)} · ${esc(w.accession)} · ${esc(w.license)}</li>`
  }).join('\n')
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Library overview · Design Style Library</title>
<meta name="description" content="Browse ${guides.length} style guides by family, compare worked examples, find museum works and open tools for making your own designs.">
<link rel="icon" href="assets/mark.svg" type="image/svg+xml">
<link rel="stylesheet" href="overview.css">
</head>
<body id="top">
<a class="skip" href="#content">Skip to overview</a>
<header><div class="wrap"><a class="brand" href="index.html">${image('assets/mark.svg','',false)}Design Style Library</a><nav aria-label="Library"><a href="tour.html">Illustrated tour</a><a href="interfaces/index.html">Interfaces</a><a class="guide-link" href="style-guide/index.html">Interface guide &amp; starter kit</a><a class="button" href="index.html#explore">Explore <span aria-hidden="true">↗</span></a></nav></div></header>
<main id="content" class="wrap">
  <div class="hero">
    <div><div class="tag">Collection overview</div>
      <h1>The library<br>at a glance<span>.</span></h1>
      <p>From Japanese woodblock prints to digital interfaces. Find a style, see how it works and try it in a project.</p>
      <div class="actions">${jump('#guides','Browse families')}${jump('#projects','Try a project')}</div>
    </div>
    <nav class="mosaic" aria-label="Featured style guides">${mosaic}</nav>
  </div>
  <nav class="totals" aria-label="Jump to a collection">${stats}</nav>
  ${section('01','guides',families.length+' style families','Choose a family to see its guides. Each number counts the guides in that family.')}
    <div class="families">${chips}
      <a class="family all" href="directory.html#view?set=guides"><span>All style guides</span><b>${guides.length} ↗</b></a>
    </div>
    <div class="views"><b>Four ways to browse</b>${jump('index.html#explore','Explore')}${jump('directory.html','Directory')}${jump('wall.html','Moodboard')}${jump('catalog.html','Catalog')}</div>
  </section>
  ${section('02','examples','Inside a guide','Every guide has five worked examples. In this Risograph sequence, compare the last two tickets. A gap in the dots makes the meeting place and time easy to read.')}
    <div class="sequence">${gallery}</div>
    <div class="views"><b>Study a design choice</b>${jump('index.html#compare','Compare styles')}${jump('index.html#pair/googie',pairs.length+' paired studies')}${jump('index.html#trails','Visual trails')}</div>
  </section>
  ${section('03','museum','The museum collection','Browse '+number(works.length)+' works from the Cleveland Museum of Art across '+kinds.length+' categories. Open a work for its materials, palette and source credit.')}
    <div class="museum">
      <div class="works">${worksOnView}</div>
      <div class="terms"><strong>${number(researchIndex.count)}</strong><h3>Design index terms</h3><p>Look up a technique, material or motif. ${number(Object.keys(researchIndex.links).length)} works link directly to a term.</p>
      ${jump('index.html#index/pictures','Open the design index')}</div>
    </div>
    <details><summary>All museum categories <span>${kinds.length}</span></summary><ul class="kinds">${kinds.map(([name,n])=>`<li><a href="${route('works','Kind',name)}">${esc(name)} <b>${n}</b></a></li>`).join('\n')}</ul></details>
    <div class="views">${jump('directory.html#view?set=works','All museum works')}${jump('index.html#atlas','Color atlas')}${jump('index.html#drift','Drift between images')}</div>
  </section>
  ${section('04','projects','From guide to project','The library highlights '+applications+' guides with an illustrated application. Try one of these four project starters or open a discipline to see the related examples.')}
    <div class="projects">${cards}</div>
  </section>
  ${section('05','tools','The toolbox','Pick a task to start. Some tools have more than one entry. In the tool finder you can also filter by the file you want to make.')}
    <div class="tools">${toolList}</div>
    <div class="views">${jump('index.html#tools','All tools and output formats')}${jump('index.html#saved','Saved work')}${jump('examples/night-archive.html','Example website')}</div>
  </section>
  <section id="sources" aria-label="Using the library">
    <h2>Keep a copy</h2><p>Download the repository, extract the ZIP and open <code>overview.html</code> in your browser. This page works without scripts. The interactive guides and tools use JavaScript.</p>
    <div class="views">${jump('https://codeload.github.com/prisant-labs/design-style-library/zip/refs/heads/main','Download the library')}${jump('https://github.com/prisant-labs/design-style-library','Source on GitHub')}${jump('https://github.com/prisant-labs/design-style-library/blob/HEAD/catalog/gallery.md','Illustrated directory')}</div>
    <details><summary>Artwork and credits</summary>
      <p>Guide covers link below to the original records and references. AI illustrations are fictional studies. The project previews show work made with the library. The design index uses information from the <a href="https://data.getty.edu/vocabularies/docs/">Getty Art &amp; Architecture Thesaurus</a> (CC0).</p>
      ${media}
      <p><b>Risograph sequence</b> · ${esc(sequence.credit)} · ${esc(sequence.rights)}</p>
      <p>Original vector studies by the library contributors are available under the <a href="https://github.com/prisant-labs/design-style-library/blob/HEAD/LICENSE">repository license</a>.</p>
      <h3>Cleveland Museum of Art</h3><ul class="credits">${credits}</ul>
    </details>
  </section>
</main>
<footer class="wrap"><span>Design Style Library</span><a href="style-guide/index.html">Interface guide &amp; starter kit</a><a href="tour.html">Illustrated tour</a><a href="browse.html">Libraries &amp; examples</a><a href="#top">Back to top ↑</a></footer>
</body>
</html>
`
}
