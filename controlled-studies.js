/* Original two-state drawings for optional Forma profile comparisons.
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
 window.FormaControlledStudies=Object.freeze({has,keys,mount})
})()
