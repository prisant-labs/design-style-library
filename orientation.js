/* Shared by the app and the standalone library chooser. All copy and routes
   here are editorial data. Do not interpolate user text or URL parameters. */
const orientation=(()=>{
 const views=[
  ['explore','Explore','Start with a mood, material or visual detail.','Try “quiet paper” or start from an image. Open a picture for its style guide and a starting recipe.','swiss-style y2k art-nouveau'],
  ['atlas','Atlas','See every style guide on a map.','Arrange the map by color or detail. Pick two points and follow a path between them.','rotulo streamline planisphere'],
  ['drift','Drift','Start with one picture you love.','Choose a neighbor or set a second picture as your destination. Follow a visual resemblance across styles and museum works.','swan cyano y2k'],
  ['trails','Trails','Learn one visual idea in five stops.','Choose a guided sequence. Read what changes at each stop, branch from a favorite or compare the first, middle and last.','natural cabinet radar'],
  ['mixer','Mixer','See what a style does to your content.','Choose a format and edit the text. Keep one ingredient, swap the rest and take away a brief or a prototype.','news synth map'],
  ['index','Index','Find the word for a technique or material.','Search the art vocabulary, then look for an illustrated entry. Follow its source to see the term in a museum work.','mezzotint chintz rinpa'],
  ['library','Libraries','Choose how you want to browse.','Filter a brief in Directory, scan a wall of images in Moodboard or read entries side by side with the list in Catalog.','art-deco riso concrete'],
  ['tools','Tools','Have something to make?','Pick a project to try three variations or filter by output. Open How it works on a card before you start.','bottle-form sky-shape wood']
 ]
 const tools={
  compose:['Compare three poster layouts with the same words.','Type a short title and move one slider. Use Platform test to judge it at a distance, then save the printable folio.'],
  room:['See how a color changes when it fills a room.','Pick the wall, chair or vase and sample a painting. Save a board with the palette and source. Check actual finishes in your light.'],
  vessel:['Judge a ceramic silhouette beside familiar objects.','Change the body width, then switch to At scale. Export the model for 3D work or the section for a measured drawing.'],
  values:['Practice spotting light and shadow before details.','Build the study in passes. Paint a sketch, compare the two in Overlay and download them together or separately.'],
  bindery:['Find a pattern that survives a fold.','Add your label and move the pattern across the spine. Print the jacket at actual size and test the fit.'],
  atlas:['Find connections across the whole map.','Choose a lens, mark two endpoints and print the route to keep its intermediate steps.'],
  icon:['Make a symbol legible at a tiny scale.','Try a silhouette in the pixel grid. Check the empty spaces and export a transparent SVG.'],
  night:['Build a palette from a museum collection.','Pin a work and follow a color into a new drawer. Download the color index to revisit the palette and sources.'],
  mixer:['Try a visual direction on a real project.','Edit your content once. Switch between web, app and PDF views and export a design brief with the ingredients.'],
  inks:['See the third color two inks can make.','Move the plates a little out of register. Compare the overlap, then download the separate plates.'],
  clues:['Find a style when words get in the way.','Choose the pictures that feel closest. Refine the matches by isolating a quality such as texture.'],
  layers:['Find the shapes that hold a drawing together.','Hide the top layers until the picture stops reading. Bring one back and save just the visible shapes.'],
  'print-room':['See your own headline in an illustrated design.','Choose a print, replace the sample text and check the lettering at full size before downloading.'],
  five:['Build a shortlist with real variety.','Filter Styles and choose Try one brief. Lock a palette to compare layouts, then take up to three finalists into Compare.'],
  clock:['Try type that needs to work while it changes.','Set a destination and time. Check the changing digits and save a working HTML clock.'],
  diagrams:['See the geometry beneath two museum objects.','Drag a divider to reveal both drawings. Follow one repeated shape and save the diagram.'],
  program:['Test whether a folded piece reads in order.','Enter the event details, follow the panels from cover to running order and print a folding proof.'],
  picture:['Find styles that resemble part of a reference.','Frame a detail and choose Why? on a match. Try Ignore color to compare light and edges. Your file stays in this tab.'],
  compare:['Judge up to three styles on the same content.','Add choices from their guides, then switch format. Watch which layout still works with your longest line.'],
  ridge:['Turn a drawn contour into a series of numbers.','Move points along the ridge. Compare the line with the punched pattern and download the coordinates as CSV.'],
  trails:['Follow a short lesson through five styles.','Read the observation at each stop and branch where your eye catches something unexpected. Save all five to revisit.'],
  pairs:['Discover what two different pictures share.','Follow the traces, then switch parts between the two and save an editable drawing.'],
  drift:['Reach an unexpected style by visual association.','Start from a picture. Choose Why? to compare it with a neighbor, try Ignore color or set an endpoint for a bridge.'],
  index:['Check the meaning of a design term.','Look up a material or technique. Try an illustrated term to see an example and follow the vocabulary source.']
 }
 // Match only known stops. A tour link carries the stop, never personal input.
 const source=new URLSearchParams(location.search).get('tour')
 const stop=[
  ['explore','Explore'],['drift','Drift'],['studies','Object studies'],['trails','Trails'],
  ['compare','Compare'],['mixer','Mixer'],['index','Index'],['vessel','Vessel studio'],
  ['values','Value studio'],['profiles','Style profiles'],['media','Across media'],
  ['atlas','Atlas'],['libraries','Libraries'],['tools','Tools'],['projects','Projects']
 ].find(([id])=>id===source)
 const back=stop?'<a class="wayBack" href="tour.html#'+stop[0]+'">← Back to the tour · '+stop[1]+'</a>':''
 const examples='<div class="wayExamples" role="navigation" aria-label="Illustrated tour examples">'+
  '<b>Try a tour example</b><a href="tour.html#atlas">Print an Atlas field sheet</a>'+
  '<a href="tour.html#libraries">Filter a shortlist</a><a href="tour.html#tools">Edit a poster</a></div>'
 function missingGuide(){
  const note=document.createElement('div')
  note.className='wayNotice'
  note.tabIndex=-1
  note.setAttribute('role','group')
  note.setAttribute('aria-labelledby','guideNotice')
  note.innerHTML='<span id="guideNotice"><b>We couldn’t find that guide.</b> Try a style name, mood or material.</span>'+
   '<button type="button" class="black">Search styles</button><a href="#index" class="outline">Open the index</a>'
  document.getElementById('content').prepend(note)
  note.querySelector('button').onclick=()=>{
   note.remove()
   const field=document.getElementById('query')
   field.focus()
   field.select()
  }
  note.focus()
 }
 function layouts(page){
  if(!document.getElementById('bar')||!['explore','library'].includes(page))return ''
  const current=page==='library'?document.documentElement.dataset.library:'explore'
  const labels={explore:'Grid',directory:'Directory',wall:'Moodboard',catalog:'Catalog'}
  return '<div class="layoutLinks" role="navigation" aria-label="Library views">'+Object.entries(labels).map(([key,label])=>{
   if(current===key)return '<strong aria-current="page">'+label+'</strong>'
   const file=key==='explore'?'index.html':key+'.html'
   const attr=page==='library'&&key!=='explore'?'data-view-link':'data-layout'
   return '<a '+attr+'="'+key+'" href="'+file+'">'+label+'</a>'
  }).join('')+'</div>'
 }
 function render(page){
  const key=location.hash.split('/')[1]
  const special={cabinet:'night','art-deco':'program',riso:'inks',teletext:'icon','punch-card':'ridge','split-flap':'clock'}
  if(page==='lesson'||page==='pair')page=(Object.hasOwn(special,key)&&special[key])||
   (page==='pair'?(LIBRARY.pairs.find(pair=>pair.key===key)?.diagram?'diagrams':'pairs'):page)
  const root=document.getElementById('orientation')
  const here=views.find(v=>v[0]===page)
  const hint=here?.[2]||tools[page]?.[0]||(page==='tools'?'Start with a project or search for what you want to make.':'')
  if(!hint){root.dataset.page='';root.innerHTML=back;return}
  if(root.dataset.page===page&&root.firstElementChild)return
  root.dataset.page=page
  const chooser=!!here||page==='tools'
  const label=chooser?'Which view?':'How to use this tool'
  const switcher=layouts(page)
  root.innerHTML=back+switcher+'<details class="way"><summary><span>'+hint+'</span><b>'+label+'</b></summary><div></div></details>'
  const details=root.querySelector('details')
  if(switcher){
   details.firstElementChild.setAttribute('aria-label','Which view?')
   details.addEventListener('keydown',ev=>{
    if(ev.key==='Escape'&&details.open){
     ev.preventDefault();details.open=false;details.firstElementChild.focus()
    }
   })
   details.addEventListener('focusout',ev=>{
    if(ev.relatedTarget&&!details.contains(ev.relatedTarget))details.open=false
   })
  }
  details.ontoggle=()=>{
   const box=details.lastElementChild
   if(!details.open){box.replaceChildren();return}
   if(!chooser){box.innerHTML='<p>'+tools[page][1]+'</p>';return}
   const prefix=document.getElementById('bar')?'':'index.html'
   const entries=views.map(([key,name,question,tip,art])=>{
    const href=key==='library'?'browse.html':prefix+'#'+key
    const strip=art.split(' ').map(id=>'<img alt="" src="assets/covers/'+id+'.webp">').join('')
    const body='<span class="wayStrip">'+strip+'</span><span><strong>'+name+(page===key?' · Here':' ↗')+'</strong><b>'+question+'</b>'+tip+'</span>'
    return page===key?'<div aria-current="page">'+body+'</div>':'<a href="'+href+'">'+body+'</a>'
   })
   box.innerHTML=(switcher?'<p>'+hint+'</p>':'')+examples+'<div class="wayList">'+entries.join('')+'</div>'
  }
 }
 return {render,tools,missingGuide}
})()
