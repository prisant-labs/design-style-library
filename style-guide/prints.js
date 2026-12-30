/* Original geometric studies, generated in the browser and at build time. */
(function(scope){
const styles=[
  {id:'break',name:'Breakwater',family:'Graphic',type:'Cut paper',colors:['#f4e9cf','#181c23','#f44421','#9baabe'],rule:'Let a single vermilion disc interrupt the diagonal. Keep the buildings as small as the gaps between the waves.',alt:'Black jetty and stepped rocks against a large red sun.'},
  {id:'sound',name:'Night sound',family:'Line',type:'Engraving',colors:['#102947','#f4dea6','#ffb647','#57949f'],rule:'Repeat the contour of the shore in the water. Stop a few lines early to leave room for the reflection.',alt:'Amber moon above a midnight inlet drawn in fine contour lines.'},
  {id:'palm',name:'Low tide',family:'Graphic',type:'Block print',colors:['#fcc6c7','#7e184c','#ed5023','#f5a922'],rule:'Repeat one scallop at two scales. Change the ink before changing the shape.',alt:'An orange sun and overlapping waves in plum, pink and gold.'},
  {id:'dune',name:'Dune path',family:'Line',type:'Field drawing',colors:['#ece5ca','#214d40','#d0622f','#7e9253'],rule:'Build depth with line spacing. Leave a clear strip of paper between two ridges.',alt:'A small clay sun and a winding trail through green dunes.'},
  {id:'pool',name:'Salt pools',family:'Graphic',type:'Tile study',colors:['#253ad3','#fdf0d8','#fda7c8','#63cbc3'],rule:'Turn a quarter circle at each crossing. Repeat one contrasting square to tie distant shapes together.',alt:'Tessellated pools, arcs and steps in cobalt, cream and rose.'},
  {id:'light',name:'First light',family:'Line',type:'Sun chart',colors:['#482331','#ffdda1','#f16c51','#ce8765'],rule:'Draw rays from one origin and end them at the waterline. Give the brightest path the fewest marks.',alt:'A coral sun with fine gold rays above a burgundy sea.'}
];
function draw(index, palette=index){
 const [paper,ink,hot,mid]=styles[palette].colors;
 let a='<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600" viewBox="0 0 900 600">';
 const path=(d,c,s=0)=>a+='<path d="'+d+'" '+(s?'stroke="'+c+'" stroke-width="'+s+'" fill="none"':'fill="'+c+'"')+'/>';
 const circle=(x,y,r,c)=>a+='<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
 const rect=(x,y,w,h,c)=>a+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>';
 const repeat=(n,f)=>{for(let i=0;i<n;i++) f(i)};
 const birds=(x,y,c)=>repeat(3,i=>path('M'+(x+i*39)+' '+(y-12*i+i%2*30)+'q15 0 21 11q7 -13 23 -15q-17 7 -22 24q-5 -12 -22 -20',c));
 rect(0,0,900,600,paper);
 if(index===0){
   circle(564,248,213,hot);
   birds(152,116,ink);
   path('M0 230L110 262L122 285L168 284L205 307L340 335H0Z',mid);
   rect(0,336,900,264,ink);
   repeat(11,i=>path('M0 '+(342+i*24)+'h900v'+(4+i*1.7)+'h-900Z',paper));
   path('M0 465L269 426L416 445L645 368L660 341L754 310L795 281L900 263V600H0Z',ink);
   path('M535 401L900 325V350Z M291 526L776 398L728 421Z M510 578L886 476L916 530Z M-10 490L244 448L159 478Z',paper);
   path('M681 341l9 -136h25l10 136Z M685 204v-28l17 -11l18 11v28Z M743 326v-49l34 -23l37 23v49Z',ink);
   rect(682,196,43,6,ink);rect(693,181,19,13,paper);rect(695,224,6,14,paper);rect(770,279,9,16,paper);
 }else if(index===1){
   repeat(90,i=>circle((i*107)%900,(i*i*17)%307,1+i%3*.46,ink));
   repeat(6,i=>path('M'+(70+i*148)+' '+(80+i%3*31)+'v26m-12 -13h24',ink,2));
   circle(360,210,138,hot);
   repeat(13,i=>path('M'+(240-i*2)+' '+(204+i*11)+'h'+(170+i*9),ink,1.7));
   path('M0 202Q105 193 263 303T596 303Q769 169 900 135V600H0Z',paper);
   repeat(26,i=>path('M-30 '+(199+i*7)+'Q105 '+(184+i*5)+' 263 '+(303+i*4)+'T596 '+(303+i*4)+'Q769 '+(169+i*10)+' 944 '+(130+i*6),i%4?mid:ink,2));
   rect(0,373,900,227,paper);
   repeat(20,i=>{
     path('M0 '+(376+i*12)+'h900',mid,1.8);
     rect(354-(106-i*3)*(.58+Math.sin(i*6)*.17),375+i*12,(124-i*5)*(1+.25*Math.sin(i*9)),3+i%4,ink);
   });
   path('M654 448l102 -2l-21 14h-62Z M701 440l-1 -129l-42 129Z M708 440v-103l40 102Z',ink);
 }else if(index===2){
   circle(449,257,216,hot);
   repeat(10,i=>path('M0 '+(200+i*20)+'h900',paper,i*1.8));
   repeat(4,j=>repeat(7,i=>{
     let x=i*180-j%2*90,y=406+j*86-(i%3===1?50:0);
     [ink,mid,hot,paper,ink].forEach((c,k)=>circle(x,y,114-k*20,c));
     rect(x-90,y,180,120,ink);
   }));
   birds(651,91,ink);
 }else if(index===3){
   circle(618,180,109,hot);birds(233,154,ink);
   repeat(42,i=>path('M-20 '+(225+i*9)+'Q183 '+(103+i*10)+' 504 '+(301+i*9)+'T950 '+(125+i*8),mid,3));
   repeat(2,j=>{
     let d=j?'M-20 465C440 144 573 662 930 332':'M-20 320C272 612 560 109 930 261';
     path(d+'V680H-20Z',paper);
     repeat(35,i=>a+='<path d="'+d+'" transform="translate(0 '+(9+i*10)+')" fill="none" stroke="'+ink+'" stroke-width="'+(i%4===1?5:2)+'"/>');
   });
 }else if(index===4){
   repeat(24,i=>{
    const x=i%6*150,y=Math.floor(i/6)*150, c=[paper,ink,hot,mid];
    a+='<g transform="translate('+(x+75)+' '+(y+75)+') rotate('+((i*7+Math.floor(i/6))%4*90)+')">';
    rect(-75,-75,150,150,c[(i*3)%4]);path('M-75 -75A150 150 0 0 1 75 75H-75Z',c[(i+1)%4]);
    if(i%3)path('M-75 0A75 75 0 0 1 0 75H-75Z',c[(i+2)%4]);
    else repeat(5,k=>rect(-75,-75+k*30,30+30*k,30,paper));
    a+='</g>';
   })
 }else{
   repeat(100,i=>path('M449 363l'+(Math.cos(i*Math.PI/100)*740).toFixed(2)+' '+(-Math.sin(i*Math.PI/100)*740).toFixed(2),ink,2));
   circle(450,363,210,paper);circle(450,363,193,hot);rect(0,360,900,240,paper);
   repeat(14,i=>{let y=368+i*18; path('M0 '+y+'h900',mid,2);rect(236+i*14,y-3,430-i*28,8,ink)});
   path('M0 225L340 360H0Z M900 240L660 360H900Z',paper);
 }
 return a+'</svg>';
}
scope.Prints={styles,draw};
})(typeof module==='undefined'?window:module.exports);
