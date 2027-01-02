// Vector specimen art. Local geometry, no external assets.
let serial=0
const times=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join(''),pi=Math.PI,
 esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),
 group=(s,t='',attrs='')=>`<g transform="${t}" ${attrs}>${s}</g>`,
 box=(x,y,w,h,c,r=0,stroke='none',sw=1,o=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" stroke="${stroke}" stroke-width="${sw}" opacity="${o}"/>`,
 circ=(x,y,r,c,stroke='none',sw=1,o=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${stroke}" stroke-width="${sw}" opacity="${o}"/>`,
 path=(d,c='none',s='none',sw=1,o=1)=>`<path d="${d}" fill="${c}" stroke="${s}" stroke-width="${sw}" opacity="${o}"/>`,
 line=(x,y,u,v,c,w=1,o=1)=>path(`M${x} ${y}L${u} ${v}`,'none',c,w,o),
 spin=(s,d,x=120,y=120)=>group(s,`rotate(${d} ${x} ${y})`),
 word=(s,x,y,z,c,f='Arial',weight=600,anchor='start',spacing=0,extra='')=>`<text x="${x}" y="${y}" font-family="${f}" font-size="${z}" font-weight="${weight}" fill="${c}" text-anchor="${anchor}" letter-spacing="${spacing}" ${extra}>${esc(s)}</text>`,
 poly=(x,y,r,n,ratio=1)=>'M'+Array.from({length:n*2},(_,i)=>[x+r*(i%2?ratio:1)*Math.sin(i*pi/n),y-r*(i%2?ratio:1)*Math.cos(i*pi/n)].map(p=>p.toFixed(1)).join(' ')).join('L')+'Z',
 fonts={grotesk:'Arial, sans-serif',block:'Impact,Arial Black,sans-serif',geo:'Century Gothic, Trebuchet MS,sans-serif',serif:'Georgia,serif',book:'Times New Roman,serif',caps:'Georgia,serif',mono:'Consolas,Courier New,monospace',round:'Trebuchet MS,Arial,sans-serif',hand:'Segoe Print,Comic Sans MS,cursive'},
 bright=c=>[1,3,5].reduce((a,i,j)=>a+[.299,.587,.114][j]*parseInt(c.slice(i,i+2),16),0)>149,
 ink=c=>bright(c)?'#121323':'#ffffff'
function art(k,B,F,A,D,id){
const g='url(#g'+id+')',h='url(#h'+id+')',blank='none',
 rings=(n,x,y,r,s,w,c)=>times(n,i=>circ(x,y,r+i*s,blank,c,w)),
 dots=(n,m,d,r,c,x=0,y=0)=>times(n*m,i=>circ(x+i%n*d,y+Math.floor(i/n)*d,r,c)),
 hatch=(n,c,w=1)=>times(n,i=>line(0,i*240/n,240,i*240/n,c,w,.6)),
 stars=(n,c)=>times(n,i=>path(poly((31*i*i+5)%232+4,9+(53*i)%223,2+i%5,4,.23),c)),
 waves=(n,c,y,d=8)=>times(n,i=>path(`M-10 ${y+d*i}q32 -20 65 0t65 0t65 0t65 0`,blank,c,2)),
 leaf=(x,y,s,deg,c)=>group(path('M0 0Q-45 -38 0 -90Q45 -38 0 0Z',c)+line(0,0,0,-78,B,1.6),`translate(${x} ${y}) rotate(${deg}) scale(${s})`),
 flower=(x,y,s,c)=>times(8,i=>spin(leaf(x,y,s,0,c),i*45,x,y))+circ(x,y,9,F),
 sun=(c=A,y=92)=>circ(120,y,82,c)+times(8,i=>box(30,y-8+i*12,178,2+i*.8,B)),
 grid=(y,c)=>times(15,i=>line(120,y,(i-7)*42+120,245,c,1.4))+times(8,i=>line(0,y+2*i*i,240,y+2*i*i,c,1.2)),
 landscape=(c=A)=>circ(167,67,44,c)+path('M-10 183L56 104L96 143L151 90L245 190V242H-10Z',D)+path('M-5 174Q68 122 152 180T250 156V250H-5Z',F)+waves(4,B,202,10),
 coast=()=>path('M0 150 Q42 98 114 139T240 120V240H0Z',D)+path('M0 165 Q85 112 154 165T240 151V240H0Z',F),
 pointer=(x,y,r,c)=>path(poly(x,y,r,4,.22),c)
switch(k){
case 'color-field-painting':return box(0,0,240,120,D)+times(24,i=>box(0,88+i*2,240,3,B,0,'none',0,i/24))+box(0,164,240,9,A)
case 'futurist-typography':return word('tap',13,40,30,F,fonts.serif)+spin(word('skitter',67,72,32,F,fonts.serif),-14,67,72)+spin(word('SPLASH',12,179,49,A,fonts.grotesk,900),-16,12,179)+path('M10 196L222 144L184 181Z',F)+word('gone.',170,220,21,F,fonts.serif)
case 'orphism':return circ(120,120,123,A)+circ(120,120,95,F)+circ(120,120,70,B)+path('M71 71A69 69 0 0 1 169 169Z',D)+circ(120,120,35,A)+[[42,196],[199,38]].map(([x,y])=>circ(x,y,68,D)+circ(x,y,51,B)+circ(x,y,36,A)+circ(x,y,18,F)).join('')
case 'fauvism':return path('M0 105L98 34L200 60L240 43V240H0Z',D)+path('M0 107L240 88V240H0Z',A)+times(17,i=>line(37*i%232,119+i*7,37*i%232+25,115+i*7,i%2?B:D,4))+path('M86 162L212 156L185 184L115 182Z',F)+line(86,162,212,156,B,5)+path('M144 158L136 89L191 147Z',B)+path('M0 240L41 114L24 33L51 80L102 24L55 103L29 240Z',F)
case 'low-poly':return circ(142,98,55,F)+path('M0 180L69 55L175 180Z',D)+path('M69 55L74 132L175 180Z',A)+path('M69 55L85 88L71 108Z',F)+path('M81 180L196 39L253 180Z',A)+path('M196 39L178 132L253 180Z',D)+path('M196 39L187 87L166 76Z',F)+path('M0 153L117 194L0 233ZM240 153L122 195L240 233Z',D)
case 'duotone':return circ(144,94,60,F)+path('M0 112Q62 48 134 121Q201 69 240 86V240H0Z',A)+path('M0 146Q33 134 93 155Q144 170 203 119L240 107V240H0Z',D)+path('M0 167Q75 143 158 193L240 161V240H0Z',B)
case 'ma':return circ(166,60,25,A)+path('M0 169L89 91L196 178L240 158V203H0Z',D)+path('M0 157L102 189L240 123V179L0 209Z',F)+line(59,215,169,215,D,2)
case 'museum':return box(39,200,162,40,F)+box(59,190,122,10,D)+spin(box(58,36,104,145,A,52)+box(83,61,54,95,B,27),27)+circ(155,150,38,F)+circ(155,150,20,B)
case 'mag':return box(43,0,180,240,D)+circ(146,74,59,A)+path('M0 182C184 213 51 44 240 22V184Q163 128 130 241H0Z',F)+times(9,i=>line(9,191+i*5,136-i*7,191+i*5,B,1))
case 'ency':return rings(3,120,120,104,5,1,F)+times(7,i=>`<ellipse cx="120" cy="120" rx="${11+i*15}" ry="104" fill="none" stroke="${F}" stroke-width="1.5"/>`)+times(7,i=>`<ellipse cx="120" cy="120" ry="${11+i*15}" rx="104" fill="none" stroke="${F}" stroke-width="1"/>`)+path('M55 96L93 60L133 73L111 98L75 109L87 129L48 118ZM143 119L164 107L183 126L171 136L163 177L142 179L139 150L122 134Z',A,F,1)
case 'grunge':return spin(box(0,45,240,151,F)+box(10,55,220,131,'none',0,B,4)+word('PIER',120,119,77,B,fonts.block,800,'middle')+word('0 4',120,173,52,A,fonts.block,900,'middle')+times(170,i=>box((i*37)%234,48+(i*51)%145,3+i%7,i%4,B,0,blank,1,.45)),-14)
case 'zine':return spin(box(13,12,212,217,F)+path('M0 70L240 11L201 111L31 193L64 117Z',A)+dots(10,8,17,3,B,43,44)+word('04',114,172,151,F,fonts.block,900,'middle'),8)+spin(box(48,179,154,33,B)+word('HARBOR',125,204,23,F,fonts.block,700,'middle',3),-10)
case 'sticky':return spin(box(4,33,100,101,A)+word('Meet',54,96,22,F,fonts.hand,500,'middle'),-9)+spin(box(138,114,93,106,D)+word('Walk',184,180,22,F,fonts.hand,500,'middle'),9)+path('M112 46Q184 26 188 100L167 78M188 100L208 72M139 202Q63 226 44 161L68 179M44 161L30 189',blank,F,4)
case 'scrap':return spin(box(24,16,185,212,'#fff')+box(36,28,161,158,D)+circ(96,80,38,'#f6ce76')+path('M36 155L85 105L115 120L158 77L197 121V186H36Z',F)+box(69,4,85,26,'#cfaf71',0,blank,1,.75)+word('Pier 04',116,216,19,F,fonts.hand,500,'middle'),-8)
case 'sketch':return times(9,i=>line(0,31+i*23,240,31+i*23,D,.6,.45))+path('M24 150L116 157L203 145L184 184L56 187ZM107 145L106 24L41 132ZM116 146L121 53L179 134Z',B,F,3)+path('M19 146L113 161L209 141M105 29L37 135L109 140M170 34Q206 7 213 47T166 30',blank,A,2)+waves(2,D,207,9)
case 'solar':return circ(125,83,74,D)+times(7,i=>box(20+i*31,147-(i%4)*25,22,101,F,8)+times(3,j=>box(25+i*31,155-(i%4)*25+j*11,9,5,B)))+leaf(116,236,1.55,-54,A)+leaf(103,241,1.48,45,A)+leaf(121,240,1.1,3,D)
case 'organic':return path('M22 147Q-8 29 93 21T216 102T151 225T22 147Z',D)+path('M2 223Q69 178 78 80T170 92T232 191Q148 166 136 224Z',A)+leaf(81,232,2,29,F)+leaf(73,232,1.7,-21,F)
case 'postmodernism':return circ(119,120,108,D)+path('M33 240L140 15L213 240Z',A)+times(7,i=>box(93+i*13,65,8,135,F))+box(80,45,110,20,B)+box(80,200,110,16,B)+spin(box(49,30,20,220,F),-36)
case 'new-wave-typo':return spin(times(10,i=>box(8,20+i*16,224,7,A))+word('18',119,174,191,F,fonts.block,900,'middle'),-16)+spin(box(21,140,215,42,D)+word('September',130,170,27,F,'Arial',800,'middle'),17)
case 'flat-design':return circ(120,120,117,D)+path('M22 145H219L172 195H58Z',F)+path('M115 33V135H37ZM128 67L181 135H128Z',A)+waves(2,B,198)
case 'material-design':return times(12,i=>spin(circ(120,45,43,A),30*i))+circ(120,120,65,D)+path('M80 120L110 151L158 90',blank,F,14)
case 'soft':return circ(128,129,100,'#bcc9d9')+circ(110,112,100,D)+circ(119,119,100,B)+circ(125,125,75,D)+circ(115,115,75,'#c0cad6')+circ(120,120,73,B)+path('M89 119L112 142L155 98',blank,A,9)
case 'clay':return times(6,i=>spin(circ(120,51,45,h),i*60))+circ(120,120,54,g)+circ(104,109,7,F)+circ(136,109,7,F)+path('M100 132Q120 155 140 132',blank,F,6)
case 'saas':return box(3,25,233,190,'white',15,F,1)+box(3,25,233,39,A,11)+circ(22,45,5,B)+circ(39,45,5,B)+circ(56,45,5,B)+times(3,i=>box(20,83+i*42,25,25,D,6)+box(60,88+i*42,126+i*12,8,F,4)+box(60,101+i*42,82+i*12,6,A,3))
case 'civic':return box(17,12,206,216,B,0,F,5)+box(17,12,206,40,A)+times(3,i=>box(35,75+i*40,24,24,B,0,F,3)+box(70,82+i*40,132,8,F))+box(35,193,169,16,D)+path('M37 79L48 94L66 72',blank,A,5)
case 'skeuomorphism':return box(13,18,214,210,g,22,F,2)+box(20,24,200,197,B,17,F,2)+times(30,i=>line(44+i*5,37,47+i*5,37,F,1.5)+line(44+i*5,209,47+i*5,209,F,1.5))+box(36,53,168,137,F,6)+word('SEP',120,89,32,B,'Georgia',800,'middle')+word('18',120,164,83,B,'Georgia',700,'middle')+box(10,104,43,31,A,8)+circ(35,119,7,F)
case 'space':return stars(16,F)+circ(123,111,86,D)+path('M12 168Q106 150 157 38Q180 170 228 168Z',A,F,3)+box(34,171,173,8,F,4)+times(3,i=>box(49+i*53,185,38,9,A,4))
case 'horror':return box(10,10,220,220,B,0,F,2)+path('M27 210L78 60H153L214 210Z',D)+box(87,25,67,149,F)+box(96,33,58,141,B)+circ(146,101,3,A)+hatch(64,B,2)+word('REC',32,42,18,F,fonts.mono)+circ(21,36,5,A)+word('19:30',155,212,17,F,fonts.mono)
case 'rpg':return path('M120 10L220 48V130Q214 183 120 230Q26 183 20 130V48Z',D,F,6)+path('M120 28L201 61V127Q192 170 120 207Q45 170 39 127V61Z',B,F,3)+path(poly(120,116,76,8,.28),A,F,2)+circ(120,116,26,F)+circ(120,116,10,B)
case 'synthwave':return sun(g)+path('M0 79L62 134L85 95L122 153L168 108L193 137L240 66V240H0Z',B,D,2)+grid(151,D)
case 'psychedelic-posters':return times(16,i=>spin(path(poly(120,120,116-7*i,8,.82),[D,B,A,F][i%4]),i*8))
case 'pop-art':return dots(19,19,13,3,D,3,3)+path(poly(120,120,115,11,.69),A,F,5)+spin(word('04!',120,151,88,B,fonts.block,900,'middle',0,'stroke="#15112a" stroke-width="2"'),-13)
case 'dada':return spin(box(74,7,91,228,F),-32)+times(4,i=>spin(box(15+52*i,78,55,83,i%2?A:B,0,F,2)+word('TIDE'[i],42+52*i,142,56,F,i%2?'Georgia':fonts.block,900,'middle'),i%2?-10:14,45+52*i,118))+circ(43,39,28,A)
case 'noir':return box(10,10,220,220,F)+box(17,17,206,206,B)+spin(box(-60,76,345,85,D),-30)+circ(128,85,49,F)+path('M38 222Q64 128 129 128Q197 128 209 222Z',F)+spin(box(31,82,168,26,A),-6)



case 'swiss-style':return circ(120,120,118,A)+times(9,i=>spin(box(116,1,8,238,B),i*20))+circ(120,120,43,F)+circ(120,120,16,B)
case 'bauhaus':return box(4,4,114,114,D)+path('M126 116L236 4V116Z',F)+path('M4 236L118 124V236Z','#efa916')+circ(177,180,56,A)+times(6,i=>line(12+i*19,4,12+i*19,118,B,4))
case 'de-stijl':return box(0,0,153,150,A)+box(162,0,78,53,'#ffcd0b')+box(0,156,49,84,D)+path('M157 0V240M0 153H240M157 58H240M54 153V240M157 212H240',blank,F,8)
case 'constructivism':return circ(152,114,80,F)+circ(152,114,53,B)+path('M0 45L168 107L0 204Z',A)+spin(box(0,202,218,12,F)+box(85,221,155,6,A),-18)
case 'op-art':return rings(14,120,120,6,8,4,F)+circ(151,106,64,B)+rings(9,151,106,4,7,3.5,F)
case 'atomic':return spin(box(35,54,155,158,D,53),-22)+circ(177,163,53,A)+path(poly(98,104,86,9,.16),F)+circ(98,104,16,B)+circ(205,20,16,'#eda719')+pointer(25,206,24,F)
case 'streamline':return circ(120,111,100,A)+times(6,i=>box(50-i*11,50+i*26,209,19,F,9))+path('M0 112Q125 112 240 35L208 192H58Z',B)+path('M0 144L230 86L199 197H60Z',F)+waves(4,D,205)
case 'art-deco':return times(25,i=>spin(path('M120 212L108 46L120 15L132 46Z',i%2?B:D,A,1.2),i*6-72,120,212))+path('M2 233H238M12 225H228M30 217H210',blank,A,2)+circ(120,203,14,A)
case 'art-nouveau':return box(35,7,170,225,D,85,F,3)+box(44,17,152,206,B,76,F,1.5)+circ(120,81,53,A)+rings(6,120,81,31,3,1.1,B)+times(2,i=>group(path('M120 228 C-60 102 85 0 65 95S5 200 100 222',blank,F,4)+leaf(93,204,.84,-19,D)+leaf(99,210,.84,-58,F)+flower(24,117,.23,A),i?'translate(240 0) scale(-1 1)':''))+leaf(120,222,1,0,F)
case 'craft':return times(9,i=>flower(43+77*(i%3),43+77*Math.floor(i/3),.42,i%2?D:A))
case 'wood':return landscape()+path('M0 216Q56 138 91 110T166 129Q123 108 117 156T187 240H0Z',F,B,3)+times(8,i=>path(`M${i*12} 239Q99 104 136 119`,blank,B,2))
case 'tile':return times(16,i=>group(path(poly(30,30,39,8,.63),i%2?A:F,B,2)+path(poly(30,30,27,8,.49),D,B,2)+circ(30,30,7,B),`translate(${i%4*60} ${Math.floor(i/4)*60})`))
case 'illuminate':return box(12,12,216,216,D,0,F,4)+box(25,25,190,190,B,0,'#c09531',7)+word('N',120,178,175,A,'Georgia',600,'middle')+times(4,i=>spin(flower(23,23,.28,'#d4a239'),90*i))
case 'press':return rings(3,120,120,99,7,3,A)+word('18',120,151,106,F,fonts.block,900,'middle')+box(48,167,144,5,A)+word('SEPT',120,197,24,F,'Arial',800,'middle',5)
case 'riso':return circ(98,103,91,A)+circ(148,138,87,D,'none',0,.74)+group(dots(30,30,8,2,F,3,2),'','opacity=".6"')+times(6,i=>box(33,126+i*9,171,3,B))
case 'news':return landscape(F)+hatch(66,B,1.4)+spin(box(-60,100,382,k==='noir'?72:14,A,0,'none',0,.8),-24)
case 'executive':case 'lux':return box(18,5,204,230,D,100)+circ(120,105,86,g)+times(14,i=>box(10,130+i*7,220,2.5,B))+box(2,202,236,38,F)+box(15,196,210,6,A)
case 'field':return circ(116,120,105,D,blank,0,.21)+circ(159,71,44,k==='solar'?D:A)+path('M90 240Q104 124 143 35',blank,F,3)+times(5,i=>leaf(97+8*i,215-i*27,1-i*.095,-46+i*6,F)+leaf(99+8*i,218-i*27,.96-i*.08,57,k==='solar'?A:D))+leaf(136,86,.75,8,F)
case 'min':return circ(119,119,118,F)+box(119,0,121,240,B)+times(10,i=>line(131+11*i,0,131+11*i,240,F,2))
case 'neo':return dots(12,12,20,3,F,10,10)+path(poly(120,119,115,12,.72),A,F,6)+circ(120,118,63,k==='neo'?D:B,F,6)+circ(98,104,8,F)+circ(142,104,8,F)+path('M87 128Q120 180 153 128',blank,F,7)
case 'web-brutalism':return box(0,0,240,240,D)+path('M15 222L211 26M15 25H214V222',blank,F,27)
case 'memphis':return circ(93,80,79,A)+path('M100 205L180 22L235 205Z',D,F,4)+spin(times(7,i=>box(41,60+i*13,106,5,F)),24)+dots(8,5,13,3,F,126,170)+path('M2 162l22 23 23-23 22 23 23-23 22 23',blank,F,7)
case 'max':return spin(box(42,16,163,183,F),18)+spin(box(18,28,174,180,D),-10)+spin(box(34,51,171,135,B)+circ(122,112,50,A)+word('18',123,137,67,F,fonts.block,900,'middle')+box(66,34,100,27,A,0,blank,1,.75),9)+path(poly(191,183,48,12,.72),A,F,2)
case 'gen':return times(32,i=>path(`M-10 ${i*8} Q60 ${30+i*13} 120 ${120+64*Math.sin(i*.13)}T250 ${i*8}`,blank,i%3===0?F:i%3===1?A:D,k==='gen'?1.6:7))
case 'bento':return box(3,3,130,141,A,23)+box(143,3,94,141,D,23)+box(3,154,234,83,F,22)+pointer(68,74,52,B)+circ(190,77,33,F)+times(7,i=>box(26+i*28,194-15*Math.sin(i),13,24+15*Math.sin(i),B,6))
case 'glass':return circ(97,85,80,g)+circ(169,167,63,h)+box(25,69,186,121,F,24,F,1,.18)+box(20,64,186,121,B,24,F,2,.64)+circ(60,100,18,A)+box(90,94,91,10,F,6)+box(40,143,140,12,F,6,blank,1,.6)
case 'panel':return circ(120,120,111,g,F,4)+circ(120,120,95,B,F,3)+times(36,i=>spin(box(118,31,4,i%3?10:18,F),10*i))+spin(path(poly(120,120,73,4,.16),A,F,2),25)+circ(120,120,10,F)
case 'people':return circ(110,114,101,D)+circ(130,59,27,F)+path('M64 224L90 104Q119 68 157 112L203 222Z',A)+path('M129 113Q52 155 15 75M147 117Q222 145 220 20',blank,F,22)+circ(25,32,22,A)
case 'manual':case 'blue':return times(3,i=>group(path('M16 65L119 14L224 65L119 116Z',i===1?A:B,F,2)+path('M16 65V74L119 125L224 74V65M119 116V125',blank,F,2),`translate(0 ${(2-i)*48})`))+path('M12 10V228M228 10V228M6 18H234M6 216H234',blank,F,1)
case 'tape':return box(2,19,236,202,F,17)+box(12,31,216,148,B,10)+times(4,i=>box(12,116+i*13,216,11,i%2?D:A))+box(24,68,192,66,F,28)+times(2,i=>circ(62+i*116,101,25,D,B,4)+path(poly(62+i*116,101,21,8,.61),B)+circ(62+i*116,101,10,F))+path('M35 214L47 184H193L205 214Z',D)+circ(89,199,7,F)+circ(151,199,7,F)
case 'aero':return box(0,0,240,240,g,40)+path('M0 189Q95 124 240 159V240H0Z',D)+times(7,i=>circ(20+i*33,150-90*Math.sin(i*.62),14+i*2,h,'white',2,.88)+circ(15+i*33,144-90*Math.sin(i*.62),5,'white'))
case 'vaporwave':return sun(g)+box(0,139,240,105,B)+grid(140,D)
case 'y2k':return circ(118,119,82,h)+times(3,i=>spin(`<ellipse cx="120" cy="120" rx="122" ry="38" stroke="${i===1?A:F}" stroke-width="3" fill="none"/>`,-25+i*8))+pointer(196,44,34,D)+pointer(30,170,21,F)
case 'web1':case 'pixel-art':return stars(45,F)+times(20,i=>box(12*i,12*(10+Math.round(Math.sin(i*.52)*3)),12,200,D))+times(20,i=>box(i*12,12*(14+Math.round(Math.sin(i*.62+1)*2)),12,110,A))+box(129,86,48,50,F)+box(119,96,68,30,F)+box(140,97,10,10,B)+box(158,97,10,10,B)
case 'cyber':return circ(120,93,75,k==='cyber'?D:A)+times(13,i=>box(i*20,90+42*Math.cos(i*1.32),22,214,B,0,F,1)+times(3,j=>box(i*20+5,95+j*14+42*Math.cos(i*1.32),11,6,A)))+hatch(39,B,2)
case 'term':return word('>_',120,155,120,F,fonts.mono,700,'middle')
case 'os':return box(15,43,81,40,'#ffbd27',7,F,3)+box(15,63,201,122,'#f0bd3b',5,F,3)+path('M15 185L45 93H236L216 185Z','#ffe69e',F,3)
case 'radar':return rings(5,120,120,22,22,1.2,A)+times(8,i=>spin(line(120,6,120,119,A,1,.6),45*i))+times(30,i=>spin(line(120,120,120,13,A,3,i/45),i*2))+circ(157,76,6,D)+circ(85,178,5,D)
case 'map':return path('M12 229V126L85 53H226M236 189H99L53 143V0',blank,A,12)+path('M50 238L193 95V0',blank,D,12)+[[53,85],[132,53],[193,53],[53,143],[99,189],[172,189],[100,189],[193,95]].map(([x,y])=>circ(x,y,10,B,F,3)).join('')
case 'topo':return times(16,i=>path('M'+Array.from({length:81},(_,j)=>{let a=j*pi/40,r=(9+i*7)*(1+.17*Math.sin(a*3+i*.055)+.09*Math.cos(a*7));return [120+r*Math.cos(a),120+r*Math.sin(a)].map(Math.round).join(' ')}).join('L'),blank,F,i%4?1:2))+circ(120,120,9,A)
case 'graph':return times(11,i=>spin(line(120,120,120,30,F,1)+circ(120,30,7+i%3*5,i%2?D:A),i*360/11))+circ(120,120,28,F)
case 'data':return times(8,i=>box(6+i*29,197-i*18+25*Math.sin(i*1.3),20,33+i*18-25*Math.sin(i*1.3),i===7?D:A))+line(0,230,240,230,F,2)
case 'iso':return [[120,80],[69,108],[171,108],[120,135],[120,51]].map(([x,y])=>group(path('M0 -30L52 0L0 30L-52 0Z',D,F,2)+path('M-52 0V39L0 69V30Z',A,F,2)+path('M0 30V69L52 39V0Z',B,F,2),`translate(${x} ${y})`)).join('')
case 'surrealism':return box(33,31,174,212,F,87)+box(33,125,174,115,F)+circ(109,96,66,h)+box(0,193,240,47,D)+path('M58 193L0 240H155L183 193Z',F)
case 'type':return times(5,i=>word('TIDE',120,74+i*38,82,i===3?A:B,fonts.block,900,'middle',0,`stroke="${F}" stroke-width="1.5"`))
case 'raw':return word('Index',2,80,68,F,'Georgia',700)+['Home','About','Contact'].map((s,i)=>word('• '+s,8,124+39*i,30,A,'Georgia',400)+line(28,128+39*i,25+s.length*14,128+39*i,A,1)).join('')
default:return word('Aa',120,180,170,F,'Georgia',500,'middle')
}
}
