/* Original two-state drawings for optional profile comparisons.
   No images, storage, imports or shared navigation state. */
;(()=>{
 'use strict'
 const chars={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}
 const esc=value=>String(value).replace(/[&<>"]/g,c=>chars[c])
 const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
 const rounded=x=>Math.round(x*100)/100
 const group=(body,transform='',attrs='')=>`<g transform="${transform}" ${attrs}>${body}</g>`
 const shift=(x,y,body,s=1,a=0)=>group(body,`translate(${x} ${y}) rotate(${a}) scale(${s})`)
 const turn=(a,body)=>group(body,'rotate('+a+')')
 const mirror=body=>body+group(body,'translate(360 0) scale(-1 1)')
 const change=(body,transform='',attrs='')=>group(body,transform,'data-change="" '+attrs)
 const ink=(fill,stroke='none',size=0)=>`fill="${fill}" stroke="${stroke}" stroke-width="${size}"`
 const rect=(x,y,w,h,c,r=0,k,t)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" ${ink(c,k,t)}/>`
 const oval=(x,y,rx,ry,c,k,t)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" ${ink(c,k,t)}/>`
 const dot=(x,y,r,c,k,t)=>oval(x,y,r,r,c,k,t)
 const path=(d,c,k,t)=>`<path d="${d}" ${ink(c,k,t)}/>`
 const line=(d,k,t=1)=>path(d,'none',k,t)
 const wash=(a,body)=>group(body,'','opacity="'+a+'"')
 const field=c=>rect(0,0,360,270,c)
 const tone=(id,colors,radial=false)=>{
  const tag=radial?'radialGradient':'linearGradient'
  return `<${tag} id="${id}">${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')}</${tag}>`
 }
 const paint=id=>'url(#'+id+')'
 const mask=(id,body)=>'<clipPath id="'+id+'">'+body+'</clipPath>'
 const clipped=(id,body)=>group(body,'','clip-path="'+paint(id)+'"')
 const dots=(id,n,r,c)=>`<pattern id="${id}" patternUnits="userSpaceOnUse" width="${n}" height="${n}">${dot(n/4,n/4,r,c)+dot(n*.75,n*.75,r,c)}</pattern>`
 const fonts={dm:'DM,Arial,sans-serif',mono:'DMMono,monospace',serif:'Bodoni,Georgia,serif',news:'Grenze,Georgia,serif',bold:'Barlow,Arial,sans-serif'}
 const text=(x,y,word,size,color,weight=600,align='start',family='dm',tracking=0)=>
  `<text x="${x}" y="${y}" fill="${color}" text-anchor="${align}" font-size="${size}" font-family="${fonts[family]}" font-weight="${weight}" letter-spacing="${tracking}">${esc(word)}</text>`
 const mono=(x,y,word,size,color,align='start')=>text(x,y,word,size,color,400,align,'mono')
 const back=body=>'<defs>'+body+'</defs>'
 const defs={}
 function register(key,name,title,question,base,states,draw,notice=''){
  defs[key]={name,title,question,base,notice,states:states.map(([label,description,note])=>({label,description,note})),draw}
 }


 register('art-deco','Art Deco','A fan of light','Follow each brass rib down the wall light. How many meet the center disk?',
  'A stepped wall light with nine brass ribs. The glass panels, cream ring and central brass disk stay in place.',
  [['Parallel','The ribs run straight down. Only the middle rib ends at the disk.','Only one rib points to the disk. The other eight reach the base on either side.'],
   ['Radiating','The same nine ribs converge behind the small disk.','Every rib points to the same center. Trace the outer two from the lowest steps to the disk.']],
  (id,b)=>{
   const dark='#11272a',teal='#1c4544',brass='#d49d54',cream='#ffedbe'
   const edge='M51 195V113H84V84H121V54H153V26H207V54H239V84H276V113H309V195Z'
   const heights=[113,84,84,54,26,54,84,84,113]
   const ribs=seq(9,i=>{
    const x=[61,90,112,135,180,225,248,270,299][i]
    const d='M'+x+' '+heights[i]+'L'+(b?180:x)+' 195'
    return line(d,dark,6)+line(d,brass,2.6)
   })
   return back(tone(id+'glass',['#eead5e','#fff9dc','#ffc96f'],true)+tone(id+'brass',['#8c572f','#ffdf88','#c58241','#ffdf88','#8c572f']))+
    field(dark)+mirror(seq(6,i=>line(`M${11+i*5} 0 V270`,teal,1.2)))+
    dot(180,134,122,teal,brass,1.4)+dot(180,134,115,dark,brass,1)+
    path(edge,paint(id+'glass'),dark,20)+line(edge,brass,11)+line(edge,dark,5)+
    mirror(line('M44 183V105H76V76H113V46H145V17',cream,1.2))+
    change(ribs)+rect(45,194,270,11,paint(id+'brass'),1,dark,2)+
    path('M78 206L102 227H258L282 206Z',teal,brass,1.3)+
    mirror(seq(5,i=>line('M'+(103+i*9)+' 211 v11',brass,3)))+
    path('M146 222H214L195 248H165Z',paint(id+'brass'),dark,2)+
    dot(180,195,39,dark,brass,3)+dot(180,195,30,cream,teal,2)+dot(180,195,17,paint(id+'brass'),dark,2)+dot(180,195,5,dark)
  })

 register('riso','Risograph','Where two inks meet','Which parts of this shell need both inks?',
  'Tide Pool, print 02. In this simulated print, a coral disk crosses the upper right of a blue scallop shell. Its fan of ribs opens upward.',
  [['Full print','The shell extends left and below the disk. Dark violet rib ends fall inside the disk.','Start at the hinge of the shell. Follow a blue rib until it crosses the edge of the coral disk.'],
   ['Overlap only','Only the shared parts of the ribs remain filled. The outlines still show both plate shapes.','The hinge and the far left ribs disappear from the overlap. The outer circle stays as a guide.']],
  (id,b)=>{
   const blue='#0857a3',rose='#ff5244',paper='#ffeccc',k='#482665'
   const shell=(fill,edge='none',w=0)=>seq(11,i=>
    `<path transform="translate(141 215) rotate(${(i-5)*12})" d="M-1 0L-9 -116Q-11 -137 0 -140Q11 -137 9 -116L1 0Z" ${ink(fill,edge,w)}/>`)+
    path('M99 217L101 186L141 199L181 186L183 217Z',fill,edge,w)
   const disk=dot(226,108,93,rose)+dot(226,108,93,paint(id+'red'))
   const body=disk+shell(blue)+clipped(id+'s',rect(0,0,360,230,paint(id+'blue')))
   const overlap=clipped(id+'s',dot(226,108,93,k)+dot(226,108,93,paint(id+'pink')))
   return back(mask(id+'s',shell(blue))+dots(id+'red',6,1.2,'#ad3132')+dots(id+'pink',5,1,rose)+dots(id+'blue',5,1,'#73d1d2'))+
    field(paper)+dot(226,108,93,'none',rose,1.6)+shell('none',blue,1.1)+
    change(body,'','opacity="'+(b?0:1)+'"')+overlap+
    line('M15 231H345',k,2)+text(16,255,'TIDE POOL',21,k,850,'start','dm',1)+mono(344,255,'02',18,k,'end')
  },'Simulated print · two inks')


 register('cabinet','Museum After Hours','A place left open','A moth has left mount A2. Does A3 still point to Lantern?',
  'Fictional Dusk collection, drawer 04. Four fixed addresses run down the left. Lantern, a gold moth, is selected.',
  [['Pack rows','A1 Ember. A2 Lantern. A3 Rill. A4 Empty.','Closing the gap puts Rill at A3. Someone using Lantern’s old address would find the wrong moth.'],
   ['Keep gap','A1 Ember. A2 Empty. A3 Lantern. A4 Rill.','Leaving A2 empty keeps Lantern at A3 and Rill at A4. The drawer number and mount together identify the place.']],
  (id,b)=>{
   const k='#101c1c',gold='#ebc579',pale='#fff2ce'
   const moth=(color,long)=>shift(102,22,group(seq(2,i=>group(
    path('M0 -6 Q17 -23 30 -12 L25 0 L7 4 Q23 4 18 13 Q13 21 2 9Z',color,k,1.3)+
    dot(16,-5,4,pale,k,1.7)+line('M3 -1L25 -12M2 -7Q9 -15 12 -14',k,1.4)+
    (long?path('M12 11Q14 15 9 22Q9 15 7 8Z',color):''),i?'scale(-1 1)':''))+
    oval(0,1,3.5,12,gold,k,1.3)+line('M0 -9Q3 -16 9 -17M0 -9Q-3 -16 -9 -17',gold,1)))
   const card=(name,c,long=false,selected=false)=>rect(65,0,275,44,selected?'#284843':'#162d2b',4,selected?gold:'#405548',selected?2:1)+
    oval(103,22,34,17,selected?'#576653':'#243c39')+moth(c,long)+
    rect(148,7,155,30,'#e9d5af',2)+text(159,29,name,21,k,670)+
    (selected?path('M313 23L319 29L332 14','none',gold,3):dot(323,22,3,'#8a9073'))
   return field('#0f1a1a')+rect(9,9,342,252,'#1f302c',5,'#b9955e',1.4)+
    text(20,39,'Dusk collection',22,pale,610)+mono(339,38,'DRAWER 04',17,gold,'end')+
    seq(4,i=>shift(0,51+i*51,rect(20,0,41,44,'#182322',3,'#73816e',1)+mono(40,29,'A'+(i+1),18,pale,'middle')+
     rect(65,0,275,44,k,4,'#536053',1)+text(157,29,'Empty',19,'#d6c9ac')))+
    shift(0,51,card('Ember','#ef9764'))+
    change(card('Lantern','#ffd276',true,true)+shift(0,51,card('Rill','#97b9af')),
     'translate(0 '+(b?153:102)+')')
  })

 register('swiss-style','Swiss Modernism','A line wraps','Which date goes with East wing?',
  'A schedule headed Forum. The dates form the left column. 27.08 Studio One. 28.08 Forum Hall, East wing. 29.08 South Gate.',
  [['At margin','East wing begins at the left margin, directly under 28.08.','The continuation occupies the date column. Cover the venue names and you still see part of an address.'],
   ['By venue','East wing sits directly below Forum Hall.','The second line shares the venue edge. The date column now contains three dates and a gap.']],
  (id,b)=>{
   const k='#111111',paper='#f8f5eb',red='#ef371a'
   return field(paper)+dot(308,9,88,red)+dot(308,9,46,paper)+dot(308,9,30,k)+
    text(14,68,'Forum',67,k,850,'start','dm',-4)+
    seq(3,i=>{
     const y=[112,160,237][i]
     return line('M18 '+(y-28)+' H342',k,i?1.5:3)+text(17,y,'2'+(7+i)+'.08',23,k,750)+
      text(122,y,['Studio One','Forum Hall','South Gate'][i],25,k,560)
    })+
    change(text(0,189,'East wing',25,k,560),'translate('+(b?122:17)+' 0)')+
    rect(18,252,324,5,k)
  })

 register('art-nouveau','Art Nouveau','Room for a longer name','Can the long name stay inside the same stems?',
  'A cream invitation for 20 May at Rose Hall. Green stems curve up to two irises. The type size and frame stay fixed.',
  [['Short name','The title IRIS fits between the curves.','Follow the leg of the R, then the curve of the stem. A band of paper separates the word and its frame.'],
   ['Long name','IRIS ET ROSE extends across the stems.','Read the letters nearest the stems. With this much copy, a second line would keep the frame clear.']],
  (id,b)=>{
   const paper='#fff0d3',green='#176558',dark='#123833',gold='#bd803b',lav='#736690'
   const stem='M174 262C77 266 25 221 64 164C94 121 63 92 48 63C30 18 76 3 97 30C110 51 87 73 72 53'
   const flower=shift(79,51,seq(3,i=>turn(i*120,path('M0 1C-21 -10 -23 -34 0 -39C22 -29 18 -11 0 1Z',i?lav:'#b1a1c2',dark,1.6)+
    line('M0 -4Q7 -14 1 -30M0 -3Q-7 -12 -5 -20',paper,1)))+dot(0,0,7,gold,dark,1.6),.96,-26)
   return field(green)+rect(9,8,342,254,paper,76,dark,2)+
    rect(17,16,326,238,'none',72,gold,1.4)+
    mirror(path('M172 259Q26 240 38 151Q23 198 55 230Q85 263 172 259Z',green,dark,1)+
     path('M91 250C48 216 27 197 36 160Q48 192 91 250Z',green,dark,1.4)+
     path('M70 155Q106 181 92 217Q73 206 70 155Z',green,dark,1.4)+
     line(stem,dark,8)+line(stem,green,5.5)+line(stem,gold,1.4)+flower+
     path('M76 88Q150 89 168 40Q146 102 76 88Z',green,dark,1.2)+
     line('M34 117C19 72 39 74 51 110C57 148 18 154 27 121C35 102 46 128 36 135',gold,2))+
    path('M180 16L190 39L180 69L170 39Z',gold,dark,1.6)+
    change(text(180,153,b?'IRIS ET ROSE':'IRIS',40,dark,800,'middle','serif',.35))+
    text(180,192,'20 May',23,dark,650,'middle','serif')+text(180,219,'Rose Hall',20,dark,580,'middle')+
    dot(180,247,7,gold,dark,1.4)
  })

 register('wood','Ukiyo-e','A clear patch of sky','Which position leaves all three sails clear?',
  'Original landscape study. A ribbed red lantern hangs at the left edge. Three sailboats sit between distant hills and choppy blue water.',
  [['Over sail','The lantern covers part of the nearest white sail. Two smaller sails remain clear on the right.','The hull still tells you a boat is there. Try to follow its mast up to the tip of the sail.'],
   ['Clear gap','A strip of blue separates the lantern from the nearest sail. All three white triangles are visible.','The lantern has slid left without shrinking. The clear strip lets the full triangle read against the hills.']],
  (id,b)=>{
   const k='#18344a',paper='#fce7bc',vermilion='#cb4028',sea='#286387',mist='#79a59c'
   const cloud=path('M0 15H75Q95 12 102 8H48Q44 0 19 2L4 5H-44Q-58 11 -39 13Z','#fff2d0')
   const boat=(x,y,s)=>shift(x,y,
    path('M-39 0H36L27 8H-22Z',k)+path('M-21 -3L4 -67L8 -5Z','#fff3d8',k,1.6)+
    line('M5 -73L8 0 M6 -65L29 -4 M-30 3L30 3',k,1.4)+line('M-22 3H23',paper,1.7)+
    seq(3,i=>line('M'+(-18+i*2)+' '+(-11-i*10)+'h'+(21-i*3),mist,1.1)),s)
   const lantern=line('M0 -20V47',k,6)+rect(-35,32,70,20,k,4)+
    path('M-38 48Q-81 68 -78 117Q-77 172 -40 184H40Q77 172 78 117Q81 68 38 48Z',vermilion,k,4)+
    seq(14,i=>{
     const y=54+i*9.4,r=49+27*Math.sin(i*Math.PI/13)
     return line(`M${-r} ${y}Q0 ${y+11} ${r} ${y}`,i%3?k:'#7c2c23',1.3)
    })+
    rect(-43,183,86,13,k,3)+rect(-32,196,64,7,'#bc8f4b',1,k,1.5)+
    seq(9,i=>line(`M${-10+i*2.5} 202Q${-7+i*3} 218 ${15+i*3} ${230+Math.sin(i*.42)*7}`,i%2?k:vermilion,2.3))+
    dot(0,114,38,paper,k,3)+dot(0,114,31,'none',vermilion,2)+
    seq(6,i=>shift(0,114,turn(i*60,oval(0,-13,5,11,k))))+dot(0,114,6,vermilion)
   return field(paper)+dot(292,44,31,'#e05a39')+
    shift(178,23,cloud,.94)+shift(325,51,cloud,.97)+
    path('M-10 110L74 87L131 102L210 40L282 91L361 75V138H-10Z',mist)+
    path('M163 78L210 40L248 71L216 60L208 74L202 60Z','#fff2d0')+
    path('M0 116L45 78L124 111L172 86L264 116L360 76V143H0Z',sea)+
    path('M0 126Q121 107 191 123Q264 104 360 91V187H0Z',k)+
    rect(0,134,360,136,'#6fa6b1')+
    seq(8,i=>line(`M0 ${137+i*6}Q101 ${134+i*6} 231 ${139+i*6}T385 ${138+i*6}`,paper,1.5))+
    boat(301,146,.5)+boat(215,163,.72)+boat(125,179,1.16)+
    seq(5,i=>shift(-48+(i%2)*-58,194+i*17,seq(5,j=>shift(j*110,0,
     path('M0 0Q66 -13 98 -1Q132 8 166 -4V36H0Z',i%2?sea:k)+
     line('M26 5Q68 -7 96 2T144 7M58 10Q91 8 108 13',i%2?paper:mist,1.8)))))+
    change(lantern,'translate('+(b?6:63)+' 0)')
  })

 register('map','Transit Atlas','Where to change','When the train moves, which station keeps the interchange?',
  'Dashed blue Hill line to Ridge. The solid red branch leads to Tide. The stops are Mill, Park, Market, Elm and Ridge. A double ring marks a change of lines. A red triangle marks the current stop.',
  [['At Market','The triangle points to the double ring at Market.','Both signs name Market for different reasons. Look for the ring again after moving one stop.'],
   ['At Elm','The triangle has reached Elm. The double ring stays at Market.','Only Market has a connecting route. The train has passed the interchange by one stop.']],
  (id,b)=>{
   const k='#132537',paper='#fffbeb',blue='#185485',red='#b12821'
   const ring=(x,y,r=1)=>shift(x,y,dot(0,0,15,paper,k,4)+dot(0,0,8,paper,k,3),r)
   const pointer=path('M-11 -26L11 -26L0 -7Z',red,k,1.3)
   const xs=[31,98,171,242,323]
   return field(paper)+rect(0,0,360,43,k)+text(18,29,'Hill line',23,paper,750)+
    text(340,28,'To Ridge',18,paper,540,'end')+line('M203 21H238M230 14L238 21L230 28',paper,2.5)+
    line('M-5 116H368',blue,10)+seq(14,i=>line('M'+(i*27-2)+' 116h13',paper,3))+
    path('M171 116 L204 151 Q212 159 221 159 H366','none',red,7)+
    seq(5,i=>text(xs[i],74,['Mill','Park','Market','Elm','Ridge'][i],18,k,700,'middle')+
     (i===2?ring(xs[i],116):dot(xs[i],116,8,paper,k,3.6)))+
    change(pointer,'translate('+(b?242:171)+' 103)')+
    line('M19 181H341',k,1.8)+ring(37,205,.71)+text(63,212,'Change lines',19,k,670)+
    shift(37,260,pointer,.95)+text(63,251,'Current stop',19,k,670)
  })

 register('synth','Analog Synthesizer','Without the lamp','Can you find the selected photo after the lamp goes out?',
  'Silent six-frame selector with a mountain photo. The window reads 05 of 06. The pointer aims at the fifth tick. Key 5 sits lower than its neighbors.',
  [['Lamp on','A lit amber lamp sits over key 5.','Look at the three other clues before hiding the lamp. Start with the number above the dial.'],
   ['Lamp out','The lamp and its rays are gone. The readout, needle and pressed key remain.','Follow the pointer to the fifth heavy tick. The recessed fifth key and the 05 readout confirm the choice.']],
  (id,b)=>{
   const k='#141b21',steel='#596068',pale='#f8e8c7',amber='#ffac46',orange='#ed6738'
   const knob=seq(6,i=>turn(-130+i*52,line('M0 -45V-52',pale,3.8)+
    (i===5?'':seq(3,j=>turn((j+1)*13,line('M0 -48V-51',pale,1))))))+
    dot(0,0,40,k,pale,2)+dot(0,0,32,paint(id+'rim'),k,3)+dot(0,0,26,steel,k,1.1)+
    turn(78,line('M0 0V-43',k,8)+line('M0 0V-43',amber,4))+dot(0,0,7,k,pale,1.5)
   const lamp=seq(10,i=>turn(i*36,line('M0 -10V-14',amber,1.5)))+
    dot(0,0,7.6,orange)+dot(0,0,5.7,amber)+dot(-1,-1,3.8,'#fffada')
   const photo=rect(0,0,157,119,'#829b9f',2,k,3)+dot(114,28,20,pale)+path('M0 83L53 24L86 55L108 40L157 77V119H0Z','#374951')+
    path('M32 48L53 24L74 43L57 39L55 48L48 41Z',pale)+
    path('M0 72L33 53L92 88L151 68L157 76V119H0Z',k)+
    path('M0 100H157V119H0Z','#68797b')+seq(6,i=>rect(7+23*i,104+i%3*4,17,1.7,pale))
   return back(tone(id+'rim',['#4a5355','#fbf9e8','#8a9295','#ede5cf']))+
    field('#8d4d2f')+seq(17,i=>line('M'+(i*23)+' 0l9 270','#ba8255',1.3))+
    rect(11,4,338,262,k,5,'#482b1a',3)+rect(22,16,316,153,'#29323a',2,'#0a0b0d',3)+
    mirror(dot(27,12,3,pale,k,1)+dot(27,258,3,pale,k,1))+
    rect(34,25,112,31,k,2)+mono(90,48,'05 of 06',19,amber,'middle')+shift(90,112,knob)+
    rect(155,22,176,144,k,3)+shift(164,34,photo)+
    seq(6,i=>shift(49+i*52,0,dot(0,185,8,k,steel,1.5)+
     rect(-23,201,46,53,'#070a0d',3,steel,1)+rect(-21,i===4?210:201,42,i===4?40:49,i===4?'#b0b6af':pale,2,k,1.4)+
     (i===4?rect(-20,247,40,3,k):rect(-20,243,40,7,'#ad9981'))+mono(0,i===4?239:232,''+(i+1),23,k,'middle')))+
    change(lamp,'translate(257 185)','opacity="'+(b?0:1)+'"')
  })

 register('news','Newspaper','Keep the caption close','Which story seems to own the two pears?',
  'The Lantern. Orchard fair, Market Desk, 26 June, with two pears. Glasshouse opens at dawn, Garden Desk, 12 June, with a greenhouse.',
  [['By glasshouse','The line “Two pears from West Row” sits beneath the greenhouse story.','The caption names fruit, but its position links it to the greenhouse. Check what lies directly above it.'],
   ['By pears','The same line sits under the drawing of the pears, above the rule between stories.','Now the caption stays with the pear drawing and the Market Desk credit. The rule separates it from the June 12 story.']],
  (id,b)=>{
   const ink='#1e2422',paper='#faf2dd',accent='#8c3321'
   const pear=path('M-5 -27C-10 -8 -25 -4 -25 12C-25 41 27 44 24 12C22 -5 10 -8 8 -25Q3 -34 -5 -27Z','#e1ba65',ink,2.3)+
    path('M2 -27Q0 -37 10 -44M4 -34Q-21 -51 -22 -36Q-2 -29 4 -34Z',ink,ink,2)+
    seq(6,i=>line(`M${i*2+5} ${i*3-9}Q${23-i} 19 ${1-i*2} 30`,ink,1))+
    wash(.65,oval(-9,1,4,8,paper))
   const house=path('M0 28L44 0L90 28V60H0Z',paper,ink,2.6)+
    path('M46 0L68 28V60H22V28Z',paper,ink,1.6)+seq(7,i=>line('M'+(i*12+9)+' 28V60',ink,1.5))+
    rect(35,37,21,23,ink)+line('M0 28H90M0 35H90M45 3V28M0 49H90',ink,1.8)
   return field(paper)+line('M14 8H346M14 47H346M14 258H346',ink,2.2)+
    text(180,41,'The Lantern',34,ink,400,'middle','news')+
    line('M14 51H346M14 153H346',ink,1.2)+
    text(16,87,'Orchard fair',30,ink,850,'start','serif',-.8)+text(17,114,'Market Desk · 26 June',17,ink,630)+
    shift(271,91,pear,.82,-21)+shift(311,94,pear,.72,20)+line('M241 121H342',ink,1.4)+
    text(16,184,'Glasshouse',27,ink,850,'start','serif',-.5)+text(16,209,'opens at dawn',26,ink,750,'start','serif',-.55)+
    text(17,230,'Garden Desk · 12 June',17,ink,630)+shift(246,166,house,1.01)+
    change(text(15,0,'Two pears from West Row',17,accent,750),'translate(0 '+(b?143:251)+')')
  })

 register('term','Phosphor Terminal','Two different signals','Where would a new letter appear, and which control would Enter activate?',
  'A fictional kiosk headed Lunar View 04 shows a crescent. TARK returns UNKNOWN TARK. TRACK returns MOON 04. One steady block sits beside the next prompt. The command keys are Track, Zoom and Reset.',
  [['No outline','No command key shows a focus mark.','The block marks where a letter would appear. Nothing tells you which key the kiosk would activate.'],
   ['Zoom outlined','An outer frame appears around Zoom. The block stays on the empty prompt.','Enter would activate Zoom in the pictured kiosk. The cursor still marks the next character position.']],
  (id,b)=>{
   const k='#0b201d',textInk='#b9ffd1',dim='#70cbb1'
   const moon=dot(0,0,40,dim)+dot(13,-6,33,k)+dot(-21,10,3.5,k)+dot(-26,1,6,k)+dot(-8,28,3,k)
   return field(k)+rect(6,6,348,258,'none',4,'#418776',1.6)+
    mono(19,32,'LUNAR VIEW',19,textInk)+mono(340,32,'04',19,textInk,'end')+
    line('M19 44H341M19 183H341',dim,1.5)+
    mono(19,70,'> TARK',19,textInk)+mono(19,94,'UNKNOWN TARK',19,dim)+
    mono(19,120,'> TRACK',19,textInk)+mono(19,144,'MOON 04',19,dim)+
    mono(19,171,'>',19,textInk)+rect(42,154,12,20,textInk)+
    shift(275,111,moon+seq(13,i=>line('M-44 '+(i*6-36)+'H44',k,1.8))+
     line('M-51 -34V-50H-35M35 -50H51V-34M-51 34V50H-35M35 50H51V34',dim,2))+
    seq(3,i=>shift(70+i*110,222,rect(-44,-18,88,36,'#143a32',1,dim,1.7)+mono(0,7,['TRACK','ZOOM','RESET'][i],19,textInk,'middle')))+
    change(rect(129,197,102,50,'none',2,'#fff7ad',4),'','opacity="'+(b?1:0)+'"')
  },'Static illustration of keyboard focus')

 register('natural','Natural History Illustration','Point to the detail','Does the line lead to the part the inset enlarges?',
  'An invented shell with an ochre lip and a tight spiral. A circular inset at upper right enlarges that spiral. The whole shell and the inset stay fixed.',
  [['At the lip','The line from the spiral inset ends at the smooth outer lip.','The line points at a smooth edge. Look for a small coil that matches the enlarged spiral.'],
   ['At the coil','The same line ends on the spiral inside the shell.','Follow the line from the inset to the tight turn in the middle. The lip lies farther out.']],
  (id,b)=>{
   const paper='#f8efd7',brown='#57362a',ink='#342f27',rust='#ac572b',light='#f9dfad'
   const coil=path('M34 2C27 50 -48 44 -40 -11C-35 -49 25 -47 26 -9C27 19 -6 28 -16 7C-26 -14 -4 -24 5 -13Q14 -2 1 2',light,brown,2.8)+
    line('M29 4C23 39 -41 39 -35 -10C-29 -43 20 -40 20 -9C20 13 -4 20 -12 5Q-18 -10 -5 -13',rust,2.2)+
    seq(13,i=>turn(13+i*16.3,line('M-1 23L2 33',rust,1.3)))
   const shell=path('M-37 72C-94 62 -104 6 -78 -47C-55 -96 36 -95 66 -32C81 -4 80 31 53 60Q21 88 11 69Q-5 49 -37 72Z',paint(id+'shell'),brown,2.1)+
    path('M-65 53C-48 31 -10 25 3 51Q17 72 43 60Q22 94 5 74Q-23 48 -44 68Z',brown,rust,1.9)+
    path('M-41 73Q-8 30 10 63Q19 83 53 59Q23 97 3 76Q-20 59 -41 73Z',light,brown,1.6)+
    seq(23,i=>turn(-135+i*10.8,line('M-10 -42 Q8 -55 5 -72',brown,1.1)+
     line('M-7 -46Q7 -57 8 -69',i%3===0?paper:rust,i%3===0?3.1:1.5)))+
    path('M44 -22C71 9 51 66 -3 52C-58 43 -74 -3 -42 -36C-20 -62 30 -54 44 -22Z','#d29a5e',brown,2.1)+coil
   const aim=b?'109 128':'164 166'
   return back(tone(id+'shell',['#ad673b','#f4d690','#b7653e','#ecd4a2']))+
    field(paper)+line('M18 17H342M18 250H342',brown,1)+
    shift(107,126,shell,.97)+dot(273,95,66,'#fffaed',ink,1.7)+dot(273,95,61,paper,rust,1)+shift(275,96,coil,1.38)+
    text(100,235,'Whole shell',21,ink,700,'middle','serif')+text(274,195,'Coil detail',20,ink,700,'middle','serif')+
    change(line('M221 136L'+aim,paper,5)+line('M221 136L'+aim,'#1b4c4b',2.7)+
     shift(...aim.split(' ').map(Number),dot(0,0,5,'#1b4c4b',paper,2)))
  },'Illustrative drawing · no measured scale')

 register('ikat','Warp Ikat','Lettering on cloth','What happens to the notebook title when it crosses a dyed edge?',
  'A fictional notebook titled Warp Notes. Simulated warp threads run up the cover parallel to its left spine. Cream, coral and blue diamonds meet at slightly uneven thread ends.',
  [['On cloth','The dark letters sit directly on alternating light and dark threads.','Trace the lower edge of Notes. Parts of the letters merge with the deep blue dye.'],
   ['On paper','A cream label backs the same title. Every thread and letter stays in place.','The paper covers the joins behind the lettering. The woven edges remain visible above and below.']],
  (id,b)=>{
   const navy='#132444',teal='#087376',paper='#fff1cc',dye='#df5e42'
   const repeat=seq(28,i=>{
    const y=Math.min(29,Math.abs(13.5-i)*2+i*7%5)
    return rect(i*2,0,2,90,navy)+rect(i*2,6+y,2,74-y*2,paper)+rect(i*2,13+y,2,60-y*2,teal)+
     (y<24?rect(i*2,19+y,2,48-y*2,dye):'')+(y<14?rect(i*2,29+y,2,28-y*2,paper):'')+
     wash(.24,line('M'+(i*2+.45)+' 0v90',navy,.8))
   })
   const border=seq(3,i=>rect(0,0+i*89,8,89,dye)+rect(10,0+i*89,6,89,paper)+rect(19,0+i*89,4,89,teal))
   const cover=rect(52,18,253,229,navy,6)+rect(55,23,244,225,paper,5,navy,2)+
    seq(3,i=>line('M63 '+(235+i*4)+'H293','#ba8058',1))+rect(49,9,248,225,paint(id+'warp'),4,navy,2.7)+
    clipped(id+'edge',shift(67,8,border)+shift(264,8,border))+
    rect(49,9,19,226,teal,3,navy,2)+line('M62 14V230',paper,1.1)+
    change(rect(99,66,159,109,paper,2,navy,3)+rect(105,72,147,97,'none',0,dye,1.4),'','opacity="'+(b?1:0)+'"')+
    text(178,116,'Warp',42,navy,800,'middle','serif')+text(178,156,'Notes',42,navy,800,'middle','serif')
   return back(mask(id+'edge',rect(49,9,248,225,'#111',4))+
    `<pattern id="${id}warp" patternUnits="userSpaceOnUse" width="56" height="90">${repeat}</pattern>`)+
    field('#dbb891')+seq(10,i=>line('M0 '+i*32+'q122 18 371 -2','#bf9574',1))+
    shift(-4,6,cover)+shift(323,24,rect(0,0,15,184,teal,3,navy,1.7)+rect(-2,3,19,60,navy,4)+rect(0,57,15,6,dye,1)+
     line('M3 9V47',paper,2)+path('M0 183L8 210L15 183Z',paper,navy,1.6)+line('M8 203V212',navy,2.5),1,5)
  },'Simulated weave · fictional notebook')


 register('art-deco-2','Art Deco','Above the lift','Which clock position follows the seam between the lift doors?',
  'A lobby clock hangs between two stepped stone piers. A narrow brass diamond marks the seam in the lift doors below. The time and the stonework stay fixed.',
  [['Left of seam','The hands meet to the left of the diamond.','Trace straight up from the diamond. You reach the right half of the dial. The clock has a different center from the doors.'],
   ['On axis','The hands meet directly above the diamond.','Follow the seam through the diamond to the pin in the hands. The clock and both stepped piers now share one axis.']],
  (id,b)=>{
   const ink='#112f31',jade='#1e554d',light='#fbe8bc',sand='#c08046',blue='#213e47',pale='#ffe3a8'
   const door=path('M8 270V115H34V91H57V70H83V53H112V35H132V158H95V270Z',jade,ink,3)+
    line('M16 269V125H42V101H65V80H91V63H113',light,3)+
    line('M24 269V134H50V110H73V89H99V72H111',sand,3)+
    seq(4,i=>rect(39+i*14,151+i*4,7,119-i*4,i%2?blue:ink))+
    rect(103,189,76,81,paint(id+'door'))+
    line('M109 270V200H167V270M117 270V209H159V270M125 270V217H151V270',light,1.7)+
    line('M132 269V226H145V269',ink,2)+rect(158,213,10,52,blue,2,light,1.5)
   const clock=dot(0,3,61,ink)+dot(0,0,60,paint(id+'rim'),ink,2)+dot(0,0,53,light,ink,2.5)+
    dot(0,0,45,'none',sand,1)+seq(60,i=>turn(i*6,line('M0 -49V'+(i%5?-47:-43),ink,i%5?1:2.5)))+
    [[0,-22,'12'],[32,6,'3'],[0,39,'6'],[-32,6,'9']].map(([x,y,n])=>text(x,y,n,18,ink,800,'middle','serif')).join('')+
    path('M3 0L-3 4L-25 -16Z',jade,ink,1.5)+path('M-2 -4L4 2L30 -21Z',ink)+dot(0,0,5,sand,ink,2)
   return back(tone(id+'door',[blue,jade,ink])+tone(id+'rim',[sand,pale,sand,pale]))+
    field(ink)+path('M80 156V21H280V156Z',blue)+
    seq(6,i=>rect(109+i*26,22,12,140,jade))+
    line('M94 24V14H266V24M116 9H244',light,2)+mirror(door)+
    rect(77,152,206,41,ink,1,pale,2.5)+
    mirror(seq(3,i=>rect(85+i*11,160+i*4,78-i*19,3,i===1?sand:light)))+
    path('M180 153L198 172L180 192L162 172Z',sand,pale,2)+path('M180 163L188 172L180 182L172 172Z',jade)+
    line('M180 192V271',pale,3)+
    change(clock,'translate('+(b?180:151)+' 84)')
  },'Fictional lobby · original elevation')

 register('map-2','Transit Atlas','Cables over the ravine','Can you change cars where the two cables cross?',
  'Four circles mark boarding platforms in a fictional cable park. The orange cable runs from Pine to Crag. The dark cable runs from Nest to Mill. There is no circle at the crossing.',
  [['Touching','The orange cable touches the dark cable in the middle of the sign.','The cables seem to meet. Count the platform circles before planning a change. There are only four, all at the ends.'],
   ['Clear gap','The dark cable breaks on both sides of the orange cable.','The break lets your eye follow Pine to Crag over the other cable. No transfer is possible in the ravine.']],
  (id,b)=>{
   const ink='#16384a',paper='#fff9e4',red='#b53817',green='#438272'
   const pine=(x,y,s)=>shift(x,y,path('M0 0L-14 24H-8L-19 41H-4V48H4V41H19L8 24H14Z',green),s)
   const mount=(x,y,title,side)=>shift(x,y,dot(0,0,11,paper,ink,4)+
    text(side*20,7,title,20,ink,800,side>0?'start':'end'))
   const car=shift(28,23,line('M-12 -13H12M0 -12V-6',paper,3)+
    rect(-16,-6,32,20,paper,6)+rect(-12,-3,10,10,ink,2)+rect(2,-3,10,10,ink,2))
   return field(paper)+rect(0,0,360,47,ink)+car+text(59,32,'RAVINE CABLES',21,paper,750,'start','dm',1)+
    wash(.18,path('M0 84L45 54L64 76L81 64L142 127L214 81L230 96L284 50L360 91V214H0Z',green)+
     seq(5,i=>line('M-9 '+(109+i*11)+'L45 '+(64+i*11)+'L142 '+(142+i*9)+'L279 '+(65+i*11)+'L380 '+(116+i*11),ink,1)))+
    wash(.45,pine(11,119,.68)+pine(31,130,.59)+pine(332,121,.84)+pine(352,114,.72))+
    line('M78 89H113L161.26 133.08M191.74 160.92L240 205H282',ink,13)+
    change(line('M161.26 133.08L191.74 160.92',ink,13),'','opacity="'+(b?0:1)+'"')+
    line('M78 205H113L240 89H282',red,13)+
    mount(78,89,'Nest',-1)+mount(282,89,'Crag',1)+mount(78,205,'Pine',-1)+mount(282,205,'Mill',1)+
    line('M14 228H346',ink,1.8)+dot(24,248,8,paper,ink,3.4)+text(42,254,'Boarding platform',18,ink,700)
  },'Fictional network · schematic crossing')

 register('synth-2','Analog Synthesizer','Back to neutral','How many clicks to the right would bring the exposure slider back to zero?',
  'A silent exposure console has eleven settings from minus five to plus five. The stripe on the silver handle points to the fourth mark from the left. Each gap is one click.',
  [['Equal ticks','All eleven marks are the same length.','Count five gaps from either end to find zero. Now count from the stripe to that middle tick.'],
   ['Zero notch','The middle mark has a long stem and a small triangular notch.','Two clicks to the right. One long mark gives you a reference without putting a number under every tick.']],
  (id,b)=>{
   const black='#181716',ivory='#fff0c9',wood='#713619',amber='#ffc069',warm='#d5571d'
   const screw=(x,y,a)=>shift(x,y,dot(0,0,6,paint(id+'cap'),black,1.2)+line('M-4 0H4',black,2),1,a)
   const edge=rect(0,0,18,270,wood)+seq(7,i=>line('M'+(i*2.5)+' 0q-4 71 0 135t0 135',i%2?'#a25a31':'#512914',1))+
    rect(18,0,6,270,black)+line('M23 0V270','#8b6a4c',1.3)
   const sun=(x,y,dark)=>shift(x,y,dot(0,0,9,dark?black:amber,amber,2)+
    seq(8,i=>turn(i*45,line('M0 -13V-18',amber,2.4))))
   const tick=x=>line('M'+x+' 143v12',ivory,2.4)
   const slider=rect(-20,4,40,57,black,4)+rect(-20,0,40,56,paint(id+'cap'),4,black,2)+
    rect(-16,6,32,44,'#363331',2)+seq(6,i=>line('M-13 '+(10+i*7)+'H13','#aaa49a',1.4))+
    rect(-3,2,6,52,warm,1,black,1)+line('M0 5V51',amber,1.6)
   return back(tone(id+'cap',['#6f6f6c','#f9efda','#bcb7ae','#fff9ed','#8a857c'])+
    tone(id+'face',['#343635','#262829','#161718'])+dots(id+'grain',5,.52,'#565556'))+
    field(paint(id+'face'))+rect(24,0,312,270,paint(id+'grain'))+mirror(edge)+
    screw(38,16,35)+screw(322,16,135)+screw(38,254,65)+screw(322,254,5)+
    text(180,34,'EXPOSURE',24,ivory,750,'middle','dm',3)+line('M43 47H317',amber,1.4)+
    sun(65,79,true)+sun(295,79,false)+
    seq(11,i=>rect(97+i*15.3,65,13,28,'rgb('+(47+i*20)+','+(47+i*18)+','+(47+i*14)+')',1))+
    text(60,131,'−5',21,ivory,700,'middle')+text(300,131,'+5',21,ivory,700,'middle')+
    seq(11,i=>tick(60+i*24))+
    change(line('M180 143V123',ivory,3)+path('M171 111H189L180 123Z',ivory),'','opacity="'+(b?1:0)+'"')+
    rect(43,169,274,33,black,7,'#999187',1.1)+rect(54,181,252,8,'#050505',4)+
    shift(132,157,slider)+line('M54 229H306',amber,1.4)+mono(180,254,'ONE CLICK PER GAP',17,ivory,'middle')
  },'Fictional exposure control · static study')

 register('news-2','Newspaper','Two reports at the quay','Read down the ferry report. Where can you buy a ticket?',
  'A harbor bulletin has two short columns set on the same baselines. A ferry heads the left column and a tide gauge heads the right. The ferry report reads “First boat at six. Board at the pier. Tickets on deck.” The tide report reads “High tide at five. Low tide at noon. Mud at the steps.”',
  [['Open gutter','A narrow strip of paper separates the two reports.','If you follow the first line all the way across, the sailing time runs into a tide time. Try reading straight down from the ferry.'],
   ['Column rule','A fine vertical rule fills the gap between the reports.','Buy a ticket on deck. The rule keeps the ferry times and boarding details together. The right column reports the tide.']],
  (id,b)=>{
   const paper='#fff3d8',ink='#222321',red='#993321'
   const hatch=(x,y,n)=>seq(n,i=>line('M'+(x+5*i)+' '+y+'l6 -6',paper,1))
   const waves=(x,y,n)=>seq(n,i=>line('M'+(x+i*14)+' '+y+'q3 -3 7 0t7 0',ink,1.6))
   const boat=path('M-55 7H56L45 20H-37Z',ink)+hatch(-31,17,15)+
    rect(-35,-11,66,17,paper,0,ink,2)+rect(-18,-22,27,10,ink)+
    rect(14,-27,9,15,ink)+line('M14 -23H23',paper,2)+line('M-44 -8V-28M-44 -28l13 5h-13',ink,1.9)+
    seq(6,i=>rect(-31+10*i,-7,7,8,ink))+waves(-60,24,9)+waves(-44,29,7)
   const gauge=rect(-14,-29,28,49,paper,0,ink,2)+rect(-14,-29,10,45,ink)+
    seq(6,i=>line('M-4 '+(-24+i*7)+'h'+(i%2?7:14),ink,1.7))+
    waves(-62,13,9)+waves(-55,19,8)+waves(-63,25,9)+waves(-42,30,6)+
    line('M-56 -7l7 7 7 -7M-49 -21V0M35 -7l7 7 7 -7M42 -21V0',ink,2)
   const body=(x,head,rows)=>text(x,155,head,23,ink,800,'start','serif')+
    rows.map((s,i)=>text(x,187+27.5*i,s,18,ink,540,'start','serif')).join('')
   return back(dots(id+'stock',5,.34,'#c0a67a'))+field(paper)+rect(0,0,360,270,paint(id+'stock'))+
    line('M13 11H347M13 59H347M13 64H347M13 253H347M13 259H347',ink,1.6)+
    text(180,50,'The Quay',45,ink,720,'middle','news')+text(13,42,'LOCAL',16,red,800)+text(347,42,'8 MAY',16,red,800,'end')+
    shift(92,98,boat)+shift(265,98,gauge)+
    body(15,'First sailing',['First boat at six.','Board at the pier.','Tickets on deck.'])+
    body(191,'Falling tide',['High tide at five.','Low tide at noon.','Mud at the steps.'])+
    change(line('M180 74V242',ink,2),'','opacity="'+(b?1:0)+'"')
  },'Fictional local bulletin')

 register('cabinet-2','Museum After Hours','Ready for dispatch','Which pitcher belongs in the loan crate?',
  'Two ceramic pitchers wait on a shelf. The pitcher with a blue leaf is numbered 032. The pitcher with a red flower is numbered 036. Both shelf labels say Pitcher.',
  [['Name only','The paper tag on the wooden crate reads Pitcher.','Both names match. Without the number, a second person would have to guess which pitcher to pack.'],
   ['Add number','The same tag reads Pitcher 036.','Match 036 on the tag to 036 on the shelf. The red flower is a second way to check the pitcher before packing it.']],
  (id,b)=>{
   const deep='#112924',paper='#ffedc3',tawny='#b3753e',leaf='#145979',red='#a63820',dark='#342014'
   const pot=(x,n,blue)=>{
    const c=blue?leaf:red
    const stem=line('M1 30Q-5 11 1 -2M-1 22Q-22 23 -18 10Q-4 10 -1 22M0 16Q7 3 16 7Q12 18 0 16',c,2.4)
    const pattern=blue?path('M1 17Q-25 -3 1 -10Q14 0 1 17Z',leaf)+line('M1 17Q-3 3 1 -6',paper,1.5):
     shift(1,0,seq(6,i=>turn(i*60,oval(0,-8,4.6,6,c,paper,.7)))+dot(0,0,5,tawny,paper,1.2))
    const body='M-29 -47L15 -43Q8 -21 22 -12C44 8 30 31 15 38H-15C-39 27 -38 4 -23 -10Q-12 -23 -17 -36Z'
    return shift(x,63,oval(0,44,38,6,deep)+line('M13 -31C51 -44 51 1 28 12',tawny,10)+
     line('M13 -32C50 -45 50 0 28 11',paper,5)+path(body,paint(id+'clay'),dark,2)+
     path('M-28 -46Q-9 -57 15 -43Q-4 -35 -28 -46Z',dark,paper,2)+
     line('M-15 -29Q-3 -25 12 -29M-17 -23Q-3 -20 13 -23',c,3.2)+
     line('M-25 28Q0 37 25 28M-20 34Q0 41 20 34',c,2.5)+stem+pattern+
     rect(-18,38,36,6,c,2,paper,1.5)+rect(-70,54,140,35,paper,3,tawny,2)+
     text(-60,78,'Pitcher',19,deep,740)+mono(59,78,n,19,deep,'end'))
   }
   const fasten=x=>rect(x,165,32,105,'#403e31',2,dark,2)+line('M'+(x+5)+' 167V270','#ad9865',1.4)+
    seq(2,i=>dot(x+17,178+i*79,4,tawny,dark,1.4))
   return back(tone(id+'clay',['#ae743d','#ffefc6','#fff6df','#eec68f','#ae7740'])+
    tone(id+'lit',['#90783b','#3b5943','#142a23'],true))+
    field(deep)+oval(180,43,222,119,paint(id+'lit'))+rect(0,105,360,58,'#604025')+
    line('M0 106H360M0 160H360',tawny,4)+pot(92,'032',true)+pot(268,'036',false)+
    rect(0,165,360,105,'#b17a46')+seq(11,i=>line('M0 '+(171+10*i)+'q73 -7 165 1t206 -2',i===4?dark:'#956239',i===4?3:1.3))+
    fasten(23)+fasten(305)+rect(75,177,210,83,paper,3,dark,1.8)+
    rect(81,183,198,71,'none',2,tawny,1)+text(180,204,'ON LOAN',16,red,800,'middle','dm',3)+
    line('M93 212H267',tawny,1.4)+text(101,242,'Pitcher',24,dark,720)+
    change(mono(259,242,'036',24,dark,'end'),'','opacity="'+(b?1:0)+'"')
  },'Fictional collection · loan preparation')

 register('cabinet-3','Museum After Hours','The shell under glass','Use the bars below the shell. How wide is it in each view?',
  'A round, ribbed shell appears twice on a dark mounting board. The right drawing is twice the diameter of the left drawing. Both show the same shell.',
  [['One scale','Only the left view has a 10 mm bar. Two bars would span the small shell.','The small shell measures about 20 mm across. Borrowing its bar for the larger view would double that estimate.'],
   ['Local scales','Each view has its own 10 mm bar. The right bar is twice as long. Each shell spans two of its own bars.','Both views give about 20 mm. When you enlarge a detail, enlarge its scale bar by the same amount.']],
  (id,b)=>{
   const bg='#102532',bone='#fff0c7',blue='#8bd5c9',shadow='#442c25'
   const pt=(r,a)=>[rounded(r*Math.cos(a)),rounded(r*Math.sin(a))].join(' ')
   const coil=t=>4.4*Math.exp(.159*t)
   const spiral='M0 0'+seq(174,i=>'L'+pt(coil(i/10),i/10))
   const shell=dot(0,0,75,paint(id+'amber'),bone,2)+
    seq(40,i=>turn(i*9,path('M-3 -70Q-25 -55 -16 -36L-14 -36Q-18 -59 4 -69Z',i%2?'#ffe1a2':'#b67743')))+
    dot(0,0,68,'none','#a9683d',1)+dot(0,0,71,'none',bone,1.5)+
    seq(43,i=>{
     const a=1+i*.385,r=coil(a)
     return line('M'+pt(r,a)+'Q'+pt(r*.73,a-.34)+' '+pt(r*.377,a+.26),shadow,1.4)+
      line('M'+pt(r*.96,a+.05)+'Q'+pt(r*.76,a-.26)+' '+pt(r*.41,a+.32),bone,1)
    })+line(spiral,shadow,5)+line(spiral,bone,2.1)+dot(0,0,4,shadow)
   const ruler=(x,w)=>shift(x,213,line('M'+(-w/2)+' -6V6M'+(-w/2)+' 0h'+w+'M'+(w/2)+' -6V6',bone,3)+
    mono(0,33,'10 mm',19,bone,'middle'))
   return back(tone(id+'amber',['#72452b','#a96336','#df9f5a','#81462a','#e3ad66','#b17845'],true))+
    field(bg)+rect(8,8,344,254,'none',4,'#568386',1.4)+line('M134 23V247','#568386',1.1)+
    text(70,36,'Tray',19,blue,750,'middle')+text(242,36,'Detail',19,blue,750,'middle')+
    shift(70,123,shell,.5)+shift(242,123,shell)+ruler(70,38)+
    change(ruler(242,76),'','opacity="'+(b?1:0)+'"')
  },'Invented shell · scale exercise')

 register('cabinet-4','Museum After Hours','Turn the tray plan','Which numbered stone matches the star on the plan?',
  'A square tray holds four stones. A brass pin marks the upper left corner. The top row holds purple stone 1 and green stone 2. The bottom row holds silver stone 3 and orange stone 4. A separate plan has a star in the upper left cell. The plan can turn, but it cannot flip over.',
  [['No corner key','The plan has four identical corners.','The star seems to point to stone 1 if the two top edges match. Without a common mark you cannot tell which edge goes at the top.'],
   ['Match the pin','A matching brass pin appears in the lower right corner of the plan.','Turn the plan halfway around to bring the pins together. The star lands on the orange stone, number 4.']],
  (id,b)=>{
   const ink='#162b32',wood='#8e5334',linen='#f7e4bc',pin='#f1b844',sage='#2f4b49'
   const brass=dot(0,0,9,pin,ink,2.4)+dot(0,0,4,ink)+dot(-4,-4,1.6,linen)
   const quartz=path('M-22 7L-19 -11L-10 -20L2 -17L9 -22L19 -8L21 14L-6 21Z','#cfa7e0',ink,1.5)+
    path('M-22 7L-11 4L-10 -20L-4 -7L2 -17L-1 18L-6 21Z','#784e89')+
    path('M-1 18L2 -17L10 0L19 -8L21 14Z','#9e7cbf')+line('M4 -10L1 15M-15 -5L-15 1',linen,2)
   const cube=path('M-21 -12L3 -21L21 -8V14L-2 22L-21 9Z','#a7c971',ink,1.6)+
    path('M-21 -12L-1 1L-2 22L-21 9Z','#4c985e')+path('M-1 1L21 -8V14L-2 22Z','#256655')+
    line('M-14 -11L1 -17L12 -10M-8 -7L1 -11L5 -9M3 4L17 -2V9','#e4eba8',1.7)
   const pebble=path('M-23 3Q-12 -21 7 -18Q27 -13 21 6Q15 23 -10 16Q-27 12 -23 3Z',paint(id+'mica'),ink,1.4)+
    line('M-19 3Q-4 -7 11 -13M-21 8Q-1 -4 18 -9M-11 12Q5 4 15 3','#eaf1eb',1.4)
   const amber=seq(6,i=>turn(i*60,path('M-8 -5L-4 -20L4 -23L10 -7L0 2Z','#c76032','#893917',1.2)+
    path('M-4 -20L4 -23L2 -10Z','#ffce61')))+dot(0,0,9,'#ff9236','#7c3619',1.3)
   const star=path('M0 -22L6 -7L23 -7L10 4L15 21L0 11L-15 21L-10 4L-23 -7L-6 -7Z',ink)
   const tray=rect(9,49,162,162,wood,5,ink,2)+rect(15,55,150,150,'none',3,'#dea55e',1.6)+
    seq(4,i=>shift(55+i%2*70,94+70*Math.floor(i/2),rect(-33,-33,66,66,sage,3,ink,1.8)+
     shift(0,-7,[quartz,cube,pebble,amber][i],.94)+text(0,29,i+1,17,linen,760,'middle')))
   return back(tone(id+'mica',['#40505b','#adbfc6','#849198','#546973']))+
    field('#12262b')+text(90,32,'STONES',19,linen,750,'middle','dm',1.4)+text(270,32,'PLAN',19,linen,750,'middle','dm',1.4)+
    tray+shift(20,60,brass)+rect(189,49,162,162,linen,4)+rect(200,60,140,140,'none',1,ink,2)+
    line('M270 60V200M200 130H340',ink,2)+shift(235,95,star)+
    change(brass,'translate(340 200)','opacity="'+(b?1:0)+'"')+
    shift(44,240,brass)+text(63,247,'Brass corner pin',19,linen,600)
  },'Fictional mineral tray · orientation exercise')

 register('term-2','Phosphor Terminal','Two lines of weather','How many lines of output belong to WIND?',
  'A pier terminal shows the command WIND, then NORTH WEST and 12 KNOTS. The next command is TIDE, followed by FALLING. A new prompt waits below.',
  [['Flush replies','Every line starts at the same left edge. A chevron marks each command.','Look for the chevrons. The speed is on a second line between WIND and TIDE.'],
   ['Inset replies','The three lines of output move right. Each command stays at the left edge.','Two lines. The indent groups NORTH WEST and 12 KNOTS under WIND. TIDE begins at the left edge again.']],
  (id,b)=>{
   const coal='#221910',phosphor='#ffdb82',mark='#f8ac42',frame='#513c30'
   const sock=shift(287,40,line('M-19 14V-12',mark,2.5)+dot(-19,-13,2,mark)+
    path('M-16 -11L15 -5L17 3L-16 1Z',phosphor)+path('M-10 -10L-4 -9V2L-10 1ZM2 -8L7 -7L8 3L2 2Z',coal))
   const reply=(y,s)=>mono(38,y,s,20,phosphor)
   const direction=shift(260,130,seq(8,i=>turn(i*45,line('M0 -33V-28',mark,2)))+
    dot(0,0,38,'none',mark,1.6)+path('M-19 -19L11 -8L3 3L-8 11Z',phosphor)+
    path('M19 19L-8 11L3 3L11 -8Z','none',phosphor,1.4)+dot(0,0,4,coal,phosphor,1.5))
   const screen='M38 15Q180 6 322 15Q343 18 343 37Q350 135 343 233Q340 253 322 255Q180 264 38 255Q18 253 17 233Q10 135 17 37Q18 17 38 15Z'
   return back(tone(id+'crt',['#412b15','#31200f','#130d07'],true)+mask(id+'edge',path(screen,coal)))+
    field(frame)+path(screen,paint(id+'crt'),'#170f0c',6)+
    clipped(id+'edge',wash(.18,seq(64,i=>line('M10 '+(10+i*4)+'h340',coal,1))))+
    mono(38,48,'PIER WEATHER',19,mark)+sock+line('M38 60H321',mark,1.8)+direction+
    reply(86,'> WIND')+reply(171,'> TIDE')+reply(228,'>')+rect(62,212,12,19,phosphor)+
    change(reply(115,'NORTH WEST')+reply(143,'12 KNOTS')+reply(200,'FALLING'),'translate('+(b?26:0)+' 0)')
  },'Fictional readings · static terminal')

 register('term-3','Phosphor Terminal','A mark on the plotter','The plotter expects two numbers. Which character stopped the pen?',
  'A green plotter display shows a pen above a grid. The last command says MARK, then one two zero, then one, the letter O and five. The reply says DIGITS ONLY. A block waits at a new prompt.',
  [['Reply only','The reply names the problem but leaves both coordinates unmarked.','Compare the two round characters. The first coordinate has a slashed zero. The second contains the letter O.'],
   ['Point to error','A small pointer appears beneath the letter O in the second coordinate.','Replace the O with a zero to make 105. The pointer stays with the rejected line. The block below belongs to the next command.']],
  (id,b)=>{
   const panel='#071e1b',light='#90ffa9',grid='#245949',amber='#ffd276',dark='#04110f'
   const graph=rect(16,13,328,103,dark,3,grid,1.5)+
    seq(17,i=>line('M'+(20+20*i)+' 15v99',grid,1))+seq(5,i=>line('M17 '+(25+20*i)+'h326',grid,1))+
    line('M32 29V100H323M28 34l4 -5 4 5M317 96l6 4 -6 4',light,1.6)+
    line('M48 91L93 63L120 75L168 37L211 69L254 47',light,2.6)+
    [[48,91],[93,63],[120,75],[168,37],[211,69],[254,47]].map(([x,y])=>dot(x,y,3.3,panel,light,1.8)).join('')+
    path('M252 41L254 29L274 9L286 21L266 41L254 44Z',panel,light,2)+
    line('M254 29L266 41M259 25L272 37M254 43L253 38L259 43Z',light,1.8)
   // The pointer sits under a separately positioned letter, independent of font metrics.
   const character=(i,c)=>c===' '?'':mono(39+i*21,157,c,26,light,'middle')
   const letter=39+12*21
   return field(panel)+graph+Array.from('> MARK 120 1O5',(c,i)=>character(i,c)).join('')+
    change(path('M-8 9L0 0L8 9Z',amber)+rect(-2,8,4,5,amber),'translate('+letter+' 163)','opacity="'+(b?1:0)+'"')+
    mono(39,204,'DIGITS ONLY',21,amber)+line('M20 217H340',grid,1.4)+
    mono(28,248,'>',23,light)+rect(55,230,14,21,light)
  },'Fictional plotting terminal · static error example')

 register('term-4','Phosphor Terminal','Where will the note go?','Can you tell which outpost will receive the next line?',
  'A portable text terminal lists two connected outposts, COVE and REEF. One is the current destination. Their signal bars and the text history stay the same.',
  [['Plain prompt','The last line has only a chevron and a waiting block.','Both outposts are online. Neither the signal bars nor their order tells you which one will receive a note.'],
   ['Show name','The last line reads REEF, a chevron and a waiting block.','The note will go to REEF. Keeping the destination beside the cursor makes it visible at the moment you type.']],
  (id,b)=>{
   const shell='#293746',side='#141e28',metal='#9ca8ae',screen='#b7f5cc',ink='#092a32',paper='#fcf4dc'
   const rib=seq(16,i=>rect(4,31+i*13,12,7,side,2))
   const tower=shift(62,43,line('M-8 13L0 -7L8 13M-4 5H4',ink,2)+dot(0,-7,3,ink)+
    mirror(line('M5 -13Q12 -7 5 0M10 -17Q20 -7 10 3',ink,1.8)))
   const bars=x=>shift(252,x,seq(4,i=>rect(i*11,-6-i*4,7,6+i*4,screen)))
   const key=(x,word)=>shift(x,229,rect(0,3,82,27,side,5)+rect(0,0,82,26,metal,5,side,1.5)+
    line('M6 4H76',paper,1.2)+text(41,19,word,15,side,800,'middle','dm',.9))
   const prompt=mono(0,0,b?'REEF >':'>',22,screen)+rect(b?93:27,-17,13,19,screen)
   return back(tone(id+'case',['#627180',shell,'#415262'])+tone(id+'glass',['#10413e','#0f3738','#092a32']))+
    field(side)+rect(12,0,336,270,paint(id+'case'),16)+mirror(rib)+
    rect(24,11,312,209,side,10,metal,1.3)+rect(32,19,296,193,paint(id+'glass'),6)+
    rect(32,19,296,47,screen,5)+tower+mono(91,50,'OUTPOST LINK',20,ink)+
    rect(270,33,34,17,'none',2,ink,2)+rect(305,38,4,7,ink)+seq(3,i=>rect(274+i*9,36,7,11,ink))+
    mono(48,94,'> LIST',21,screen)+mono(74,122,'COVE',21,screen)+bars(122)+mono(74,150,'REEF',21,screen)+bars(150)+
    line('M48 164H312',screen,1)+change(prompt,'translate(48 195)')+
    key(44,'LIST')+key(139,'PORT')+key(234,'SEND')
  },'Fictional outposts · static message terminal')


 register('swiss-style-2','Swiss Modernism','A number across the hall','Which version lets you find room 12 from a distance?',
  'A suspended sign reads 12, Library, Bibliothèque. A white arrow points right on a red square. The two names start on the same left edge as the number.',
  [['Small number','The black 12 is about the height of a line of lettering. A large blank space sits above it.','Squint at the sign. The arrow is easy to find. Which shape tells you the room?'],
   ['Large number','The 12 fills most of the upper left corner. The names and right arrow stay in place.','Look from the number to the arrow. The taller figures make a second strong shape without moving the bilingual lines.']],
  (id,b)=>{
   const black='#121715',card='#f9f8f2',red='#e43118'
   const support=x=>rect(x,0,8,68,'#282d2d')+rect(x+1,0,2,68,'#bbbdb8')+rect(x-5,24,18,19,black,3)
   // The two custom figures share a baseline and left bearing at the same point in both states.
   const numbers=path('M0 -88L27 -108H50V0H23V-78L0 -62Z',black)+
    path('M65 -70C65 -94 83 -110 108 -110C135 -110 151 -97 151 -76C151 -60 141 -50 128 -41L103 -23H153V0H65V-20L108 -55Q125 -67 125 -76Q125 -88 109 -88Q92 -88 91 -70Z',black)
   return back(tone(id+'wall',['#bbbfb9','#eceae1','#c5c8c5'])+dots(id+'stone',6,.45,'#877e76'))+
    field(paint(id+'wall'))+field(paint(id+'stone'))+
    seq(5,i=>line('M'+(i*87+12)+' 0v270','#8e9893',.7))+
    path('M0 234L360 151V270H0Z','#9caaa9')+line('M0 245L360 162','#becac8',3)+
    support(73)+support(278)+wash(.2,rect(45,52,285,200,black,1))+
    rect(36,36,289,203,black,2)+rect(32,32,289,203,card,1)+
    rect(212,43,98,108,red)+path('M223 90H270L252 72L262 62L297 97L262 132L252 122L270 104H223Z',card)+
    shift(46,151,change(numbers,'scale('+(b?1:.28)+')'))+
    rect(45,162,265,3,black)+text(44,194,'Library',26,black,760)+
    text(44,222,'Bibliothèque',26,black,520)+seq(2,i=>dot(308,182+34*i,2.4,'#7f8682')+line('M306 '+(182+34*i)+'h4',black,.8))
  },'Fictional library sign · English and French')

 register('wood-2','Ukiyo-e','Rain on the crossing','Which skyline looks farther behind the bridge?',
  'A contemporary city scene. A red bicycle and railing enter from the left. Behind an arched bridge, a clock tower rises among the rooftops.',
  [['Dark skyline','The tower, roofs and bridge are close in tone. The bridge meets the roof shapes along its upper edge.','Follow the top of the bridge from right to left. Notice where the roofs make that edge hard to trace.'],
   ['Pale skyline','The same tower and rooftops are pale. The bridge forms a dark band in front of them.','The roofs recede as their contrast drops. The distant clock stays at the same height and the bicycle keeps its size.']],
  (id,b)=>{
   const ink='#153045',deep='#091c2a',steel='#44667a',cream='#ffedc0',red='#c84228'
   const sky='<linearGradient id="'+id+'sky" x2="0" y2="1"><stop stop-color="#5e8798"/><stop offset=".43" stop-color="#d4d7b8"/><stop offset=".56" stop-color="#ffdda5"/><stop offset=".58" stop-color="#5394a3"/><stop offset="1" stop-color="#1c4c68"/></linearGradient>'
   const street=seq(12,i=>{
    const h=[45,55,38,63,43,48,59,39,48,69,53,49][i]
    return shift(31*i-4,145-h,rect(0,0,32,h,ink)+
     path('M-3 1L4 -6H27L34 1Z',ink)+rect(6,-10,3,9,ink)+
     seq(3,j=>rect(6+8*j,4,4,7,(i+j)%3?steel:cream))+seq(3,j=>rect(6+8*j,15,4,7,(i+j)%4?steel:cream)))
   })
   const tower=rect(213,52,35,88,ink)+rect(209,72,43,6,ink)+rect(211,46,39,8,ink)+
    path('M209 48Q218 43 229 12Q240 43 252 48Z',ink)+line('M229 9V26',ink,1.4)+
    dot(230,62,9,cream)+line('M230 56V62L236 65',ink,1.5)+seq(3,i=>rect(218+9*i,83,4,18,steel))
   const arch='M0 118Q170 96 360 118V151H335Q280 105 229 151H208Q140 95 67 151H0Z'
   const bridge=path(arch,ink)+line('M0 118Q170 96 360 118',deep,4)+
    line('M0 112Q170 90 360 112',ink,2)+
    seq(25,i=>line('M'+i*15+' '+rounded(112-11*Math.sin(i*Math.PI/24))+'v7',ink,2))+
    line('M69 151Q140 96 206 151M231 151Q280 108 334 151',steel,2)
   const wheel=shift(50,233,seq(22,i=>turn(i*360/22,line('M0 0V-59',steel,1.2)))+
    dot(0,0,61,'none',deep,8)+dot(0,0,57,'none',cream,1.8)+dot(0,0,9,ink,deep,2))
   const bicycle=wheel+line('M51 232L95 133L27 99M92 137L21 163L-18 224',deep,12)+
    line('M51 232L95 133M92 137L21 163L-18 224',red,7)+
    line('M95 134L102 109Q105 103 119 103H140',ink,8)+line('M96 132L103 108Q105 103 113 103H137',red,3)+
    line('M115 103H141',deep,12)+line('M118 100H141','#c17a45',3)+oval(98,100,8,7,cream,ink,2)+line('M85 146L77 163',cream,3)+
    path('M107 125L181 118L170 165L118 167Z',deep,'#d6a564',1)+
    seq(7,i=>line('M'+(114+i*10)+' '+(130-i)+'l'+(10-i*3)+' 32','#bd7d44',2))+
    line('M110 138L177 132M114 151L173 146','#d09b57',3)
   return back(sky+dots(id+'grain',3,.35,ink))+field(paint(id+'sky'))+
    path('M0 84Q65 57 136 76T283 66Q322 59 360 68V99H0Z','#a7bcb1')+
    change(street+tower,'','opacity="'+(b ? .25 : 1)+'"')+
    rect(0,118,360,54,'#edce9d')+bridge+
    rect(0,151,360,119,'#35758a')+seq(83,i=>{
     const y=153+(i*11)%87,x=(i*151)%380-22
     return line('M'+x+' '+y+'h'+(5+i*9%42),i%3?steel:'#77a8ab',i%4 ? .9 : 2.3)
    })+seq(17,i=>line('M'+(263-(i*7)%29)+' '+(153+4*i)+'h'+(29+i%4*7),i%3?cream:'#de7139',1.7))+
    seq(5,i=>rect(8+i*92,189,8,99,deep)+rect(8+i*92,189,2,99,red))+
    path('M0 189L360 182V193L0 202Z',deep)+line('M0 190L360 183',red,3)+
    path('M0 251L360 232V270H0Z',ink)+bicycle+
    wash(.33,seq(96,i=>line('M'+((i*101)%383)+' '+((i*73)%287-23)+'l-7 20','#f4f6ec',.86)))+
    wash(.21,field(paint(id+'grain')))
  },'Fictional city view · a study of depth')

 register('natural-2','Natural History Illustration','First the whole seed','Which picture do you see first on this plate?',
  'An invented pair of winged seeds sits at the left. Two round details at the right show an oval base and the fine veins across one wing.',
  [['Equal sizes','The whole pair is about as tall as each circular detail. A wide blank margin surrounds the pair.','Try to locate the joining point of the two wings. At this size the base detail may draw your eye before you see the pair.'],
   ['Larger pair','The two wings spread across the left part of the plate. Each detail keeps its size and center.','Start with the two oval bases touching below the wings. Then find the fine curved veins in the lower circle. Only the whole pair grew.']],
  (id,b)=>{
   const sepia='#59311f',paper='#fff7dc',honey='#da9046',stem='#545831'
   const wing='M0 4C-18 -5 -40 -33 -58 -74C-76 -114 -108 -113 -97 -143C-90 -164 -56 -148 -43 -136C-15 -112 4 -56 5 -19Q5 -7 0 4Z'
   const base=oval(0,0,13,20,paint(id+'seed'),sepia,1.2)+seq(7,i=>{
    const x=(i-3)*2.6
    return line('M0 -18Q'+(x*1.9)+' -8 '+x+' 6Q'+(x*.4)+' 15 -1 18',i%2?paper:sepia,.68)
   })+seq(16,i=>dot(-6+(i*2.3)%12,-11+(i*5.7)%23,.65,sepia))
   const half=path(wing,paint(id+'wing'),sepia,1.45)+clipped(id+'outline',
    seq(23,i=>{
     const x=-103+i*3.1
     return line('M-2 -1Q'+(x*.15)+' '+(-8-i*2)+' '+(x*.39)+' -76T'+x+' -159',i%3?sepia:paper,i%4 ? .44 : 1.15)
    })+seq(21,i=>line('M'+(-2-i*2.7)+' '+(-9-i*6.8)+'l-24 -8',honey,.65))+
    seq(28,i=>dot(-74+(i*23)%70,-140+(i*31)%120,.52+i%4*.3,honey))+wash(.5,rect(-112,-164,126,184,paint(id+'dust'))))+
    line('M-3 0C-14 -46 -21 -87 -54 -136',stem,2.2)+
    line('M-3 0C-15 -40 -35 -90 -90 -144',paper,.85)+shift(-8,0,base,1,-18)
   const pair=line('M-29 23Q-6 27 2 -5L3 -13',stem,3)+half+group(half,'rotate(-7) scale(-1.05 .96)')
   const veins=rect(-46,-46,92,92,paint(id+'wing'))+seq(16,i=>{
    const d='M'+(-85+i*7)+' 58Q'+(-10+i*4)+' 10 '+(-37+i*8)+' -63'
    return line(d,sepia,i%3?1:2.5)+line('M'+(-81+i*7)+' 59Q'+(-8+i*4)+' 12 '+(-35+i*8)+' -63',paper,.9)
   })+seq(11,i=>line('M-45 '+(-34+i*7)+'l82 20',honey,.78))
   const lens=dot(0,0,39,paper,sepia,1.3)+dot(0,0,35,'none',honey,.7)
   return back(tone(id+'seed',['#805220','#d2a85f','#e8c38c','#795126'])+
    tone(id+'wing',['#be642e','#f9d28d','#d99846','#adb073'])+dots(id+'dust',3,.3,sepia)+
    mask(id+'outline',path(wing,sepia))+mask(id+'lens',dot(0,0,35,sepia)))+
    field(paper)+wash(.17,field(paint(id+'dust')))+
    line('M14 12H346M14 258H346M228 27V242',sepia,.8)+
    shift(112,119,change(shift(0,64,pair),'scale('+(b?1:.46)+')'))+
    shift(291,63,lens+shift(0,0,base,1.52,32))+
    shift(291,173,lens+clipped(id+'lens',veins))+
    text(112,237,'Whole pair',21,sepia,700,'middle','serif')+
    text(291,124,'Base',18,sepia,700,'middle','serif')+text(291,237,'Wing veins',18,sepia,700,'middle','serif')
  },'Invented specimen · no measured scale')

 register('ikat-2','Warp Ikat','One strand in a diagonal','Does a diagonal band need a diagonal thread?',
  'A sample board shows seventeen parallel strands. A rust band slopes down to the right across teal and cream lengths. A round brass tag hangs from one strand.',
  [['Together','The tagged strand hangs in the middle of the sloping band. A cream inspection space at right is empty.','Follow the strand above the brass tag. The rust sections on either side begin at different heights.'],
   ['Set apart','The tagged strand is alone at the right. The gap it left runs straight down through the sloping band.','The isolated strand is vertical. Short rust sections at different heights make the diagonal when the strands stand side by side.']],
  (id,b)=>{
   const walnut='#362422',ivory='#ffebc1',teal='#085659',rust='#c54421',gold='#dda747'
   const peg=x=>dot(x,28,4,walnut)+dot(x,28,2,gold)+dot(x,242,4,walnut)+dot(x,242,2,gold)
   const strand=i=>{
    const rise=55+i*5+(i%3-1)*2,blue=rise+45
    const length=(y,h,c)=>rect(-5.2,y,10.4,h,c)
    return rect(-5.4,36,10.8,191,walnut,5)+length(41,182,teal)+
     length(rise-9,68,ivory)+length(rise,34,rust)+length(blue-7,3,teal)+length(blue+1,6,teal)+
     length(204,4,gold)+length(210,2,ivory)+
     line('M-3 42V220','#ffffff42',1.6)+line('M4 42V220','#0a20274d',1.6)+
     seq(37,j=>line('M-4 '+(43+4.8*j)+'l8 3',j%2?'#fff6df49':'#140c0a49',.65))+
     line('M-4 39Q0 36 4 39M-4 223Q0 226 4 223',ivory,.9)
   }
   const bar=y=>shift(0,y,rect(14,-13,237,26,walnut,7)+rect(15,-12,235,22,paint(id+'wood'),6)+
    line('M23 -9H241',ivory,.7)+seq(4,i=>line('M30 '+(i*4-6)+'q76 -3 116 1t89 -1','#542a2199',.72)))
   return back(tone(id+'wood',['#7c4126','#cb8955','#824128'])+tone(id+'felt',['#192d30','#345758','#243d3e'])+
     tone(id+'tag',['#b97c27','#ffe4a0','#b7853e'])+dots(id+'cloth',4,.42,ivory))+
    field(paint(id+'felt'))+wash(.17,field(paint(id+'cloth')))+
    rect(271,17,73,236,ivory,3)+rect(276,22,63,226,'none',2,'#a37744',1)+
    seq(11,i=>line('M280 '+(45+i*18)+'h'+(i%5?5:11),'#97652d',1.2))+
    rect(27,39,213,187,'#917954')+bar(28)+bar(242)+seq(17,i=>peg(33+i*12.5))+
    seq(17,i=>i===8?'':shift(33+i*12.5,0,strand(i)))+
    change(strand(8)+line('M0 217V230',gold,2)+dot(0,229,9,paint(id+'tag'),walnut,1.4)+dot(0,229,3,walnut),
     'translate('+(b?308:133)+' 0)')
  },'Fictional diagram of color placement')

 register('ikat-3','Warp Ikat','Across a shade seam','Can you trace the saffron band across the join?',
  'A drum shade on a green ceramic lamp. Rows of dark blue arches and narrow saffron bands wrap around the shade. A vertical seam runs down its front.',
  [['Offset seam','On the right half the bands sit too low to meet their partners on the left. The two sides of each arch also miss each other.','Start on a narrow yellow stripe at the left. Check what touches it at the center seam.'],
   ['Matched seam','The stripes continue across the join. The blue arch over the seam has a single peak.','The whole right piece moved up together. Its tiny uneven color edges survive inside the larger continuous arch.']],
  (id,b)=>{
   const plum='#301e36',blue='#27354e',paper='#ffe6af',gold='#dc8623'
   const rim='M49 33Q180 50 311 33V153Q180 175 49 153Z'
   const bundle=seq(40,i=>{
    const x=i*2,d=(i-20)/20,y=rounded(7+24*d*d+(i*23%7)*.61)
    return rect(x,y,2.12,12,blue)+rect(x,y+15,2.12,5,'#b54c23')+
     rect(x,y+23,2.12,18,blue)+rect(x,61,2.12,5,gold)
   })
   const repeat='<pattern id="'+id+'tile" width="80" height="72" x="140" y="20" patternUnits="userSpaceOnUse">'+
    rect(0,0,80,72,paper)+clipped(id+'repeat',bundle+shift(0,-72,bundle))+
    seq(40,i=>line('M'+2*i+' 0v72','#47244028',.7))+line('M0 60H80M0 67H80',plum,1.4)+'</pattern>'
   const cloth=rect(49,-47,262,262,paint(id+'tile'))
   const foot='M156 173Q159 187 128 196C95 206 105 231 142 244Q180 252 218 244C255 231 265 206 232 196Q201 187 204 173Z'
   return back(tone(id+'glow',['#f5bc70','#975542','#3b2d3a'],true)+
    tone(id+'clay',['#113536','#2e6564','#83a288','#2b6060','#102c33'])+
    tone(id+'edge',['#21151d8c','#ffed9b18','#ffe6a21a','#21151d80'])+
    mask(id+'drum',path(rim,plum))+mask(id+'right',rect(180,0,144,180,plum))+
    mask(id+'repeat',rect(0,0,80,72,plum))+repeat)+
    field(paint(id+'glow'))+path('M0 226L360 210V270H0Z','#693b36')+
    line('M0 241L360 220M0 262L360 241','#b57248',1.1)+oval(183,246,107,13,'#341f29')+
    ellipseBase()+rect(173,7,14,19,'#ca9652',6,plum,1.8)+
    oval(180,33,131,16,'#4b2b31',plum,2)+oval(180,36,122,12,'#da9146')+
    clipped(id+'drum',rect(49,0,131,189,paint(id+'tile'))+
     clipped(id+'right',change(cloth,'translate(0 '+(b?0:25)+')'))+
     rect(49,25,262,150,paint(id+'edge'))+line('M180 30V170','#382636',1.1))+
    path(rim,'none',plum,2.4)+line('M52 36Q180 53 308 36M52 150Q180 171 308 150',paper,2)
   function ellipseBase(){
    return oval(180,243,43,9,'#c58d40',plum,2)+rect(172,140,16,41,'#bb7236',3,plum,2)+
     path(foot,paint(id+'clay'),plum,2)+oval(180,174,24,5,'#ca8f44',plum,1.6)+
     line('M143 200Q119 210 134 225',paper,3)+line('M118 228Q176 250 242 228','#a5b28f',1.2)+
     line('M130 236Q180 250 230 236',gold,1.3)
   }
  },'Fictional lamp · simulated textile and seam')

 register('ikat-4','Warp Ikat','From the gallery door','Which stripes can you follow to the fringe?',
  'A tall plum banner hangs in a bright gallery. Coral arrowheads fill its center. Two unbroken stripes run down the cloth, one on each side.',
  [['Low contrast','Dark violet stripes blend into the ground. The coral shapes stand out first.','Look just inside each outer edge. The two stripes have the same width all the way down, even where they are difficult to see.'],
   ['High contrast','Both side stripes are now cream. They form two continuous lines down to the loose ends.','Trace one cream line from the hanging rod to the fringe. Its color changed. The width, repeat and position stayed fixed.']],
  (id,b)=>{
   const plum='#481731',sand='#f4daa6',red='#ee6944',deep='#132930'
   const panel=seq(47,j=>{
    const x=86+2*j,v=Math.abs(j-23)/23,y=rounded(v*35+(j*19%7)*.55)
    return rect(x,y,2.2,18,red)+rect(x,y+22,2.2,6,'#f2a243')+rect(x,y+31,2.2,10,'#922c42')
   })
   const visitor=path('M270 207L276 185Q280 177 290 180Q298 182 298 194L297 211L301 239L295 240L286 214L281 242H274L277 209Z',deep)+
    dot(286,170,8,deep)+line('M283 176V183M273 239H280M294 239H301',deep,4)+
    path('M284 163Q292 157 296 168T302 181Q291 180 291 171Z',deep)+
    path('M278 182H292L294 206H273Z','#176064')+line('M281 188L277 201L269 207',deep,4)+
    rect(264,204,14,15,'#b05930',1,deep,1.4)
   return back(tone(id+'floor',['#aca79e','#f2e5d4','#b99075'])+dots(id+'wall',5,.33,'#8f857a')+
     mask(id+'banner',rect(67,30,132,176,plum)))+
    field('#e9dcc9')+field(paint(id+'wall'))+
    path('M0 0H360L235 22H0Z','#bfb4a7')+path('M237 22L360 0V234L237 214Z','#f8eddb')+
    path('M0 237L237 214L360 234V270H0Z',paint(id+'floor'))+
    seq(4,i=>path('M'+(253+27*i)+' '+(45-5*i)+'l16 -3v'+(111+8*i)+'l-16 -3Z','#aac4c9',deep,1.6))+
    seq(4,i=>path('M'+(259+28*i)+' '+(219+5*i)+'l18 3l-66 59h-33Z','#ffefca'))+
    path('M19 237L64 201H210L181 220Z','#b0a18a')+
    line('M49 26H217',deep,4)+line('M56 26L74 1M210 26L191 1',deep,1)+
    rect(67,27,132,177,plum,1)+seq(65,i=>line('M'+(69+i*2)+' 202v'+(6+i*5%7),i%3?plum:red,1.4))+
    clipped(id+'banner',seq(4,i=>shift(0,6+i*67,panel))+
     seq(7,i=>line('M'+(70+i)+' 32V201M'+(196-i)+' 32V201','#82233e',.82))+
     change('<path d="M75 29H81V205H75ZM185 29H191V205H185Z"/>','','fill="'+(b?sand:'#73274d')+'"')+
     seq(60,i=>line('M'+(69+i*2.2)+' 32V204','#250c292c',.65)))+
    line('M67 32H199M67 201H199','#e8915d',1.5)+rect(210,140,19,13,'#fffdf7')+
    line('M213 143H226M213 146H222M213 149H225','#645043',.7)+
    path('M249 245L276 238L302 238L271 247Z','#ae9b86')+visitor
  },'Invented exhibition · simulated banner')

 register('acid-graphics','Acid graphics','Stop at the date','Can you still tell the 2 from the 1?',
  'A lime ripple sits above a cream date strip.',
  [['Pulled','The 2 and 1 split across three positions.','The interruption reaches the facts.'],['Fixed','21 SEP sits on one baseline.','Stop the displacement above the band.']],
  (id,b)=>field('#171226')+seq(5,n=>line('M24 '+(44+n*19)+'q60 -55 156 0t156 0','#dbff37',8))+rect(24,160,312,82,'#fff2ce')+change(seq(4,n=>{
    const cut=id+n
    return back(mask(cut,rect(24,160+n*20,312,20,'white')))+clipped(cut,text(180+(b?0:[12,-18,25,-8][n]),221,'21 SEP',56,'#171226',800,'middle'))
  })))
 register('chrome-type','Chrome typography','How thick is the rim?','Does the ground show through the O?',
  'A silver oval catches a stripe of light across its waist.',
  [['Broad','The thick pale rim closes the oval.','A continuous white mass could be a disc.'],['Narrow','A dark opening separates two thin returns.','The O is legible again.']],
  (id,b)=>field('#23191c')+back('<linearGradient id="'+id+'s" x2="0" y2="1"><stop stop-color="#454444"/><stop offset=".5" stop-color="white"/><stop offset=".505"/><stop offset="1" stop-color="#ecece4"/></linearGradient>')+
    oval(180,135,84,113,paint(id+'s'),'white',3)+change(oval(180,135,26,67,'#23191c','#ffffe8',b?4:54)))
 register('variable-type','Variable typography','A place for the heat number','Where does the E end?',
  'Two outlined settings of Anybody share one size, weight and origin. An orange block reserves space for the heat.',
  [['Wide','The word runs into the block.','The 150 width crosses the boundary.'],['Narrow','The E stops before the orange block.','A width of 75 keeps the same cap height.']],
  (id,b)=>field('#122424')+change(b?"<g color=\"#fff8dc\" transform=\"translate(17 161) scale(0.036988891515008275 -0.036988891515008275)\"><g transform=\"translate(0 0) rotate(0) scale(1)\"><path d=\"M45.6 0H406.5V349.4H662.9Q902.4 349.4 942.8 506.9Q983.2 664.3 983.2 851.7Q983.2 1037.3 943.5 1193.7Q903.8 1350 662.9 1350H45.6ZM406.5 602.1V1097.3H540.6Q590.1 1097.3 607.0 1045.4Q624.0 993.6 624.0 850.7Q624.0 706.6 607.7 654.4Q591.5 602.1 540.6 602.1Z\" fill=\"currentColor\" /></g><g transform=\"translate(1020 0) rotate(0) scale(1)\"><path d=\"M33.6 0H401.3L444.3 316.3H668.0L710.0 0H1077.8L822.0 1351.6H287.1ZM476.8 564.6 553.8 1119.0H558.5L636.0 564.6Z\" fill=\"currentColor\" /></g><g transform=\"translate(2131 0) rotate(0) scale(1)\"><path d=\"M520.2 -8.1Q880.0 -8.1 942.8 171.6Q1005.6 351.3 1005.6 562.4H641.9Q641.9 328.7 611.4 286.7Q581.0 244.7 519.3 244.7Q456.1 244.7 422.3 290.8Q388.5 336.9 388.5 679.3Q388.5 1019.0 422.9 1064.6Q457.3 1110.2 519.3 1110.2Q581.4 1110.2 611.7 1068.7Q641.9 1027.1 641.9 788.8H1005.6Q1005.6 1009.8 943.5 1186.4Q881.4 1363.0 518.8 1363.0Q164 1363.0 95.1 1182.0Q26.1 1001.1 26.1 679.3Q26.1 358.8 95.1 175.4Q164.2 -8.1 520.2 -8.1Z\" fill=\"currentColor\" /></g><g transform=\"translate(3179 0) rotate(0) scale(1)\"><path d=\"M41.6 0H777.3V252.7H402.6V559.7H751.7V804.0H402.6V1097.3H777.3V1350H41.6Z\" fill=\"currentColor\" /></g></g>":"<g color=\"#fff8dc\" transform=\"translate(17 161) scale(0.036988891515008275 -0.036988891515008275)\"><g transform=\"translate(0 0) rotate(0) scale(1)\"><path d=\"M141.1 0H647.7V329.9H1288.0Q1610.3 329.9 1771.9 455.7Q1933.4 581.5 1933.4 841.8Q1933.4 1100.4 1772.8 1225.2Q1612.1 1350 1288.0 1350H141.1ZM647.7 654.7V1025.1H1162.0Q1298.1 1025.1 1365.9 982.6Q1433.8 940.1 1433.8 839.8Q1433.8 739.8 1366.8 697.3Q1299.9 654.7 1162.0 654.7Z\" fill=\"currentColor\" /></g><g transform=\"translate(2034 0) rotate(0) scale(1)\"><path d=\"M101.4 0H630.0L780.3 282.9H1587.1L1735.4 0H2264.0L1514.5 1352.7H852.9ZM913.0 589.9 1183.6 1101.5H1185.6L1456.2 589.9Z\" fill=\"currentColor\" /></g><g transform=\"translate(4396 0) rotate(0) scale(1)\"><path d=\"M1068.5 -8.2Q1526.6 -8.2 1775.9 157.0Q2025.2 322.2 2025.2 539.0H1506.0Q1506.0 469.6 1384.2 393.1Q1262.5 316.7 1059.6 316.7Q850.6 316.7 713.4 409.9Q576.3 503.1 576.3 677.8Q576.3 854.2 714.3 946.7Q852.4 1039.1 1059.6 1039.1Q1264.3 1039.1 1385.1 964.6Q1506.0 890.2 1506.0 822.8H2025.2Q2025.2 1039.6 1776.8 1201.8Q1528.4 1364 1068.5 1364Q611.0 1364 334.9 1186.4Q58.8 1008.7 58.8 677.8Q58.8 348.4 334.9 170.1Q611.0 -8.2 1068.5 -8.2Z\" fill=\"currentColor\" /></g><g transform=\"translate(6547 0) rotate(0) scale(1)\"><path d=\"M123.9 0H1760.5V324.9H630.5V528.5H1662.0V830.3H630.5V1025.1H1760.5V1350H123.9Z\" fill=\"currentColor\" /></g></g>")+rect(225,94,125,82,'#ff602f')+text(288,144,'HEAT 3',26,'#122424',700,'middle'))
 register('gradient-mesh','Gradient mesh','A single knot','Which corner of the field changes?',
  'A simplified four-corner patch has a cream upper left and two blue lower corners.',
  [['Dark','A navy knot crowds the last letters of SEA.','Trace the top edge to the dark knot.'],['Light','That knot turns pale. Both lower corners stay blue.','A local edit can preserve the base.']],
  (id,b)=>seq(54,n=>{
   const mix=(a,z,n)=>a.map((x,i)=>Math.round(x+(z[i]-x)*n))
   const c=a=>'rgb('+a.join(',')+')',y=n/53
   return back(tone(id+n,[c(mix([255,245,220],[25,42,160],y)),c(mix(b?[255,239,200]:[15,19,57],[71,35,154],y))]))+rect(0,n*5,360,6,paint(id+n))
  })+text(330,94,'SEA',83,'#161840',500,'end','serif'),'Schematic color patch. The gallery shows the full field.')

 register('low-poly','Low-poly illustration','A light between peaks','Which slope faces away from the sun?',
  'Two triangular peaks rise above a violet lake. A yellow sun sits between them.',
  [['Contradiction','Both peaks have a bright right side.','Look at the right peak. Its brightest slope points away from the sun.'],
   ['One source','Both inward slopes glow peach and the outside slopes turn purple.','Only the right peak has changed. The shadows now fall away from each other.']],
  (id,b)=>field('#9475c0')+dot(174,114,65,'#ffe8b0')+
   path('M-30 203L74 52L214 203Z','#ff967d')+path('M-30 203L74 52L90 148L60 203Z','#423273')+
   path('M74 52L90 148L157 142Z','#ffc393')+change(
    path('M141 203L266 37L400 203Z',b?'#423273':'#ff967d')+
    path('M141 203L266 37L252 144L287 203Z',b?'#ff967d':'#423273')+
    path('M266 37L252 144L183 147Z',b?'#ffc393':'#59458a'))+
   rect(0,203,360,67,'#60478f')+seq(5,j=>path(`M${130+j*6} ${210+j*12}h${90-j*10}l-55 3Z`,'#ffe8b0')))

 register('low-poly-2','Low-poly illustration','The wing fold','What happens at the joint?',
  'A folded teal wing ends in a long point on the left. Two pale triangular marks sit above the dark edge.',
  [['Open seam','A wedge of cream cuts between the two pale facets.','The background shows through and breaks the folded surface.'],
   ['Shared edge','Both triangles meet along one diagonal.','Move the corner onto the joint. The highlight now follows the bend without a gap.']],
  (id,b)=>field('#fff1ce')+path('M32 223L196 75L305 53L282 157L169 202Z','#103347')+
   path('M32 223L196 75L305 53L190 145Z','#fff1ce')+
   path('M32 223L196 75L190 145Z','#1a8794')+
   change(path('M'+(b?'196 75':'224 69')+'L305 53L190 145Z','#4db9ad'))+
   path('M190 145L305 53L282 157Z','#165b78')+path('M32 223L190 145L169 202Z','#125568'))

 register('duotone','Digital duotone','Three ridges','Which ridge hides when two shades meet?',
  'Under a salmon sun a dark foreground slope rises to the right.',
  [['Locked shadows','A single dark mass fills the valley below the rose hills.','The near and middle ridges share a shade. The middle crest disappears.'],
   ['Middle shade','A mulberry crest slopes down from left to right behind the darkest hill.','The endpoints stay fixed. One middle shade brings back the missing ridge.']],
  (id,b)=>field('#d37667')+dot(196,101,78,'#ff9370')+
   path('M0 125Q65 67 148 111T360 96V270H0Z','#ae5f5f')+
   change(path('M0 155Q61 107 139 160T360 157V270H0Z',b?'#773b53':'#351045'))+
   path('M0 219Q97 240 194 179T360 142V270H0Z','#351045'))

 register('duotone-2','Digital duotone','A change of palette','Can you still find the lighthouse window?',
  'A small lighthouse stands in front of a disc on a rocky point. The sky, rocks and tower use intermediate shades.',
  [['Plum to salmon','The window and sun are salmon. The roof and the sea below the cliffs are plum.','The roof is the darkest shape at the top of the tower.'],
   ['Teal to mint','The window and sun are mint. The roof and the sea below the cliffs are deep teal.','The hues change together. The brightest and darkest marks keep their places.']],
  (id,b)=>{
   const [dark,rock,wall,sky,light]=b?['#0c3947','#2f615f','#588879','#91cfA8','#bcffc7']:['#351045','#5d2a4e','#8a4757','#cc7265','#ff9370']
   return change(field(sky)+dot(182,123,102,light)+rect(0,187,360,83,dark)+
    path('M0 208L93 174L187 165L269 183L329 239H0Z',rock)+
    path('M159 99H205L218 180H145Z',wall)+rect(161,73,42,25,dark)+rect(168,78,28,15,light)+
    path('M148 73L182 45L216 73ZM149 98H215V106H149Z',dark)+rect(176,149,13,31,dark))
  })

 register('orphism','Orphism','A line of centers','Can you follow all three centers without changing direction?',
  'A large black and cream wheel sits between two smaller wheels striped in red, gold and blue.',
  [['Level','The three hubs line up across the middle.','The outer wheels hide part of the central disc.'],
   ['Rising','The left wheel moves down and the right one up.','The central disc has room to turn between two smaller circles.']],
  (id,b)=>{
   const wheel=(x,y)=>dot(x,y,73,'#ed4128')+dot(x,y,56,'#ffbc15')+dot(x,y,40,'#244ac2')+dot(x,y,19,'#fff1cc')
   return field('#fff1cc')+dot(180,135,125,'#1b1823')+dot(180,135,101,'#fff1cc')+
    dot(180,135,78,'#1b1823')+dot(180,135,48,'#fff1cc')+dot(180,135,25,'#1b1823')+
    change(wheel(83,b?194:135)+wheel(277,b?76:135))
  })

 register('orphism-2','Orphism','A change of neighbor','Does the red on the right seem to change?',
  'Two identical red diamonds sit in larger diamonds against cream.',
  [['Gold','Both diamonds have a gold border.','The red shapes share a color and a setting.'],
   ['Blue','The right diamond has a blue border.','The red is still the same on both sides. Compare the edges where red meets gold and blue.']],
  (id,b)=>{
   const tile=c=>path('M0 -86L86 0L0 86L-86 0Z',c)+path('M0 -44L44 0L0 44L-44 0Z','#ed4128')
   return field('#fff1cc')+shift(90,135,tile('#ffbc15'))+change(shift(270,135,tile(b?'#244ac2':'#ffbc15')))
  })

 const bay=(sea,hull)=>field(sea)+path('M43 131L316 122L253 185H107Z',hull)+
  line('M43 131L316 122M177 125V43L252 116','#fff3d6',8)
 register('fauvism','Fauvism','Repaint the sea','Can you follow the same dark keel?',
  'A pale mast rises from a violet boat. The two water colors have similar lightness.',
  [['Blue','A dark boat floats on blue.','Look along the bottom of the hull.'],
   ['Pink','The same boat floats on pink.','The change in lightness at the keel survives the change in hue.']],
  (id,b)=>change(bay(b?'#ef4374':'#408db7','#302255')))
 register('fauvism-2','Fauvism','Find the hull','Can the boat hold together?',
  'A pale mast rises above a sloping rim. Only the fill under the rim changes.',
  [['Lost','A light rim floats above uninterrupted pink.','The keel is missing.'],
   ['Found','A violet hull appears under the rim.','Recover the boat with one dark shape.']],
  (id,b)=>change(bay('#ef4374',b?'#302255':'#ef4374')))

 register('color-field-painting','Color Field painting','Hard or soft','How precisely can you place the join?',
  'The transition is centered halfway down. An orange stripe stays below it.',
  [['Hard','Pink ends on a straight edge against indigo.','Follow the horizontal seam.'],
   ['Soft','A violet transition separates pink and indigo.','Try to mark the seam with one line now.']],
  (id,b)=>field('#28194c')+rect(0,0,360,135,'#dd4c6a')+
   change(b?seq(30,i=>rect(0,105+i*2,360,2.2,'rgb('+(221-i*6)+','+(76-i*1.7)+','+(106-i)+')')):'')+
   rect(0,200,360,7,'#ff9822'))
 register('color-field-painting-2','Color Field painting','Band height','Which field feels larger?',
  'The bottom edge of the band stays fixed.',
  [['Wide','A broad apricot band sits on violet.','Gauge the field against the height of the band.'],
   ['Narrow','A narrow line runs low across violet.','Count how many lines could stack above it.']],
  (id,b)=>field('#512c76')+change(rect(0,b?193:137,360,b?7:63,'#ffa544')))

 const verse=(angle,x)=>field('#f7e8c6')+text(20,39,'tap',24,'#151925')+text(88,81,'skitter',30,'#151925')+
  shift(50,168,text(0,0,'SPLASH',50,'#b72a18',800),1,angle)+text(x,235,'gone.',24,'#151925')
 register('futurist-typography','Futurist typography','A rising word','Where does the voice pick up?',
  'Read tap, skitter, SPLASH, gone.',
  [['Level','All four words sit level.','Read the words at one pace.'],
   ['Rising','SPLASH tilts up to the right.','Try a quicker third beat.']],
  (id,b)=>change(verse(b?-12:0,262)))
 register('futurist-typography-2','Futurist typography','Time for silence','How long is the last pause?',
  'Read tap, skitter, SPLASH, gone.',
  [['Near','The last word begins under the left edge of SPLASH.','Read the ending without a pause.'],
   ['Far','The last word waits at the right edge of the page.','Let your voice wait for the eye to travel.']],
  (id,b)=>change(verse(0,b?262:50)))

 const keys=Object.freeze(Object.keys(defs))
 const has=key=>typeof key==='string'&&Object.hasOwn(defs,key)
 const mounted=new WeakMap()
 let serial=0

 // The host belongs to the caller. Only the section appended here is replaced or removed.
 function mount(host,key,initial=0){
  if(!host||typeof host.append!=='function'||!has(key))return null
  mounted.get(host)?.destroy()
  const entry=defs[key],uid='fcs-'+(++serial)+'-'
  const root=document.createElement('section')
  root.className='fcStudy'
  root.setAttribute('aria-labelledby',uid+'title')
  root.dataset.study=key
  root.innerHTML=`<h3 id="${uid}title">${esc(entry.title)}</h3>
   <p class="fcQuestion" id="${uid}question">${esc(entry.question)}</p>
   <figure><div class="fcFrame" id="${uid}drawing"></div>
    ${entry.notice?'<figcaption>'+esc(entry.notice)+'</figcaption>':''}</figure>
   <div class="fcSwitch" role="group" aria-labelledby="${uid}title" aria-describedby="${uid}question">
    ${entry.states.map((s,i)=>`<button type="button" aria-controls="${uid}drawing" data-side="${i}">${esc(s.label)}</button>`).join('')}
   </div>
   <p class="fcAnswer" role="status" aria-atomic="true"></p>
   <details class="fcRead"><summary>Read the drawing</summary><p></p></details>`
  const buttons=Array.from(root.querySelectorAll('.fcSwitch button'))
  const frame=root.querySelector('.fcFrame')
  let current=-1
  function show(i){
   if(i===current||i!==0&&i!==1)return
   current=i
   const side=entry.states[i],desc=entry.base+' '+side.description
   root.dataset.side=String(i)
   buttons.forEach((el,n)=>el.setAttribute('aria-pressed',String(n===i)))
   frame.innerHTML=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 270"
    role="img" aria-labelledby="${uid}label" aria-describedby="${uid}desc"
    stroke-linecap="round" stroke-linejoin="round" focusable="false">
    <title id="${uid}label">${esc(entry.name+' · '+side.label)}</title>
    <desc id="${uid}desc">${esc(desc)}</desc>${entry.draw(uid,i===1)}</svg>`
   root.querySelector('.fcRead p').textContent=desc
   root.querySelector('.fcAnswer').textContent=side.note
  }
  buttons.forEach((button,n)=>{
   button.addEventListener('click',()=>show(n))
   button.addEventListener('keydown',ev=>{
    if(ev.altKey||ev.metaKey||ev.ctrlKey||ev.shiftKey)return
    const i=({ArrowLeft:0,ArrowRight:1,Home:0,End:1})[ev.key]
    if(typeof i!=='number')return
    ev.preventDefault()
    ev.stopPropagation()
    buttons[i].focus()
    show(i)
   })
  })
  const handle=Object.freeze({show,get side(){return current},destroy(){
   root.remove()
   if(mounted.get(host)===handle)mounted.delete(host)
  }})
  show(initial===1?1:0)
  host.append(root)
  mounted.set(host,handle)
  return handle
 }
 // Related comparisons keep their own state while the gallery stays on the same picture.
 function choose(host,key){
  const related=keys.filter(id=>id===key||id.startsWith(key+'-')&&/^\d+$/.test(id.slice(key.length+1)))
  if(related.length<2)return mount(host,key)
  const wrap=document.createElement('div')
  wrap.className='fcChoose'
  const options=related.map((id,i)=>'<option value="'+esc(id)+'">'+(i+1)+' · '+esc(defs[id].title)+'</option>').join('')
  wrap.innerHTML='<label><span>Choose a drawing</span><select>'+options+'</select></label><div class="fcHost"></div>'
  const picker=wrap.querySelector('select')
  const frame=wrap.querySelector('.fcHost')
  const sides=new Map()
  let active=key,handle=mount(frame,key)
  picker.addEventListener('change',()=>{
   sides.set(active,handle.side)
   active=picker.value
   handle=mount(frame,active,sides.get(active))
  })
  host.append(wrap)
  return true
 }
 window.FormaControlledStudies=Object.freeze({has,keys,mount,choose})
})()
