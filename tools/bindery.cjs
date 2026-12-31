/* Original decorated papers for the Bindery. All coordinates are in the same
   900 × 600 sheet. Rebuild from the repository root with node tools/bindery.cjs. */
const fs=require('node:fs')
const read=file=>fs.readFileSync(file,'utf8').replaceAll('\r','')
const license=read('LICENSE').trim()
let seed
function rand(){
 seed=(Math.imul(seed,1664525)+1013904223)>>>0
 return seed/4294967296
}
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const pt=n=>Math.round(n*10)/10
const path=(d,c,attrs='')=>'<path fill="'+c+'" d="'+d+'"'+attrs+'/>'
const line=(d,c,w,attrs='')=>path(d,'none',' stroke="'+c+'" stroke-width="'+w+'"'+attrs)
const dot=(x,y,r,c)=>'<circle cx="'+pt(x)+'" cy="'+pt(y)+'" r="'+pt(r)+'" fill="'+c+'"/>'
const group=(transform,s)=>'<g transform="'+transform+'">'+s+'</g>'
const shift=(x,y,s)=>group('translate('+pt(x)+' '+pt(y)+')',s)
const bed=c=>'<rect width="900" height="600" fill="'+c+'"/>'
function tile(id,w,h,s,t=''){
 return '<defs><pattern id="'+id+'" width="'+w+'" height="'+h+'" patternUnits="userSpaceOnUse" patternTransform="'+(t||'translate(0 0)')+'">'+s+'</pattern></defs>\n'+bed('url(#'+id+')')+'\n'
}
function fibers(){
 const flecks=()=>repeat(94,()=>'M'+pt(rand()*119)+' '+pt(rand()*103)+'l'+pt(rand()*2)+' '+pt(rand()*1.3))
 return tile('flecks',119,103,line(flecks(),'#381c18',.85,' opacity=".17"')+line(flecks(),'#fff9da',1.3,' opacity=".23"'))
}

// A drop makes room for itself by moving earlier boundaries out from its center.
// The area of the surrounding annulus stays constant. Sample a ring in reverse
// insertion order, refining the edges that bend most around later drops.
function spots(){
 const drops=[]
 const colors=['#812327','#ea5233','#e88857','#f9d59a','#ffe9c2','#ff7751','#d42e1b','#e33320','#f4a72f','#c9271e']
 for(let i=0;i<170;i++){
  const r=i<35?56+rand()*57:i<76?12+rand()*38:3+rand()*16
  drops.push([rand()*960-30,rand()*660-30,r,i>=76&&i%2?'#fcdd9e':colors[Math.floor(rand()*colors.length)]])
 }
 return bed('#261d30')+drops.map(([x,y,r,c],i)=>{
  function point(t){
   let a=x+r*Math.cos(t),b=y+r*Math.sin(t)
   for(let j=i+1;j<drops.length;j++){
    const [u,v,w]=drops[j],dx=a-u,dy=b-v
    const f=Math.sqrt(1+w*w/Math.max(.001,dx*dx+dy*dy))
    a=u+dx*f;b=v+dy*f
   }
   return [a+1.5*Math.sin(b/12)+.7*Math.cos(a/4.8),b+2*Math.sin(a/19)+.8*Math.sin(b/5)]
  }
  const start=point(0),points=[start]
  function curve(t,d,a,b,depth){
   const m=point(t+d/2)
   if(depth<8&&Math.hypot(m[0]-(a[0]+b[0])/2,m[1]-(a[1]+b[1])/2)>.95){
    curve(t,d/2,a,m,depth+1)
    curve(t+d/2,d/2,m,b,depth+1)
   }else points.push(b)
  }
  const step=Math.PI/6
  for(let n=0;n<12;n++)curve(n*step,step,points.at(-1),point((n+1)*step),0)
  if(points.every(([u])=>u<0)||points.every(([u])=>u>900)||points.every(([,v])=>v<0)||points.every(([,v])=>v>600))return ''
  points.pop()
  const mid=([x,y],[a,b])=>pt((x+a)/2)+' '+pt((y+b)/2)
  const d='M'+mid(points[0],points.at(-1))+'Q'+points.map(([x,y],j)=>
   pt(x)+' '+pt(y)+' '+mid([x,y],points[(j+1)%points.length])).join(' ')+'Z'
  return path(d,c,' stroke="'+(i%3?'#291e32':'#fae3ad')+'" stroke-width="'+(i<40?2:1)+'" stroke-linejoin="round"')+'\n'
 }).join('')
}

// Follow each tooth of the comb across successive bands of floating color.
function comb(){
 const colors=['#0a373c','#54b2a8','#092e3b','#f9dab1','#c53d53','#ffd6b0','#27545c','#081e32','#529896','#f8bd74']
 const fan=repeat(9,i=>{
  const base=52*i,tilt=pt(rand()*12-6)
  return repeat(10,j=>{
   const y=base+[0,10,19,25,28,35,37,42,48,50][j]
   const curl=pt(-6+rand()*9)
   return path('M-2 '+y+'C4 '+pt(y+36+tilt)+' '+(29+curl)+' '+pt(y+65)+' 31 '+(y+79)+'C36 '+(y+47)+' 60 '+(y+57)+' 66 '+y+'V'+(y+145)+'H-2Z',colors[(j+2*(i%3))%10])
  })
 })
 return bed('#0b2a32')+tile('tines',64,312,shift(0,-156,fan),'rotate(-14) skewX(-6) scale(.98 .94)')
}

// When the leaves separate, the film breaks into a mirrored branching network.
function pulled(){
 const dark='#471826',rust='#983326',honey='#fa9864',milk='#ffe7b4'
 // A taper splits into two or three smaller tapers. Let the fine capillaries
 // bend back into the heavy paint. Each half is a separate editable group.
 function frond(x,y,dx,dy,w,level){
  const bend=(rand()-.5)*dy*.66,mid=x+dx*.33+bend
  const endX=x+dx,endY=y+dy,midY=y+dy*.65
  const xy=(x,y)=>pt(x)+' '+pt(y)
  const vein=(size,paint)=>line('M'+xy(x,y)+'Q'+xy(mid,midY)+' '+xy(endX,endY),paint,pt(size))
  const count=level===3?6:level===2?2:0
  const lobes=repeat(count,i=>{
   const t=(i+rand()*.6+.55)/(count+1)
   const u=1-t,a=2*u*t
   const sx=u*u*x+a*mid+t*t*endX,sy=u*u*y+a*midY+t*t*endY
   const side=i%2?1:-1
   return frond(sx,sy,dx*.18+side*w*(.7+rand()*1.7),dy*(.17+rand()*.36),w*.51,level-1)
  })
  return lobes+vein(w,level===1?'#9f3527':dark)+(level===1?'':vein(w*.62,rust)+vein(w*.27,honey)+vein(w*.075,milk))
 }
 function row(x,y,count,dy,width,drift){
  return repeat(count,j=>{
   const dx=(rand()-.5)*width+drift
   return frond(x+j*width,y+rand()*16,dx,dy*(.55+rand()*.65),width*.34,3)
  })
 }
 const branches=row(12,-15,10,320,60,-41)+row(54,462,7,-178,85,28)
 const crease=path('M0 0H600V13Q511 46 435 13Q330 2 260 20Q180 26 89 16Q35 9 0 21Z',dark)+
  line('M0 2Q84 20 194 9Q269 23 379 11L600 6',honey,3)
 const blot='<g stroke-linecap="round">'+branches+crease+'</g>'
 return bed('#e88a4d')+tile('ribs',67,104,repeat(26,i=>line('M0 '+i*4+'h67',rust,pt(.4+rand()),' opacity=".42"')),'rotate(12)')+
  '<defs><clipPath id="half"><rect width="600" height="450"/></clipPath></defs>'+
  shift(450,0,group('rotate(90)','<g clip-path="url(#half)">'+blot+'</g>\n')+group('matrix(0 1 1 0 0 0)','<g clip-path="url(#half)">'+blot+'</g>'))+'\n'
}

function arcs(){
 const colors=['#092c52','#5395bf','#01264c','#c2e2ed','#2f669a','#76abc3','#143555','#145592','#568cb0','#dee8dd','#477799','#0e355e','#99c4dc']
 const arc=repeat(4,n=>{
  const y=180*n
  return repeat(42,j=>{
   const top=pt(y+j*180/42),low=pt(top+111+Math.cos(j*1.2)*2)
   return path('M-1 '+low+'Q39 '+pt(top-105)+' 118 '+pt(top+5)+'Q161 '+pt(top+65)+' 181 '+low+'V'+pt(low+175)+'H-1Z',colors[(j+3*(n%2))%colors.length])
  })
 })
 return bed('#143b60')+tile('rake',360,360,shift(0,-180,arc)+shift(180,-180,arc),'skewX(-6) rotate(7)')
}

// A slightly shifted second impression keeps the little oranges clear of the stems.
function print(){
 const green='#183f36',red='#bf3721',ivory='#f3e3bf'
 const leaf=path('M0 0Q-22 -2 -20 -32Q3 -23 0 0Z',green)+line('M0 0L-15 -24',ivory,1.2)
 const twig=line('M0 19Q-1 -15 0 -52M0 -32Q7 -42 20 -45',green,2)+
  shift(0,-14,leaf+group('scale(-1 1) rotate(9)',leaf))+
  shift(0,-51,path('M0 -8L3 -3L9 -2L4 3L5 8L0 5L-5 8L-4 3L-9 -2L-3 -3Z',red))+
  dot(21,-46,5,green)
 const medallion=repeat(4,i=>group('rotate('+90*i+')',twig))+
  dot(0,0,17,ivory)+dot(2,-1,14,red)+line('M-12 -8Q-5 -18 7 -12M-10 7Q-3 17 10 10',green,1.6)+
  repeat(6,i=>group('rotate('+60*i+')',path('M0 -2L-2 -9L2 -9Z',ivory)))
 const flower=repeat(8,i=>group('rotate('+45*i+')',path('M0 -7Q-7 -19 0 -23Q7 -19 0 -7',red)+dot(0,-30,1.7,green)))+dot(0,0,3.4,green)
 const pinwheel=repeat(4,i=>group('rotate('+90*i+')',line('M-4 -4L-31 -31',red,1.15,' stroke-dasharray="1.5 3"')+dot(-9,-9,2,green)))
 return bed(ivory)+tile('stamp',146,146,shift(73,73,medallion)+
  shift(0,73,pinwheel)+shift(73,0,pinwheel)+shift(73,146,pinwheel)+shift(146,73,pinwheel)+
  shift(0,0,flower)+shift(0,146,flower)+shift(146,146,flower)+shift(146,0,flower),'translate(1 -2) rotate(-1.3)')
}

function gilt(){
 const foil='#e5ac4d',gold='#ffda76',plum='#3d142f',dark='#701d30'
 const stem='M0 150Q90 -50 180 150T360 150M0 150Q90 350 180 150T360 150'
 const curl='M60 200C124 265 16 307 25 251Q32 228 47 252Q49 263 37 262M102 247Q144 253 141 204Q117 214 131 227'
 const sprouts=line(curl,gold,3)+repeat(5,j=>dot(78+j*6,269-j*4,1.8,foil))
 const leaf=path('M0 0C-7 -18 -42 -15 -43 -85C-29 -72 22 -62 0 0',foil,' stroke="'+plum+'" stroke-width="3"')+
  line('M0 -3Q-8 -46 -37 -77M-5 -17L-20 -25M-10 -34L-31 -46M-19 -53L-37 -62M-4 -21L0 -44M-13 -45L-15 -58',dark,2)+
  line('M-1 -7Q-2 -48 -34 -69',gold,1.6)
 const petal=path('M0 0C-5 -29 -53 -46 -23 -78Q-15 -84 -10 -75Q0 -94 10 -75Q25 -92 28 -68C32 -35 10 -32 0 0Z',foil,' stroke="'+plum+'" stroke-width="3"')+
  line('M-3 -20Q-16 -63 -22 -64M-6 -34Q-5 -46 -11 -62M2 -22Q-4 -61 1 -74M6 -30Q13 -57 21 -63',dark,2)+
  line('M0 -15Q-21 -55 -16 -73M4 -20L10 -67M18 -50L23 -69',gold,2)
 const bloom=repeat(8,i=>group('rotate('+45*i+')',petal))+dot(0,0,19,plum)+
  repeat(11,i=>group('rotate('+i*32.7+')',dot(0,13,3,gold)))+dot(0,0,6,foil)
 const vine=line(stem,foil,8)+line(stem,gold,2)+sprouts+group('rotate(180 180 150)',sprouts)+
  shift(180,150,group('rotate(51)',leaf)+group('rotate(231)',leaf))+
  shift(90,100,bloom)+shift(270,200,group('rotate(22)',bloom))+
  shift(60,238,group('rotate(100) scale(.74)',leaf))+
  shift(300,62,group('rotate(-80) scale(.74)',leaf))+
  shift(215,27,path('M-23 1Q0 -3 0 -22Q0 1 20 1Q0 3 0 24Q0 1 -23 1',foil))+
  shift(149,270,path('M-23 1Q0 -3 0 -22Q0 1 20 1Q0 3 0 24Q0 1 -23 1',foil))
 return bed(plum)+tile('brocade',360,300,vine,'rotate(8) scale(1.12)')+
  '<defs><linearGradient id="light" x2=".95" y2=".25"><stop stop-color="#1c1235" stop-opacity=".45"/><stop offset=".32" stop-color="#ffdd88" stop-opacity=".12"/><stop offset=".46" stop-color="#171031" stop-opacity=".38"/><stop offset=".83" stop-color="#220b18" stop-opacity="0"/><stop offset="1" stop-color="#ffbe48" stop-opacity=".18"/></linearGradient></defs>'+bed('url(#light)')
}

const papers=[
 ['spot-marbling','Spot Marbling','Rounds of vermilion and ocher crowded into a web of dark veins and scattered with pale drops.',spots],
 ['nonpareil','Nonpareil Marbling','Rows of fine turquoise, peach and dark ink sweep diagonally into the close teeth of a comb.',comb],
 ['pulled-paste','Pulled Paste Paper','Rust and honey branches radiate from a dark central crease, meeting their reflection across it.',pulled],
 ['combed-paste','Combed Paste Paper','Large scallops of midnight blue thin out into a fan of lighter blue streaks before each crest.',arcs],
 ['italian-block','Italian Block Paper','Red oranges with green leaves repeat over ivory paper. Small red flowers sit between the fruit.',print],
 ['dutch-gilt','Dutch Gilt Paper','Large gold flower heads nod along a winding stem with engraved leaves on a plum ground.',gilt]
]
for(const [index,[key,title,desc,draw]] of papers.entries()){
 seed=index+2026
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600" viewBox="0 0 900 600">\n<title>'+title+
  '</title>\n<desc>'+desc+'</desc>\n<metadata>'+license+'</metadata>\n'+draw()+fibers()+'</svg>\n'
 const file='assets/vectors/'+key+'.svg'
 if(process.argv.includes('--check')){
  if(read(file)!==svg)throw Error('Stale '+file+'. Run node tools/bindery.cjs')
 }else fs.writeFileSync(file,svg)
 console.log(file,svg.length)
}
