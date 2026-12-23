/* Same 108px sample for browser drops and the precomputed catalog. */
function measureImage(rgba){
 const n=108,light=[],edge=Array(16).fill(0),tone=Array(16).fill(0),angle=Array(6).fill(0)
 let sum=0,sum2=0,total=0,fine=0,color=0
 for(let i=0;i<n*n;i++){
  const j=i*4,a=rgba[j+3]/255,r=rgba[j],g=rgba[j+1],b=rgba[j+2]
  const v=240*(1-a)+(.299*r+.587*g+.114*b)*a
  light.push(v);sum+=v;sum2+=v*v;color+=a*(Math.max(r,g,b)-Math.min(r,g,b))
  const x=i%n,y=Math.floor(i/n),cell=Math.floor(y/27)*4+Math.floor(x/27)
  tone[cell]+=v/729
  if(!x||!y)continue
  const dx=v-light[i-1],dy=v-light[i-n],power=Math.hypot(dx,dy)
  total+=power;edge[cell]+=power
  fine+=power>30?1:0
  const dir=(6+Math.round(Math.atan2(dy,dx)*6/Math.PI))%6
  angle[dir]+=power
 }
 const mean=sum/light.length,sd=Math.sqrt(Math.max(0,sum2/light.length-mean*mean))
 const percent=a=>a.map(x=>Math.round(100*x/(total||1)))
 return {tone:tone.map(x=>Math.round((x-mean)*32/Math.max(16,sd))),edge:percent(edge),angle:percent(angle),texture:[mean,sd,total/light.length,fine*100/light.length,color/light.length].map(Math.round)}
}
if(typeof module!=='undefined')module.exports=measureImage
