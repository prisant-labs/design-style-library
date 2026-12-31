/* Original, editable teaching illustrations. SVGs carry their source notes
   and use system font fallbacks when opened outside the app. */
const lessonPlates=(()=>{
 const pairs=[['#ff4f84','#2242ab'],['#ff8341','#43229f'],['#ee5072','#027a75']]
 const many=(count,fn)=>Array.from({length:count},(_,i)=>fn(i)).join('')
 const rect=(x,y,w,h,fill,edge='none',weight=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${edge}" stroke-width="${weight}"/>`
 const dot=(x,y,r,fill,edge='none',weight=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${edge}" stroke-width="${weight}"/>`
 const stroke=(d,ink,width=1,fill='none')=>`<path d="${d}" fill="${fill}" stroke="${ink}" stroke-width="${width}"/>`
 const label=(s,x,y,n,fill,spacing=2,font='monospace',weight=500,align='middle')=>`<text x="${x}" y="${y}" text-anchor="${align}" font-family="${font}" font-size="${n}" font-weight="${weight}" letter-spacing="${spacing}" fill="${fill}">${e(s)}</text>`
 const reflect=body=>body+'<g transform="translate(960 0) scale(-1 1)">'+body+'</g>'
 const group=(transform,body)=>'<g transform="'+transform+'">'+body+'</g>'
 const metallic=(id,colors)=>'<linearGradient id="'+id+'">'+colors.map((c,i)=>'<stop offset="'+i/(colors.length-1)+'" stop-color="'+c+'"/>').join('')+'</linearGradient>'
 const star=(x,y,h,fill)=>stroke(`M${x} ${y-h}l${h*.18} ${h*.82} ${h*.52} ${h*.18} ${-h*.52} ${h*.18} ${-h*.18} ${h*.82} ${-h*.18} ${-h*.82} ${-h*.52} ${-h*.18} ${h*.52} ${-h*.18}Z`,'none',0,fill)
 function deco({preset,amount,mono,fault}){
  const [ground,dark,light,mid,pale]=mono?['#faf8ef','#fff','#1a1918','#1a1918','#1a1918']:[
   ['#0f2423','#0a191a','#e6b668','#9c6735','#fff1ba'],
   ['#f8d8b4','#feebcc','#164f55','#be5946','#0c3945'],
   ['#60202b','#481624','#ffd9a2','#cc874d','#ffe9bb']][preset]
  const gilt='url(#foil)',h=amount
  const crown=i=>'M'+(104+i*9)+' 580V'+(166+i*9)+many(h,()=>`h${288/h}v-20`)+`H480`
  const sky=many(35,i=>{
   const a=i/34*Math.PI
   return stroke('M480 384L'+(480+500*Math.cos(a))+' '+(384-500*Math.sin(a)),mid,i%3===2?3:1)
  })
  const side=many(3,i=>stroke(crown(i),gilt,i===0?5:1.6))+
   many(4,i=>stroke(`M${36+i*12} 606V${40+i*12}H${138+i*10}l22 22h118`,gilt,i===1?4:1.6))+
   many(4,i=>stroke(`M${50+i*10} ${213-i*6}V${505+i*12}`,light,2))+
   many(6,i=>rect(141+i*12+Math.floor(i/3)*10,416+i*11,5,155-i*11,gilt))+
   stroke('M113 381h131l30 31h206',gilt,3)+stroke('M101 254h185l27-21h167',gilt,3)+
   many(3,i=>stroke(`M${257-i*9} 580V${507-i*9}h60l26-22h137`,gilt,2))+
   many(6,i=>rect(275+i*14,524,8,54,gilt))+
   many(3,i=>stroke(`M${365+i*7} 578V516H480`,gilt,3))+
   star(63,160,19,light)+star(207,214,10,light)
  return '<defs>'+metallic('foil',[mid,pale,light,pale,mid])+'<clipPath id="sky"><path d="'+crown(2)+'V384H122Z"/><path transform="translate(960 0) scale(-1 1)" d="'+crown(2)+'V384H122Z"/></clipPath></defs>'+
   rect(0,0,960,640,ground)+rect(22,22,916,596,'none',gilt,3)+
   '<g clip-path="url(#sky)">'+sky+dot(480,270,113,dark,gilt,3)+dot(480,270,102,'none',mid,2)+
   many(19,i=>group('rotate('+(i-9)*10+' 480 267)',stroke('M480 178V248',i%2?mid:light,i%2?2:4)))+'</g>'+
   rect(106,249,748,142,dark)+rect(110,381,740,198,dark)+
   reflect(side)+rect(87,266,786,102,dark,gilt,2)+
   label('O R B I T',fault?557:480,345,85,gilt,13,'Georgia,serif')+
   label('C  I  N  E  M  A',480,448,19,pale,3,'Arial,sans-serif',600)+
   star(480,131,29,pale)+star(480,546,18,pale)+
   many(3,i=>stroke('M'+(56+i*10)+' '+(579+i*10)+'H'+(904-i*10),i===1?light:mid,i===1?4:1.6))
 }
 function riso({preset,amount,pink,blue,fault}){
  const [red,navy]=pairs[preset]
  const cross=(x,y)=>group('translate('+x+' '+y+')',dot(0,0,7,'none',navy,1)+stroke('M-12 0H12M0 -12V12',navy,1))
  const title=fill=>label('LOW',62,151,128,fill,-8,'Arial,sans-serif',900,'start')+label('TIDE',62,260,128,fill,-8,'Arial,sans-serif',900,'start')+
   label('FIELD   /   EDITIONS',68,55,18,fill,3,'monospace',700,'start')+
   label('Nº  04',871,55,18,fill,3,'monospace',700,'end')
  const sun=dot(629,278,206,red)+
   stroke('M43 351 Q160 226 384 339 T918 269V594H43Z','none',0,'url(#coral)')+
   many(13,i=>rect(485+i*15,482+i*6,278-i*25>0?278-i*25:0,2,red))
  const wave=stroke('M42 390C290 203 512 509 916 246V596H42Z','none',0,navy)+
    stroke('M42 312Q189 236 463 333T916 196V315Q723 439 462 393T42 421Z','none',0,'url(#blueScreen)')
  const waves=many(30,i=>{
   const y=350+i*9
   return stroke(`M32 ${y}Q202 ${y-95+i*2} 456 ${y}T928 ${y-87+i*2}`,'white',i%4===0?3:1.5)
  })
  const screen=(id,c,r,tilt)=>`<pattern id="${id}" patternUnits="userSpaceOnUse" width="7" height="7" patternTransform="rotate(${tilt})">${dot(3.5,3.5,r,c)}</pattern>`
  const shoal=many(4,i=>group('translate('+(810+i*28)+' '+(110-i%2*22)+') scale('+(1-i*.1)+')',stroke('M-15 0Q-7 -3 0 5Q5 -5 15 -6',navy,3)))
  return '<defs>'+screen('coral',red,2.7,45)+screen('blueScreen',navy,2.25,12)+
    '<clipPath id="margin">'+rect(42,24,876,572,'white')+'</clipPath>'+
    '<mask id="ripples">'+rect(0,0,960,640,'white')+'<g stroke-linecap="round">'+waves.replaceAll('stroke="white"','stroke="black"')+'</g></mask></defs>'+
    rect(0,0,960,640,'#fbf1da')+'<g clip-path="url(#margin)" style="isolation:isolate">'+
    (pink?group('translate('+amount+' '+amount*.42+')',sun+(fault?title(red):'')):'')+
    (blue?'<g style="mix-blend-mode:multiply">'+title(navy)+shoal+'<g mask="url(#ripples)">'+wave+'</g></g>':'')+
    '</g>'+(blue?cross(24,24)+cross(936,24)+cross(24,616)+cross(936,616)+label('COASTAL OBSERVATIONS     /     PRINT SERIES',480,622,14,navy,4):'')
 }
 const specimens=['Jade scarab','Amber atlas','Azure weevil','Cloud moth','Spotted beetle','Reserved']
 const address=i=>'AB'[Math.floor(i/3)]+(i%3+1)
 function insect(i){
  const winged=i===1||i===3, shell='url(#shell'+i+')'
  const ink='#231a13',cream='#f4d49b'
  const limb=stroke('M-22 -20Q-51 -22 -48 -48L-56 -53M-19 1L-51 9L-56 21M-18 32L-43 60L-56 63',cream,2)+
   stroke('M-7 -41Q-22 -77 -31 -75',cream,1.8)+dot(-31,-75,2,cream)
  const wing=stroke('M-6 -11 C-27 -31 -103 -67 -114 -34 C-117 -18 -101 -3 -68 21 Q-69 60 -41 62 Q-11 64 -4 26Z',ink,2,shell)+
   many(9,j=>stroke(`M-6 1Q${-46+j*2} ${-12+j*3} ${-102+j*5} ${-32+j*9}`,ink,1))+
   stroke('M-96 -46Q-98 -18 -63 14Q-65 43 -35 58M-77 -42Q-81 -15 -54 11L-34 55',cream,3)+
   stroke('M-105 -38Q-91 -21 -80 6M-64 29Q-51 44 -50 55',ink,3)+
   dot(-44,30,12,ink,cream,3)+dot(-44,30,5,cream)+dot(-57,-16,8,ink,cream,2)+
   many(5,j=>dot(-87+j*8,-38+j*3,2.5,cream))
  const beetle=stroke('M-1 -20Q-41 -48 -34 21Q-27 66 -1 70Z',ink,2,shell)+
   many(5,j=>stroke(`M${-5-j*5} -18Q${-10-j*6} 28 -5 ${66-j*4}`,ink,.75))+
   (i===4?many(4,j=>dot(-15-j%2*8,-8+j*17,5,'#ffe4a0')):'')
  return dot(0,-37,winged?9:16,shell,ink,2)+
   rect(-5,-32,10,94,ink)+reflectBug(limb+(winged?wing:beetle))+
   `<ellipse cy="-25" rx="${winged?10:28}" ry="${winged?25:15}" fill="${shell}" stroke="${ink}" stroke-width="2"/>`+
   (winged?many(10,j=>rect(-4,-7+j*6,8,3,cream)):'')
 }
 function reflectBug(body){return body+group('scale(-1 1)',body)}
 function cabinet({preset,amount,cell,fault}){
  const [ground,box,trim,mount,type]=[
   ['#100e0e','#172922','#c39752','#f7e4bb','#301c0b'],
   ['#101624','#243d56','#b5c8ce','#e9f0ea','#142033'],
   ['#ead5af','#e9dcbc','#674228','#fff9df','#3d250f']
  ][preset]
  const shades=['#339674','#d17938','#0086aa','#c8b884','#743d78']
  const defs=shades.map((c,i)=>metallic('shell'+i,['#24180e',c,'#ffe2a0',c,'#24180e'])).join('')+
   metallic('brass',[trim,mount,trim,mount,trim])+
   '<radialGradient id="pool"><stop stop-color="#ffe3a0" stop-opacity=".29"/><stop offset="1" stop-color="#ffe3a0" stop-opacity="0"/></radialGradient>'
  const mounts=many(6,i=>{
   const selected=cell===i,alpha=selected?1:amount/100
   const shape=i===5?stroke('M-38 0H38M0 -38V38',trim,1)+dot(0,0,33,'none',trim,1):insect(i)
   const slip='<g class="fullSlip">'+rect(-116,85,232,32,mount)+label(address(i)+'  '+specimens[i],0,107,17,type,.2,'monospace',600)+'</g>'+
    '<g class="shortSlip" display="none">'+rect(-57,75,114,42,mount)+label(address(i),0,108,35,type,.8,'monospace',700)+'</g>'
   const panel=rect(-143,-113,286,242,box,selected?trim:ground,selected?4:2)+
    (selected?rect(-136,-106,272,228,'none',trim)+rect(-139,-109,278,233,'url(#pool)')+rect(-16,-109,32,7,trim):'')+
    '<g opacity="'+alpha+'">'+shape+(fault?slip:'')+'</g>'+(fault?'':slip)
   return group('translate('+(182+i%3*298)+' '+(190+Math.floor(i/3)*256)+')',panel)
  })
  return '<defs>'+defs+'</defs>'+rect(0,0,960,640,ground)+
   rect(17,17,926,606,'none',trim,3)+rect(26,26,908,588,'none',trim)+
   label('E N T O M O L O G Y',51,56,16,trim,2,'Georgia,serif',500,'start')+
   label('DRAWER 07',903,56,16,trim,4,'monospace',500,'end')+
   mounts+rect(380,588,200,14,'url(#brass)')+dot(390,595,3,type)+dot(570,595,3,type)
 }
 const plates={'art-deco':deco,riso,cabinet}
 function render(g,state,status){
  const l=g.lesson
  const notes=l.sources.map(([name,url])=>name+' '+url).join(' · ')
  const observation=state.point<0?g.rule:l.points[state.point][3]
  const description=[l.description,status,observation,state.fault?l.problem:'',notes].filter(Boolean).join(' ')
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 640" width="960" height="640" role="img" aria-label="'+e(l.caption)+'"><title>'+e(l.caption)+'</title><desc>'+e(description)+'</desc>'+plates[g.key](state)+'</svg>'
 }
 return {render,specimens,address,pairs}
})()
