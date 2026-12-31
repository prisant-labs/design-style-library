/* Original drawings for Signal systems. Used by tools/signals.cjs and the live editors.
   Coordinates are shared with the guide covers and with the two comparison traces. */
function createSignalArt(){
 const keys=['teletext','one-bit','split-flap','seven-segment','punch-card','light-pen']
 const lamp=[
  '.......##.......',
  '......####......',
  '#....######....#',
  '.##..........##.',
  '.....#.##.#.....',
  '###..#.##.#..###',
  '....########....',
  '.##..######..##.',
  '#....##..##....#',
  '.....######.....',
  '....########....',
  '....##....##....',
  '...###....###...',
  '..############..',
  '################'
 ].join('').replaceAll('#','1').replaceAll('.','0')
 const presets={
  teletext:{bits:lamp},
  'split-flap':{hour:18,minute:36,name:'EAST BAY'},
  'punch-card':{points:[2,3,6,4,5,8,7,4,2,3,5,1],index:5}
 }
 const fresh=k=>JSON.parse(JSON.stringify(presets[k]))
 const times=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
 const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const rect=(x,y,w,h,c,r=0,a='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" rx="${r}" ${a}/>`
 const circle=(x,y,r,c,a='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${a}/>`
 const path=(d,c,a='')=>d?`<path d="${d}" fill="${c}" ${a}/>`:''
 const wire=(d,c,w=2,a='')=>path(d,'none',`stroke="${c}" stroke-width="${w}" ${a}`)
 const group=(s,t,a='')=>`<g transform="${t}" ${a}>${s}</g>`
 const mono='Courier New,monospace',sans='Arial,sans-serif'
 const type=(s,x,y,size,c,track=0,face=mono,anchor='start',a='')=>`<text x="${x}" y="${y}" fill="${c}" font-size="${size}" font-family="${face}" font-weight="bold" letter-spacing="${track}" text-anchor="${anchor}" ${a}>${esc(s)}</text>`
 const grad=(name,...colors)=>`<linearGradient id="${name}" x2="0" y2="1">${colors.map((c,i)=>`<stop offset="${+(i/(colors.length-1)).toFixed(6)}" stop-color="${c}"/>`).join('')}</linearGradient>`
 const pad=n=>String(n).padStart(2,'0')
 const clock=({hour,minute})=>pad(hour)+':'+pad(minute)
 const dest=s=>s.toUpperCase().replace(/[^A-Z0-9 -]/g,'').slice(0,8).trim()||'PORT'
 const block=(x,y,w,h)=>`M${x} ${y}h${w}v${h}h-${w}Z`
 function pixels(bits,ink,first=0,last=15){
  return path(times(240,i=>{
   const y=Math.floor(i/16)
   return bits[i]==='1'&&y>=first&&y<last?block(i%16,y,1,1):''
  }),ink,'shape-rendering="crispEdges"')
 }
 function teletext({bits}){
  const ink='#060721',cream='#fffcdb',blue='#102490',gold='#ffea32',cyan='#29e9eb',pink='#f873e6'
  const banner=rect(0,0,900,600,ink)+type('P307',38,48,32,cream,1)+type('NORTH COAST',188,48,32,cyan,2)+
   type('TUE  05:49',866,48,32,gold,2,mono,'end')+rect(36,69,828,73,blue)+
   type('COAST WATCH',51,127,62,gold,6,sans)+times(6,i=>rect(663+i*32,120-i*8,24,13+i*8,cyan))
  const palette=[gold,cream,cream,pink,cyan]
  const mosaic=group(times(5,i=>pixels(bits,palette[i],i*3,i*3+3)),'translate(54 172) scale(22)')
  const text=group(type('SEA STATE',0,29,37,cyan,2)+type('FAIR',0,84,56,cream,4)+
   type('Visibility',0,136,28,gold)+type('12 km',365,136,28,cream,0,mono,'end')+
   type('Wind',0,174,28,gold)+type('NW  4',365,174,28,cream,0,mono,'end')+
   rect(0,204,365,5,blue)+type('NEXT TIDE',0,252,33,cyan,2)+type('06:18',0,318,64,cream,3),'translate(483 169)')
  return banner+mosaic+text+
   times(3,i=>path(times(7,j=>block(42+j*55+(i%2)*16,510+i*8,34,5)),i===1?cyan:blue))+
   rect(36,545,828,3,cream)+type('301 HOME',43,584,29,pink,1)+type('308 PORTS',322,584,29,gold,1)+type('310 RADAR',677,584,29,cyan,1)
 }
 function bitmap({bits}){
  const paper='#fff2d1',ink='#171f29',accent='#ee6325',grid='#9ab5a2'
  const icon=(x,y,n,c)=>group(pixels(bits,c),`translate(${x} ${y}) scale(${n})`)
  const graphite=wire(times(17,i=>`M${58+30*i} 76v450`)+times(16,i=>`M58 ${76+30*i}h480`),grid,1)
  const marks=times(4,i=>group(wire('M-8 0H8M0-8V8',ink,2),`translate(${i%2?554:42} ${i>1?542:60})`))
  const reversal=rect(596,76,247,246,ink)+icon(623,108,12,paper)+rect(596,322,247,43,accent)+
   type('REVERSE',719,351,21,ink,3,mono,'middle')
  return rect(0,0,900,600,paper)+graphite+marks+icon(58,76,30,ink)+
   reversal+type('16 × 15',595,434,54,ink,-2,sans)+type('ONE BIT',599,472,22,ink,4)+
   wire('M596 497H843',ink,3)+icon(601,516,1,ink)+icon(636,509,2,ink)+icon(692,502,3,ink)+
   type('1  2  3',843,532,17,ink,0,mono,'end')+type('SQUARE GRID / FIG. 1',58,572,19,ink,2)
 }
 function flap(data){
  const ink='#161c20',white='#f8efd8',orange='#ffbd45',rim='#9ca8a2'
  const defs='<defs>'+grad('frame','#d3d6bd','#667679','#b4b4a8')+grad('top','#43484b','#272e34')+grad('bottom','#34393c','#23262a')+
   grad('sun','#ffc852','#e58a2b')+'</defs>'
  function tiles(s,x,y,count,warm=false){
   const w=count===5?51:54
   const row=times(count,i=>{
    const left=x+i*w,letter=s[i]||' '
    return rect(left,y,w-4,48,warm?'url(#sun)':'url(#top)',4)+
     rect(left,y+48,w-4,49,warm?orange:'url(#bottom)',4)+
     (letter.trim()?type(letter,left+(w-4)/2,y+74,70,warm?ink:white,0,sans,'middle','textLength="35" lengthAdjust="spacingAndGlyphs"'):'')
   })
   return row+rect(x,y+47,count*w-4,4,'#0a0e12')+
    path(times(count,i=>block(x+i*w,y+42,4,15)+block(x+i*w+w-8,y+42,4,15)),ink)
  }
  const later=offset=>{
   const t=(data.hour*60+data.minute+offset)%1440
   return clock({hour:Math.floor(t/60),minute:t%60})
  }
  const rows=[[clock(data),dest(data.name),'GO'],[later(29),'NARROWS','--'],[later(98),'JETTY','--']]
  const board=rows.map(([time,name,pier],i)=>{
   const y=176+i*111
   return tiles(time,55,y,5)+tiles(name,327,y,8)+tiles(pier,778,y,2,i===0)
  }).join('')
  const frame=rect(0,0,900,600,'#406565')+wire(times(14,i=>`M${i*72} 0v600`)+'M0 298h900','#264444',4)+
   rect(16,44,868,524,'#18282b',17)+rect(13,31,874,518,'url(#frame)',14)+rect(24,42,852,494,ink,9)+
   rect(39,56,822,62,orange,2)+type('FERRY',57,101,41,ink,2,sans)+
   path('M776 84H817L805 72H815L831 88L815 104H805L817 92H776Z',ink)+
   type('DEPARTURES',247,101,41,ink,1,sans)+
   type('TIME',55,158,19,rim,3)+type('TO',327,158,19,rim,3)+type('CALL',766,158,19,rim,1)
  return defs+frame+group(board,'translate(0 0) scale(.97 1)')+
   times(4,i=>circle(i%2?877:23,i>1?539:42,4,'#475053'))
 }
 function segments(data){
  const ink='#201a23',cream='#ffe4aa',orange='#f04d25',dim='#572622'
  const defs='<defs>'+grad('desk','#f04321','#fe7436')+grad('shell','#fff2cd','#d5a76d')+
   grad('face','#17141b','#301a21')+'<filter id="glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6"/></filter></defs>'
  const body=rect(0,0,900,600,'url(#desk)')+path('M-50 598L108 410H800L1070 590L897 620Z','#b33220')+
   rect(129,456,96,44,ink,11)+rect(665,456,96,44,ink,11)+rect(163,117,161,41,ink,10)+
   rect(628,94,93,48,'#912820',14)+rect(620,88,106,41,ink,10)+
   rect(49,135,802,357,'#682821',63)+rect(42,120,816,353,'url(#shell)',62,`stroke="${ink}" stroke-width="7"`)+
   rect(64,143,772,298,ink,46)+rect(80,160,740,266,'url(#face)',35,'stroke="#8b4530" stroke-width="3"')
  // a through g in display order, from the top clockwise, with g across the middle.
  const digit=s=>{
   const bars=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'][Number(s)]
   const h=y=>`M16 ${y}l11 -11h70l11 11l-11 11h-70Z`
   const v=(x,y)=>`M${x} ${y}l11 11v53l-11 11l-11 -11v-53Z`
   const paths=[h(0),v(111,6),v(111,96),h(176),v(13,96),v(13,6),h(88)]
   const lit=paths.filter((_,i)=>bars.includes('abcdefg'[i])).join('')
   return path(paths.join(''),dim)+path(lit,orange,'filter="url(#glow)"')+path(lit,'#ff6a36')+
    wire(lit,'#ffb655',1.6,'opacity=".76"')
  }
  const digits=times(4,i=>group(digit(clock(data).replace(':','')[i]),`translate(${[131,281,510,660][i]} 204) skewX(-6)`))
  const colon=circle(449,256,11,orange)+circle(441,333,11,orange)
  return defs+body+digits+colon+type('24 HOUR',98,553,26,cream,3,sans)+
   type(clock(data),805,553,35,cream,4,mono,'end')+times(12,i=>rect(362+i*16,528,6,26,'#8e321e',3))
 }
 // This card uses a teaching scale of 12 decimal observations, not machine-readable data.
 const dots=['0e11131519110e','040c040404040e','0e11010204081f','1e01010601111e','02060a121f0202',
  '1f10101e01011e','0608101e11110e','1f010204080808','0e11110e11110e','0e11110f01020c']
 function matrix(n,x,y){
  const rows=dots[n].match(/../g)
  return times(7,j=>times(5,i=>parseInt(rows[j],16)&(16>>i)?circle(x+i*6,y+j*6,2.5,'#222e35'):''))
 }
 function card({points}){
  const paper='#f7d5a0',ink='#202c36',red='#b73326',rule='#ce9155'
  const outline='M44 91L84 51H856V546H44Z'
  const slots=points.map((n,i)=>block(125+58*i,449-30*n,30,15)).join('')
  const backing=rect(0,0,900,600,'#21857a')+path('M0 0H291L900 450V600H606L0 150Z','#2c9d89')+
   group(path(outline,'#213e3c')+rect(97,93,712,410,ink),'translate(-13 10) rotate(-5 450 300)')+
   group(path(outline,ink),'translate(5 10)')
  const form=path(outline+slots,paper,'fill-rule="evenodd"')+rect(85,51,50,57,red)+
   type('RIDGE SURVEY',158,93,38,ink,1,sans)+type('FIELD  /  12',815,88,20,red,2,mono,'end')+
   wire('M44 109H856M44 174H856M44 479H856M44 483H856',red,3)+
   wire(times(13,i=>`M${111+i*58} 111V515`)+times(9,i=>`M111 ${201+i*30}H807`),rule,1)
  const marks=times(10,j=>type(9-j,80,194+j*30,22,red,0,mono,'middle')+type(9-j,828,194+j*30,22,red,0,mono,'middle'))+
   points.map((n,i)=>{
    const x=140+i*58
    return matrix(n,x-12,124)+type(pad(i+1),x,513,19,ink,1,mono,'middle')+
     times(10,j=>9-j===n?'':type(9-j,x,192+j*30,15,'#996333',0,mono,'middle'))
   }).join('')
  return backing+form+marks+rect(44,527,812,8,red)
 }
 function pen({points,index,hidden}){
  const ink='#12132c',bright='#b7ffed',cyan='#62d9ff',purple='#d17eff'
  const defs='<defs>'+grad('screen','#22194a','#0e1729')+grad('handle','#f6dbd1','#aba1bb','#514973','#211932')+
   grad('under','#7342b5','#24387f','#15263d')+'</defs>'
  const base=rect(0,0,900,600,ink)+rect(24,25,852,550,'url(#screen)',28,`stroke="#453768" stroke-width="5"`)+
   wire(times(19,i=>`M${72+i*42} 96v393`)+times(10,i=>`M65 ${110+i*42}H838`),'#715bbf',1,'opacity=".42"')+
   type('RIDGE  /  12',65,75,23,bright,3)+type('POINT  '+pad(index+1),838,75,23,purple,2,mono,'end')+
   wire('M65 94H833M65 499H833','#7b68a3')+type('Y  '+points[index],450,75,23,bright,2,mono,'middle')
  const x=i=>74+i*59,y=i=>454-points[i]*31
  const ridge=d=>'M'+points.map((_,i)=>[x(i)+d*13,y(i)-d*9].join(' ')).join('L')
  const structure=path(ridge(8)+'V389L178 410Z','url(#under)')+
   times(9,i=>wire(ridge(8-i),i%2?purple:cyan,i===8?4:2,'opacity=".74"'))+
   wire(times(12,i=>`M${x(i)} ${y(i)}l104 -72`),purple,2)+
   path(ridge(0)+'V488H74Z','url(#under)')+
   wire(times(12,i=>`M${x(i)} ${y(i)}V488`),'#865df2',1.5)+
   wire(ridge(0),bright,5)+times(12,i=>circle(x(i),y(i),7,ink,`stroke="${bright}" stroke-width="4"`))+
   times(12,i=>type(pad(i+1),x(i),542,15,cyan,0,mono,'middle'))
  const cx=x(index),cy=y(index)
  const focus=circle(cx,cy,23,ink,`stroke="${purple}" stroke-width="5"`)+circle(cx,cy,9,bright)+
   wire(`M${cx} ${cy+28}V489`,bright,2,'stroke-dasharray="7 6"')
  const stylus=path('M8 0L75 -18V18Z','#b5b3c2')+path('M9 0L75 1V18Z','#615578')+
   rect(71,-22,353,44,'url(#handle)',10,'stroke="#181836" stroke-width="3"')+
   rect(83,-23,15,46,'#211934')+rect(98,-23,10,46,purple)+rect(363,-23,37,46,ink,6)+
   rect(196,-29,55,12,'#f28ebb',4)+wire('M423 0Q480 -4 492 58T608 141',ink,14)
  const angle=(index>6?146:34)*(cy>310?-1:1)
  return defs+base+structure+focus+(hidden?'':group(stylus,`translate(${cx} ${cy}) rotate(${angle})`))
 }
 const illustrations=[teletext,bitmap,flap,segments,card,pen]
 const description=[
  d=>'A mosaic of '+(d.bits.split('1').length-1)+' lit blocks on a five-band grid sits beside a fictional coastal forecast on a dark screen.',
  d=>'A graph paper icon uses '+(d.bits.split('1').length-1)+' dark pixels. A light version appears on black ink and three small proofs test the silhouette.',
  d=>'A ferry departure board with hinged tiles. The top row reads '+clock(d)+' to '+dest(d.name)+' with GO highlighted in amber.',
  d=>'A cream desk clock on vermilion. Seven bright bars per numeral can light up to show '+clock(d)+'. A small printed time repeats the display.',
  d=>'A clipped card with a line of dot-matrix figures and one open slot per column. The heights from left to right are '+d.points.join(', ')+'.',
  d=>(d.hidden?'A ring marks vertex ':'A stylus points to vertex ')+(d.index+1)+' of a luminous ridge at height '+d.points[d.index]+'. The twelve heights are '+d.points.join(', ')+'.'
 ]
 function render(guide,license,settings){
  const i=keys.indexOf(guide.key)
  const d=settings||fresh(keys[i-i%2])
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 600" width="900" height="600">
<title>${esc(guide.name)} · Design Style Library</title>
<desc>${esc(description[i](d))}</desc>
<metadata>${esc(license.trim())}</metadata>
${illustrations[i](d)}
</svg>
`
 }
 function icon(bits,license){
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 15" width="16" height="15">
<title>One-bit mark</title><desc>Black on transparent, 16 by 15 pixels.</desc>
<metadata>${esc(license.trim())}</metadata>${pixels(bits,'#000')}</svg>`
 }
 const describe=(k,d)=>description[keys.indexOf(k)](d)
 return {keys,fresh,render,icon,clock,dest,describe}
}
const signalArt=createSignalArt()
if(typeof module!=='undefined'&&module.exports)module.exports=signalArt
