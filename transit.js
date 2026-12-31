// One ordered line, without inventing geographic distance or transfers.
// Keep each segment in the same six-record bank as the instrument keys.
function transitLine(rs,idx,medium,scenario){
 if(!rs.length)return ''
 const print=medium==='p',start=Math.floor(idx/6)*6
 const segment=rs.slice(start,start+6),n=segment.length
 const middle=Math.ceil(n/2),bend=middle*60
 // Descend between a high label and a low one, ascend between a low and a high.
 const descend=middle%2===1
 const path='M30 '+(descend?32:50)+' H'+(bend-10)+' L'+(bend+10)+(descend?' 50':' 32')+' H'+(n*60-30)
 const track=n<2?'':'<svg viewBox="0 0 '+n*60+' 82" preserveAspectRatio="none" aria-hidden="true">'+
  '<path d="'+path+'" vector-effect="non-scaling-stroke"/></svg>'
 const stops=html(segment,([name,meta],offset)=>{
  const i=start+offset
  const label=['Stop '+pad(i),name,meta].filter(Boolean).join(' · ')
  const short=scenario==='Field survey · 200'?e(meta).replace(' / ','<br>'):e(name||meta||'Stop '+pad(i))
  const text='<span class="lineDot">'+pad(i)+'</span><span class="lineName" dir="auto">'+short+'</span>'
  const low=descend?offset>=middle:offset<middle
  const cls='lineStop'+(low&&n>1?' low':'')+(offset%2?' below':'')
  const current=i===idx?'aria-current="step"':''
  return print?'<span data-id="'+i+'" class="'+cls+'" '+current+'>'+text+'</span>':btn('entry',text,cls,i,label,current)
 })
 const jump=(id,back)=>btn('entry',back?'← Prior':'Next →',back?'lineBack':'lineForward',id,
  (back?'Previous':'Next')+' stretch of stops',id<0||id>=rs.length?'disabled':'')
 const pager=rs.length>6&&!print?'<div class="linePager">'+jump(start-1,true)+'<span>'+
  (n===1?pad(start):pad(start)+'–'+pad(start+n-1))+' / '+rs.length+'</span>'+jump(start+n,false)+'</div>':''
 return '<div class="routeStrip" role="group" aria-label="Stops in reading order">'+
  '<div class="lineMap" style="--stops:'+n+'">'+track+'<div class="lineNodes">'+stops+'</div></div>'+pager+
  (print?'':'<button class="lineJump" data-act="entry" hidden></button>')+'</div>'
}

function transitReference(scenario){
 return scenario==='Your content'?'§ ':'p. '
}

function transitNext(rs,idx,scenario){
 if(!rs.length||rs.length>12)return ''
 const end=idx===rs.length-1
 const name=end?'Back to index':rs[idx+1][0]||rs[idx+1][1]||'Stop '+pad(idx+1)
 return '<div class="onward"><span>'+(end?'↶':'Next →')+'</span><b dir="auto">'+e(name)+'</b><span>'+transitReference(scenario)+(end?'01':pad(idx+2))+'</span></div>'
}

// This function also travels with the standalone proof. The ticket contains
// one window of labels and metadata, never the notes, project data or images.
async function routeTicket(project,index,colors,stock,css=''){
 const start=Math.floor(index/6)*6,rows=project.records.slice(start,start+6)
 const h=300+80*rows.length,base=h-119
 const at=n=>String(n+1).padStart(2,'0')
 const safe=value=>String(value).replace(/[\u0000-\u001f\ufffe\uffff]/g,' ').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 const {display,ink,paper,accent,marked}=colors
 const [sheet,pen]=stock?['#fff9eb','#23241e']:[paper,ink]
 const ctx=document.createElement('canvas').getContext('2d')
 const faces=[display,'DM','DMMono']
 await Promise.allSettled(faces.map(name=>document.fonts.load('16px '+name)))
 function lettering(x,y,text,size,length,family,weight,fill){
  return '<text x="'+x+'" y="'+y+'" font-family="'+family+'" font-size="'+size+'" font-weight="'+weight+'" textLength="'+length+'" lengthAdjust="spacingAndGlyphs" fill="'+fill+'">'+safe(text)+'</text>'
 }
 // Fixed-width identifiers must survive platforms that round each glyph.
 // Fit the entire number to its cell. Only project labels can ellipsize.
 const code=(x,y,text,size,fill=pen,weight=500)=>
  lettering(x,y,text,size,Math.round(size*.6*text.length),'DMMono,monospace',weight,fill)
 // Use actual glyph widths. Cap work on very long imported strings.
 const type=(x,y,str,size,width,font='DMMono',weight=500,fill=pen)=>{
  const family=font+(font==='DMMono'?',monospace':font==='DM'?',sans-serif':',serif')
  ctx.font=weight+' '+size+'px '+family
  const original=String(str||'')
  const chars=Array.from(original.slice(0,180).replace(/[\uD800-\uDBFF]$/,''))
  const measure=t=>ctx.measureText(t).width
  let short=chars.length>0&&original.length>180
  while(chars.length&&measure(chars.join('')+(short?'…':''))>width){chars.pop();short=true}
  const text=chars.join('')+(short?'…':'')
  if(!text)return ''
  const length=Math.max(1,Math.min(width,Math.ceil(measure(text))))
  return lettering(x,y,text,size,length,family,weight,fill)
 }
 const fontData=css?css.split('\n').filter(s=>s.startsWith('@font-face{')&&faces.some(f=>s.includes('font-family:'+f+';'))).join('\n'):''
 const notices=css.match(/\/\* Font notices[\s\S]*?\*\//)?.[0]||''
 const style=fontData?'<style><![CDATA['+fontData+'\n'+notices+']]></style>':''
 const ring=(x,y,r,fill,stroke='none',weight=0)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+weight+'"/>'
 const strip=(x,y,w,height,fill)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+height+'" fill="'+fill+'"/>'
 const rule=(x,y,w,stroke,weight=1)=>'<path d="M'+x+' '+y+'h'+w+'" stroke="'+stroke+'" stroke-width="'+weight+'"/>'
 const range=at(start)+(rows.length===1?'':'–'+at(start+rows.length-1))
 const place='STOP '+at(index)+' / '+at(project.records.length-1)
 const title=type(23,114,project.title,48,302,display,700)
 const midpoint=Math.ceil(rows.length/2)
 const x=i=>i<midpoint?45:69
 const y=i=>190+i*80
 let route=''
 if(rows.length>1){
  const bend=y(midpoint-1)+28
  route='<path d="M45 190V'+bend+'l24 24V'+y(rows.length-1)+'" stroke="'+pen+'" stroke-width="6" fill="none"/>'
 }
 const stops=rows.map(([name,meta],i)=>{
  const active=i+start===index,a=x(i),b=y(i),left=a+33
  return '<g>'+ring(a,b,18,active?accent:sheet,pen,3)+
   (active?ring(a,b,24,'none',pen,2):'')+
   code(a-(i+start<99?9:13.5),b+5,at(i+start),15,active?marked:pen,600)+
   type(left,b-1,name||'Stop '+at(i+start),21,325-left,'DM',active?850:600)+
   type(left,b+21,meta,14,325-left)+(i<rows.length-1?rule(103,b+40,222,pen,.65):'')+'</g>'
 }).join('')
 const punch=Array.from({length:rows.length},(_,i)=>ring(27+i*23,base+89,6,i===index-start?accent:pen,sheet,1.2)).join('')
 const teeth=Array.from({length:30},(_,i)=>strip(27+i*10,19,2,i%5===0?14:6,pen)).join('')
 const dial=Array.from({length:24},(_,i)=>'<path d="M0 -29v'+(i%4===0?8:4)+'" transform="rotate('+i*15+')" stroke="'+sheet+'" stroke-width="1.7"/>').join('')
 const sweep=rows.length===1?0:Math.round(-135+270*(index-start)/(rows.length-1))
 const dialArt='<g transform="translate(292 '+(base+62)+')">'+dial+ring(0,0,18,accent)+
  '<path d="M0 1V-16" stroke="'+marked+'" stroke-width="3.5" transform="rotate('+sweep+')"/></g>'
 const edge='M3 3H347V'+(base-10)+'a10 10 0 0 0 0 20V'+(h-3)+'H3V'+(base+10)+'a10 10 0 0 0 0-20Z'
 return '<svg xmlns="http://www.w3.org/2000/svg" width="70mm" height="'+h/5+'mm" viewBox="0 0 350 '+h+'" role="img">'+
  '<title>Route ticket · '+place+'</title>'+style+
  '<path d="'+edge+'" fill="'+sheet+'"/>'+teeth+code(23,56,'ROUTE / '+range,16)+
  strip(235,34,91,27,accent)+code(245,53,'Nº '+at(index),16,marked)+title+
  rule(24,130,302,pen,2)+rule(24,136,302,pen)+route+stops+
  '<path d="M13 '+base+'H337a10 10 0 0 0 10 10V'+(h-3)+'H3V'+(base+10)+'a10 10 0 0 0 10-10Z" fill="'+pen+'"/>'+
  '<path d="M22 '+(base-6)+'H328" stroke="'+pen+'" stroke-dasharray="3 5"/>'+
  code(23,37+base,place,15,sheet)+
  type(23,66+base,project.records[index][0]||'Stop '+at(index),23,224,'DM',750,sheet)+punch+dialArt+
  '<path d="'+edge+'" fill="none" stroke="'+pen+'" stroke-width="4"/></svg>'
}

function openTicket(){
 const data=project(),colors=tokens(S.mix)
 if(!data.records.length)return
 const stops=data.records.map(([name,meta],i)=>[i,pad(i)+' · '+(name||meta||'Untitled')])
 const at=data.records[S.selected]?S.selected:0
 show('Route ticket',
  '<div class="ticketDesk"><div id="ticketPrint"></div><div class="ticketPanel">'+
  '<h3>Keep your place</h3><p>Print a 70 mm wide bookmark for this part of your route. The dial points to your stop.</p>'+
  '<label>Highlight a stop<select id="ticketStop">'+options(stops,at)+'</select></label>'+
  '<label>Paper<select id="ticketStock"><option value="light">Ivory</option><option value="match">Match the project</option></select></label>'+
  '<div class="line">'+btn('ticketSave',icon('download')+'Save SVG','black')+btn('print','Print','outline')+'</div>'+
  '<small>Print at actual size. The ticket includes up to six names and details. Long labels are shortened. Your notes stay off the ticket.</small></div></div>','ticketDialog')
 const preview=$('#ticketPrint'),stop=$('#ticketStop'),stock=$('#ticketStock')
 const render=async css=>routeTicket(data,+stop.value,colors,stock.value==='light',css)
 async function update(){
  preview.innerHTML=await render()
 }
 stop.onchange=stock.onchange=update
 $('[data-act=ticketSave]',modal).onclick=async()=>{
  try{download('design-style-library-ticket.svg',await render((await fetchKit()).css),'image/svg+xml')}
  catch(err){toast(err.message)}
 }
 update()
}
