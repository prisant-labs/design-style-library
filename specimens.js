/* Six original botanical cuts, printed through each guide's inks. */

function dialPanel(idx,count,m){
 const z=count-1||1
 return `<div class="analog"><span class="knob" style="--turn:${-135+270*idx/z}deg"></span><div class="steps">${times(count,i=>{
  let v='<span>'+pad(i)+'</span>',active=i===idx?'lit':''
  return m==='p'?'<div class="'+active+'">'+v+'</div>':btn('entry',v,active,i,'Select entry '+(i+1))
 })}</div></div>`
}
function specimenArt(i,mix,object,cls=''){
 if(object)return artView(object,cls)
 const g=item(mix[2]),surface=item(mix[1]),k=g.layout

 const {paper:B,ink:F,accent:A,secondary:D}=tokens(mix)
 const night=lum(B)<.18,technical=['shell','console','plate'].includes(k),loud=['poster','stage','blocks'].includes(k)
 const ink1=night?F:loud?F:(k==='columns'?F:'#263723')
 const ink2=night?A:loud?A:k==='columns'?F:'#66733f'
 const blade=(h,w,c,veins=0)=>path(`M0 0Q${-w} ${-h*.45} 0 ${-h}Q${w} ${-h*.48} 0 0Z`,c)+line(0,0,0,-h*.91,B,.6,.6)+times(veins,j=>path(`M${-w*.28} ${-h*(j+2)/(veins+2)}l${w*.28} 6 ${w*.28} -6`,'none',B,.32,.8))
 const stem=(x,y,r,s,fn)=>group(fn,`translate(${x} ${y}) rotate(${r}) scale(${s})`)
 const frond=(count,col)=>line(0,0,0,-165,col,1.7)+times(count,j=>{
   let h=(1-j/count)**.6*45+4
   return [-1,1].map(side=>stem(0,-20-j*(130/count),side*(58-j*.8),1,blade(h,Math.min(h/2,11),col))).join('')
 })+bladeTip(col)
 function bladeTip(c){return stem(0,-146,0,1,blade(22,8,c))}
 function moss(){
  return times(17,j=>{
   const h=115+Math.sin(4*j)*32,lean=(j-8)*7
   return stem(174+lean*.55,187,lean*.89,.88+Math.cos(j)*.13,path(`M0 0 Q0 -70 8 ${-h}`,'none',j%2?ink1:ink2,1.3)+stem(8,-h,20+j*3,1,blade(24,8,j%2?ink1:ink2))+times(12,x=>stem(0,-x*4,x%2?48:-48,1,blade(21,5,ink1))))
  })
 }
 let figure=''
 if(S.case==='Your content'){
  // A repeatable visual identity for each record without inserting sample copy.
  const seed=Array.from(project().records[i][0]).reduce((n,c)=>(n*31+c.codePointAt(0))%997,13)
  const n=seed%6+5
  if(k==='blocks'||k==='drawer')figure=times(12,j=>{
   const x=40+j%4*72,y=7+Math.floor(j/4)*66,col=[F,D,A][(seed+j*j+j)%3]
   return (j+seed)%3?box(x,y,69,63,col,3):circ(x+34,y+32,30,col)
  })
  else if(k==='plate'||k==='shell'||k==='console')figure=times(n,j=>circ(180,105,8+j*84/n,'none',j%3?F:A,1.3))+times(n,j=>spin(line(180,105,180,18,F,1)+circ(180,38,5,A),j*360/n,180,105))
  else if(k==='route')figure=times(3,j=>{let y=30+j*61;return path(`M70 ${y}h${40+seed%95}l48 48h120`,'none',[F,A,D][j],9)+circ(70,y,6,B,F,3)+circ(158+seed%95,y+48,7,B,F,3)})
  else figure=times(n*2,j=>spin(box(168,12,24,65,j%3?F:D,j%2?12:0),j*180/n+seed,180,105))
 }else if(S.case==='Festival'){
  figure=times(27,j=>path('M'+Array.from({length:76},(_,x)=>[x*5,60+j*3+Math.sin(x*.21+i+j*.11)*Math.sin(x*.041)*(10+50*Math.cos(j*.13+i))].join(' ')).join('L'),'none',j<14?ink1:ink2,loud?3:1.2))
 }else if(i===0)figure=moss()
 else if(i===1)figure=stem(175,198,-52,.89,frond(15,ink1))+stem(162,190,53,1.04,frond(16,ink2))+stem(167,189,4,1.05,frond(20,ink1))
 else if(i===2||i===5)figure=times(13,j=>{
   let h=85+Math.sin(j*12)*23
   return stem(180,193,j*10-60,1,path(`M0 0 Q-7 -50 0 ${-h}`,'none',ink1,1.5)+times(i===2?17:6,n=>stem(0,-h-n*2.5,n%2?-26:26,1,blade(i===2?17:42,i===2?6:13,j%3?ink1:ink2))))
 })
 else if(i===3)figure=stem(180,100,0,1,times(5,j=>stem(0,0,j*72,1,blade(89,63,ink1,12)))+circ(0,0,22,ink2)+times(7,j=>spin(circ(0,12,3,B),j*51,0,0)))
 else figure=stem(163,200,18,1, line(0,0,0,-155,ink1,2.8)+times(7,j=>stem(0,-38-j*16,j%2?58:-55,1,blade(93-j*6,56-j*4,j%2?ink2:ink1,10))))
 let field=box(0,0,360,210,B)
 if(loud)field+=box(0,0,360,210,A)+circ(245,76,92,B)+path('M0 210H360V158Z',D)
 else if(k==='drawer'||k==='route'||technical){
  field+=box(0,0,360,210,F,0,'none',1,.045)+times(34,j=>line(14+j*10,195,14+j*10,j%5?192:187,F,.7,.6))
  if(technical)field+=times(18,j=>line(j*20,0,j*20,210,F,.65,.16))+times(11,j=>line(0,j*20,360,j*20,F,.65,.16))
  field+=word('FIG. '+pad(i),15,22,10,F,'DMMono',400)+word('N ↑',323,22,10,F,'DMMono',400)
 }
 if(k==='frame')field+=box(8,8,344,194,'none',3,A,2)+box(13,13,334,184,'none',1,F,.7)
 if(k==='route')field+=path('M21 169v-49l28-28V51','none',A,3)+circ(21,169,5,F)+circ(49,51,6,B,F,2)
 if(loud)figure=group(figure,'translate(-12 5) rotate(-12 180 105)')
 return `<span class="art botanical ${cls}"><svg role="img" aria-label="${e(project().records[i][0])} · illustrative study" viewBox="0 0 360 210" preserveAspectRatio="xMidYMid slice">${field}${figure}</svg></span>`
}
