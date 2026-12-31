/* Small original diagrams. The coordinate system matches the 3:2 comparison window.
   Each document also opens on its own, without fonts, external artwork or scripts. */
const diagrams=(()=>{
 const repeat=(n,make)=>Array.from({length:n},(_,i)=>make(i)).join('')
 const box=(x,y,w,h,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`
 const dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
 const area=(d,c)=>`<path fill="${c}" d="${d}"/>`
 const line=(d,c,w=1)=>`<path fill="none" stroke="${c}" stroke-width="${w}" d="${d}"/>`
 const at=(x,y,shape,transform='')=>`<g transform="translate(${x} ${y}) ${transform}">${shape}</g>`
 const diamond=(x,y,r,c)=>at(x,y,area('M0 -1L1 0L0 1L-1 0Z',c),'scale('+r+')')

 function draw(g){
  const [paper,ink,accent,alt]=g.palette
  const work=item(g.art.work)
  let description,marks
  switch(g.key){
   case 'lotto':{
    description='Three gold paths connect diamonds down a red field. Two slower rows run on navy bands at the edges.'
    const side=box(-26,0,52,200,alt)+repeat(4,i=>at(0,-6+i*56,
     diamond(0,0,23,paper)+line('M0 -23L23 0L0 23L-23 0Z',accent,1.5)+
     diamond(0,0,9,accent)+diamond(0,0,4,paper)))
    marks=at(38,0,side)+at(262,0,side)+line('M8 0V200M68 0V200M232 0V200M292 0V200',accent,2)+
     repeat(3,j=>at(0,j*101-81,
      line('M93 0L149 51L206 0M93 0V101L149 51L206 101V0M149 0V101',accent,4)+
      repeat(2,i=>at(93+113*i,0,diamond(0,0,16,accent)+diamond(0,0,7,paper)+
       line('M-18 50L0 26L18 50L0 74Z',accent,2.5)+diamond(0,50,7,ink)))+
      diamond(149,51,11,ink)+diamond(149,51,5,paper)))
    break
   }
   case 'millefleurs':{
    description='Two warm shields interrupt a dark field of equally spaced green stems. The flowers keep the same scale everywhere else.'
    const plant=line('M0 8V-3',alt,1.3)+area('M0 6Q-6 6 -7 0Q0 0 0 6M0 3Q1 -3 6 -3Q5 3 0 3',alt)
    const shield=area('M-15 -14H15V4Q15 13 0 19Q-15 13 -15 4Z',ink)+
     area('M-8 2H8L0 12Z',accent)+dot(0,-6,4,'#9c462d')+line('M-23 0H-16M16 0H23M0 -22V-15',accent,2)
    marks=repeat(10,j=>repeat(16,i=>at(i*20+(j%2)*10,10+j*20,
     plant+dot(0,-5,2.2,(j*3+i)%5?alt:'#bb7856'))))+
     box(0,0,300,15,paper)+box(0,185,300,15,paper)+
     repeat(2,j=>at(0,8+184*j,repeat(30,i=>diamond(i*10+5,0,2,alt))))+
     line('M0 15H300M0 185H300',alt,1.6)+at(68,97,shield)+at(233,97,shield)
    break
   }
   case 'black-figure':{
    description='One circular mass sits in front of a dark standing figure. A narrow cut around the edge of the shield separates them.'
    marks=box(0,0,300,200,'#b7afa5')+
     area('M125 -5H175V13L208 35L212 207H87L91 35L125 13Z',paper)+
     area('M125 -2H175V14L125 14ZM91 34H208V42H91Z',ink)+
     line('M94 51L205 49',accent,1.6)+
     area('M136 63Q150 39 176 54L184 65L169 61L166 78L177 89L194 84L180 64L184 62L202 87L198 92L177 100L171 125L199 198H126L149 126L142 90L153 80L153 68Z',ink)+
     line('M159 132L140 201M165 132L166 201M169 131L184 201',paper,1.2)+
     dot(133,101,33,accent)+dot(133,101,31,ink)+
     line('M121 85C128 76 139 84 128 93S132 111 141 101S151 116 136 119',alt,3)
    break
   }
   case 'red-figure':{
    description='A warm row of moving figures appears inside a dark bowl. Triangles of ground reach up between their feet.'
    const walker=(i)=>at([96,137,171,199][i],76+(i%2)*3,
     dot(0,-4,9,accent)+
     area('M-4 2L-17 10L-16 32L-18 51L-33 74L-37 77H-25L-9 57L-2 39L7 51L5 74H-4L-6 78H13L18 49L9 27L11 9L3 2Z',accent)+
     area(i%2?'M-11 11L-20 -6L-26 -10L-27 -4L-23 -2L-13 22Z':'M6 8L28 21L22 32L1 17Z',accent)+
     line('M-9 10L4 25L-11 34M-1 38L7 51L6 65',paper,1.15),
     ['translate(0 2) skewX(6) scale(.54 .88)','scale(.88 .97)','scale(.75 1)','skewX(-4) scale(.8 .94)'][i])
    marks=box(0,0,300,200,'#b7afa5')+
     area('M96 9H204L191 26V48Q255 59 221 138Q205 170 169 184L179 199H121L131 184Q70 166 70 93Q70 56 109 48V26Z',paper)+
     line('M106 24H194M94 56Q150 64 206 56M99 156Q150 164 201 156',accent,2.4)+repeat(4,walker)
    break
   }
   case 'boteh':{
    description='A deep blue center stays clear. A narrow red and amber band turns around four corners.'
    const curl=area('M0 0Q0 14 9 14C19 14 18 3 11 5C5 9 3 5 0 0Z',alt)+dot(11,10,2,accent)
    marks=box(0,0,300,9,ink)+box(0,192,300,8,ink)+
     line('M1 11H299V190H1ZM14 25H286V176H14Z',accent,1.4)+
     repeat(2,j=>at(j*300,j*201,repeat(26,i=>at(8+i*11,14,curl,'scale(.6)'))+
      repeat(14,i=>at(3,25+i*11,curl,'scale(.6)'))+at(27,39,curl,'rotate(135)')+at(273,39,curl,'rotate(-135)'),j?'rotate(180)':''))
    break
   }
   case 'chintz':{
    description='Stepped openings repeat in the side columns. A single tall arch in the middle gives a branching plant its outline.'
    const arch='M-63 180V64L-48 53L-41 34L-27 30L-20 17L-8 15L0 3L8 15L20 17L27 30L41 34L48 53L63 64V180Z'
    const stem=line('M0 180V32M0 140Q2 101 37 99M0 99Q-5 73 -34 71M0 71Q0 52 18 48M0 166Q-6 128 -38 125',alt,4)+
     [[0,28],[37,99],[-35,71],[19,48],[-38,125]].map(([x,y])=>dot(x,y,8,accent)+dot(x,y,3,paper)).join('')
    const panel=area(arch,paper)+stem
    marks=box(0,0,300,200,accent)+at(151,21,panel)+
     repeat(2,j=>at(j*300,0,box(10,0,47,200,ink)+box(62,0,20,200,alt)+
      repeat(3,i=>at(33,16+i*64,panel,'scale(.30)'))+
      repeat(11,i=>diamond(72,12+i*18,4,paper)),j?'scale(-1 1)':''))+
     box(0,0,300,15,ink)+repeat(24,i=>diamond(7+i*12.5,7,4,paper))
    break
   }
   case 'glass-trail':{
    description='Three differently shaped loops hang from the same rim. An ivory stroke beside a dark stroke suggests the reflection.'
    const trail='M73 3C64 46 46 98 70 98S92 -8 102 6C127 40 152 96 163 103 M185 111C164 86 130 17 163 17S167 73 201 73Q220 73 222 10'
    marks=box(0,0,300,200,'#f6f4eb')+
     area('M73 -2H225L214 84C241 112 233 162 212 202H91C66 154 60 111 81 84Z',paper)+
     area('M81 84Q115 109 219 87L229 104Q153 150 71 112Z','#adbaa5')+
     area('M91 200Q174 132 230 118L213 202Z','#b7a980')+
     line(trail,ink,8)+at(3,-1,line(trail,'#fffbea',3.4))+
     line('M76 6Q150 11 225 6',alt,4)
    break
   }
   case 'ribbed-glass':{
    description='Paired blue and pale strokes fan out from a shoulder. A bright bar runs across all thirteen ribs.'
    const bottle='M129 -2H171L177 29L184 65Q230 112 227 202H73Q69 112 116 65L123 29Z'
    marks=box(0,0,300,200,'#dce5ef')+area(bottle,paper)+
     line('M126 24H174M121 34H179',alt,5)+line('M127 28H173',accent,2)+
     repeat(13,i=>{
      const x=i-6,d='M'+(150+x*5.7)+' 77Q'+(150+x*13)+' 138 '+(150+x*12)+' 202'
      return line(d,alt,5)+at(1,0,line(d,Math.abs(x)<3?ink:accent,1.5))
     })+
     area('M115 57H185Q201 67 188 79Q150 85 112 79Q99 67 115 57Z',paper)+
     line('M111 71Q150 77 189 71',alt,8)+line('M113 74Q150 80 187 74',ink,2.5)
    break
   }
   case 'mezzotint':{
    description='Four values form a dim strip of sky, mountain, water and boat. Only one narrow wedge of light breaks the ridge.'
    marks=box(0,0,300,200,alt)+area('M143 81L300 73V96L209 109Z',accent)+
     area('M0 88L44 91L74 84L108 86L140 76L151 77L164 82L199 87L218 97L244 98L300 88V131H0Z',paper)+
     area('M0 131H300V200H0Z','#383738')+
     area('M0 191L58 169L68 161H94L77 179L43 191L28 200H0Z',paper)+
     line('M151 134L230 134M251 136L284 136M24 151L84 151',alt,1.3)
    break
   }
   case 'chiaroscuro':{
    description='Four browns describe a turning sleeve. Light wedges lie between larger middle tones. The deepest brown collects below the wrist.'
    marks=area('M0 0H300V200H0Z',ink)+
     area('M0 0H55Q116 52 136 37L161 0H300L293 76L222 181L221 200H42L61 120L24 75L0 72Z',accent)+
     area('M20 0L100 41L130 37L154 22L175 0H288L267 51L226 98L223 140L197 200H158L181 149L171 101L137 123L141 173L114 200L111 129L81 146L113 90Z',alt)+
     area('M201 0L174 20L145 29L159 6ZM148 34L203 18L184 36L152 49L121 53ZM95 67L114 55L147 57L151 65L126 61L111 73ZM206 44L187 75L162 82L141 75L166 74Z',paper)+
     area('M0 53L23 30L101 62L96 81L0 71ZM235 96L208 170L211 127L216 100L268 64L202 105L174 108Z',ink)+
     area('M0 47L25 42L90 68L34 59L0 72Z',alt)+area('M0 53L68 62L22 58L0 67Z',paper)+
     area('M101 68L143 87L115 110L85 132L78 117Z',ink)+area('M115 76L133 86L110 92L93 118Z',accent)
    break
   }
   case 'photomontage':{
    description='Rows of overlapping shoulders form a single scalloped silhouette. Small circles remain visible inside it.'
    marks=box(16,0,267,200,ink)+repeat(10,j=>repeat(12,i=>{
     const x=i*21+26+((i+j*5)%9),y=j*23-6+((7*i+j*3)%11)-4
     const color=[ink,accent,'#5f392b'][(i+2*j)%3]
     return at(x,y,area('M-14 29L-12 11L-5 7H5L12 11L14 29Z',color)+
      dot(0,0,7,color)+dot(-1,1,5,(i+j)%4?paper:alt)+area('M-3 7L1 13L4 7Z',paper))
    }))
    break
   }
   case 'fish-repeat':{
    description='Rows of fish alternate by half a body length. Unprinted channels separate the bodies and continue around the tails.'
    const fish=area('M-46 -12L-26 -5Q-3 -30 26 -14L43 0Q15 29 -17 12L-27 5L-46 12L-42 0Z',ink)+
     area('M-10 -12L0 -25L6 -13M-3 12L10 25L14 11',ink)+
     area('M-25 0Q-3 -17 17 -11Q9 0 17 11Q-2 18 -25 0',alt)+dot(27,-3,3.8,paper)+dot(28,-3,1.6,ink)+
     repeat(4,i=>dot(-13+i*7,0,1.9,paper))
    marks=repeat(5,j=>repeat(4,i=>at(-36+i*110+(j%2)*55,j*53+2,fish)))
    break
   }
   default:throw Error('Missing structure diagram: '+g.key)
  }
  const credit=['Original design diagram by Forma contributors.',
   'Visual source · '+work.name+' · '+work.date,'Cleveland Museum of Art · CC0',work.url,'',LIBRARY.diagramLicense].join('\n')
  return '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600" viewBox="0 0 300 200" role="img">'+
   '<title>'+e(g.name)+' · Structure</title><desc>'+e(description)+'</desc><metadata>'+e(credit)+'</metadata>'+
   box(0,0,300,200,paper)+marks+'</svg>'
 }
 // A second interpretation of each study, drawn for the narrow space above a title.
 // The material chooses the rhythm. The working palette supplies every color.
 const notes={
  lotto:'Join the diamonds into one unbroken line. Place the strongest contrast at the joints.',
  millefleurs:'Keep two clear badges at equal height among the smaller stems.',
  'black-figure':'Cut a pale groove into each dark disc. Keep the rest of the silhouette solid.',
  'red-figure':'Cut a row of warm openings out of a dark strip. Let a wedge of ground show between them.',
  boteh:'Finish the two ends with inward curls. Leave a long pause in the middle.',
  chintz:'Repeat the same pointed opening at two scales. Save the tallest one for the center.',
  'glass-trail':'Pair a fine highlight with a heavier wandering line. Vary the depth of the loops.',
  'ribbed-glass':'Spread light strokes down from a narrow neck and bind them with one horizontal line.',
  mezzotint:'Keep the ridge low. Leave only one narrow opening for light.',
  chiaroscuro:'Use three or four flat values. Break a pale strip where the fold turns away.',
  photomontage:'Overlap shoulders across two uneven rows. Keep a clear ring around each head.',
  'fish-repeat':'Offset one row by half a fish. Preserve a channel of ground between the two rows.'
 }
 function band(mix,file=false){
  const g=mixItem(mix[1])
  if(!Object.hasOwn(notes,g.key))return ''
  const {paper:p,ink:i,accent:a,secondary:s}=tokens(mix)
  let shapes
  switch(g.key){
   case 'lotto':
    shapes=repeat(15,j=>at(20+40*j,20,diamond(0,0,20,a)+diamond(0,0,14,p)+
     diamond(0,0,6,i)+diamond(20,0,5,i)))
    break
   case 'millefleurs':
    shapes=repeat(2,y=>repeat(30,x=>at(4+x*20+y*10,11+y*18,
     area('M0 6Q-8 4 -6 0L0 3L6 -2Q7 2 0 6Z',s)+dot(0,-4,2.5,a))))+
     [135,465].map(x=>at(x,20,box(-22,-20,44,40,p)+area('M-15 -16H15V5L0 18L-15 5Z',i)+diamond(0,-2,7,p))).join('')
    break
   case 'black-figure':
    shapes=repeat(15,j=>at(j*40+20,20,dot(0,0,18,i)+line('M-9 -6Q-2 -15 3 -5T11 0M-9 3Q-4 14 5 9',p,3)))
    break
   case 'red-figure':
    shapes=box(0,0,600,40,p)+repeat(20,j=>at(j*30+8,4,
     dot(8,5,4,a)+area('M0 10L16 8L13 16L20 31H14L7 21L-4 31H-10L2 15Z',a)))
    break
   case 'boteh':
    shapes=line('M0 19H600',s,2)+repeat(2,k=>at(600*k,20,repeat(6,j=>at(15+j*34,0,
     area('M-15 -16Q-14 14 2 14C20 14 18 -9 3 -6Q-8 -3 -15 -16Z',a)+dot(4,4,5,p)+dot(4,4,2,i))),k?'rotate(180)':''))
    break
   case 'chintz':
    shapes=repeat(13,j=>at(30+45*j,40,area('M-19 0V-19L-9 -24L0 -34L9 -24L19 -19V0Z',j===6?a:i)+
     line('M0 0V-15M0 -4L-9 -11M0 -9L9 -16',p,2)+dot(0,-20,3,p),j===6?'scale(1.17)':'scale(.82)'))
    break
   case 'glass-trail':{
    const curve='M0 18Q15 -12 30 18T60 18Q75 0 90 18T120 18'
    shapes=repeat(5,j=>at(j*120,0,line(curve,i,7)+at(0,2,line(curve,p,1.8))+at(0,5,line(curve,a,1.5))))
    break
   }
   case 'ribbed-glass':
    shapes=box(0,0,600,40,p)+repeat(10,j=>at(30+j*60,0,repeat(7,k=>
     line('M'+(k-3)*4+' 6L'+(k-3)*8+' 40',k%2?i:a,k%2?2:3))))+box(0,5,600,3,i)
    break
   case 'mezzotint':
    shapes=box(0,0,600,40,s)+area('M294 15L600 7V22L440 28Z',a)+
     area('M0 18L88 21L152 14L218 16L285 7L317 15L408 20L449 25L600 19V40H0Z',p)+box(0,36,600,1,i)
    break
   case 'chiaroscuro':
    shapes=box(0,0,600,40,i)+repeat(5,j=>at(j*120,0,area('M0 0H90L65 20L84 40H16L34 32Z',a)+
     area('M65 4L25 13L80 32L113 28L64 40L18 12Z',s)+area('M76 3L36 16L13 11Z',p)))
    break
   case 'photomontage':
    shapes=repeat(2,y=>repeat(31,x=>at(x*20+y*10,9+y*16+(x*3%5),
     area('M-12 16L-9 7L0 4L9 7L12 16Z',y?a:s)+dot(0,0,8,i)+dot(0,0,5,p))))
    break
   case 'fish-repeat':
    shapes=repeat(2,y=>repeat(16,x=>at(x*40+y*20,10+y*20,
     area('M-16 -6L-8 -2Q5 -13 17 0Q5 13 -8 2L-16 6Z',y?a:i)+dot(9,-1,2,p))))
  }
  const boxSize='viewBox="0 0 600 40"'
  if(!file)return '<svg class="materialBand" aria-hidden="true" '+boxSize+'>'+shapes+'</svg>'
  const source=item(g.art.work)
  const palette=item(mix[3]||g.key)
  const paletteWork=palette.image?palette:item(palette.art.work)
  const meta=['Original border by Forma contributors.','Source · '+source.name+' · Cleveland Museum of Art · CC0',source.url,
   'Palette · '+palette.name,paletteWork&&paletteWork!==source?paletteWork.url+' · Cleveland Museum of Art · CC0':'',LIBRARY.diagramLicense]
  return '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="80" '+boxSize+'><title>'+e(g.name)+
   ' · Border</title><desc>'+e(notes[g.key])+'</desc><metadata>'+e(meta.join('\n'))+'</metadata>'+box(0,0,600,40,p)+shapes+'</svg>'
 }
 return {draw,band,notes}
})()
