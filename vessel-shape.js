/* A single surface of revolution drives preview, section and export.
   Coordinates are in thousandths of the proposed height. Y is up. */
const vesselShape=(()=>{
 const tau=Math.PI*2
 const glazes={
  ink:['Midnight',[22,41,106],1.04],
  celadon:['Sea glass',[127,164,141],.8],
  chalk:['Porcelain',[239,233,211],.53],
  ash:['Ash',[77,77,66],.19],
  reed:['Reed',[137,143,87],.56],
  iron:['Iron red',[186,74,39],.33]
 }
 const stationNames=['Foot','Lower curve','Body','Upper curve','Lip']
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
 const ease=t=>t*t*(3-2*t)
 const round=x=>Math.round(x*10000)/10000
 // Shape-preserving cubic interpolation keeps narrow waists from overshooting.
 function curve(points){
  const slopes=points.slice(1).map(([y,r],i)=>(r-points[i][1])/(y-points[i][0]))
  const tangent=points.map((p,i)=>{
   if(!i)return slopes[0]
   if(i===slopes.length)return slopes.at(-1)
   const a=slopes[i-1],b=slopes[i]
   return a*b>0?2*a*b/(a+b):0
  })
  return y=>{
   let i=0
   while(i+2<points.length&&points[i+1][0]<y)i++
   const [a,r]=points[i],[b,s]=points[i+1]
   const t=clamp((y-a)/(b-a),0,1)
   return r+(s-r)*ease(t)+(b-a)*t*(1-t)*((1-t)*tangent[i]-t*tangent[i+1])
  }
 }
 function shape(g,s){
  const {profile,stations}=g.vessel
  const base=curve(profile)
  const change=curve(stations.map((y,i)=>[y,s.edit[i]]))
  const radius=y=>base(y)*(1+change(y)/100)
  const floor=g.key==='stem-cup'?452:64
  const rings=[]
  function point(y,r,relief=0,inside=0){
   rings.push({y,r,relief,inside})
  }
  function body(y,inside){
   const r=radius(y/.99)
   const relief=s.flutes?Math.min(24,r*.082)*ease(clamp((y-10)/150,0,1))*ease(clamp((965-y)/170,0,1)):0
   point(y,r-inside*22,relief,inside)
  }
  for(let y=0;y<=990;y+=5)body(y,0)
  const mouth=radius(1000)
  for(let i=1;i<10;i++){
   const a=i*Math.PI/10
   point(990+10*Math.sin(a),mouth-11+11*Math.cos(a),0,i/10)
  }
  for(let y=990;y>floor;y-=5)body(y,1)
  body(floor,1)
  const max=Math.max(...rings.map(p=>p.r))
  return {rings,radius,base,stations,max,flutes:s.flutes,height:s.height}
 }
 // Counterclockwise exterior, rolled lip, inward-facing well and two disk fans.
 // Both seams use shared indices. One model unit in an OBJ represents one mm.
 function mesh(form,n=192){
  const {rings,flutes}=form
  const length=n*rings.length,verts=new Float64Array(3*(length+2))
  for(let i=0;i<n;i++){
   const a=tau*i/n,sin=Math.sin(a),cos=Math.cos(a)
   const relief=flutes?(1-Math.cos(flutes*a))*.5:0
   for(let j=0;j<rings.length;j++){
    const p=rings[j],k=(j*n+i)*3,r=p.r-p.relief*relief
    verts[k]=r*sin;verts[k+1]=p.y;verts[k+2]=r*cos
   }
  }
  verts[3*(length+1)+1]=rings.at(-1).y
  function triangles(visit){
   for(let start=0;start<length-n;start+=n){
    for(let i=0;i<n;i++){
     const a=start+i,b=start+(i+1)%n
     visit(a,b,a+n);visit(b,b+n,a+n)
    }
   }
   for(let i=0;i<n;i++){
    const j=(i+1)%n
    visit(length,j,i)
    visit(length+1,length-n+i,length-n+j)
   }
  }
  return {n,length,verts,triangles}
 }
 function object(form,g){
  const {verts,triangles}=mesh(form)
  const lines=['# Design Style Library / Vessel studio / '+g.name,'# Original interpretation, MIT. Geometry only. One unit = 1 mm, Y up.',
   '# Design reference: '+item(g.art.work).url,'# Concept model. Check dimensions and construction before fabrication.','o '+g.key]
  for(let i=0;i<verts.length;i+=3)lines.push('v '+[0,1,2].map(k=>round(verts[i+k]*form.height/1000)).join(' '))
  lines.push('s 1')
  triangles((a,b,c)=>lines.push('f '+(a+1)+' '+(b+1)+' '+(c+1)))
  return lines.join('\n')+'\n'
 }
 // The section crosses a crest on each side. A full-scale drawing can exceed a page.
 function section(form,g){
  const mm=form.height/1000,w=round(2*form.max*mm+42),h=form.height+58
  const x=w/2,base=h-34
  const profile=sign=>form.rings.map(p=>round(x+sign*p.r*mm)+' '+round(base-p.y*mm)).join('L')
  const texts=(content,y,size=3.25)=>'<text x="'+x+'" y="'+y+'" font-family="Arial,sans-serif" font-size="'+size+'" text-anchor="middle" fill="#282624">'+e(content)+'</text>'
  return '<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'mm" height="'+h+'mm" viewBox="0 0 '+w+' '+h+'">'+
   '<title>'+e(g.name)+' · Crest section</title><metadata>Forma contributors · MIT · '+e(item(g.art.work).url)+'</metadata>'+
   '<defs><pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M0 10V0H10" stroke="#cec9bb" fill="none" stroke-width=".3"/></pattern></defs>'+
   '<rect x="8" y="20" width="'+(w-16)+'" height="'+(form.height+18)+'" fill="url(#grid)"/>'+
   texts(g.name,9,4)+texts('H '+form.height+' mm    ×    Ø '+round(form.max*2*mm)+' mm     /     '+form.flutes+' ribs',15,3)+
   '<g stroke="#282624" stroke-width=".33" stroke-linejoin="round"><path id="wall" fill="#e3b38c" d="M'+profile(1)+'L'+profile(-1).split('L').reverse().join('L')+'Z"/>'+
   '<path id="axis" d="M'+x+' 20V'+(base+5)+'" stroke-dasharray="3 2"/>'+
   '<path id="scale" d="M'+(x-10)+' '+(base+9)+'v4m0 -2h20m0 -2v4"/></g>'+
   texts('20 mm    /    Print at actual size',base+18,3)+texts('Crest section · Design Style Library',base+24,3)+
   texts(item(g.art.work).url,base+29,2.5)+'</svg>'
 }
 function framing(form,tilt,onShelf=false){
  if(onShelf)tilt=10
  const a=tilt*Math.PI/180,up=Math.cos(a),down=Math.sin(a)
  // Match the camera and reference plane in tools/shelf.py.
  if(onShelf)return {up,down,scale:form.height/720,base:400+155*1000/720*up}
  const scale=Math.min(.61,348/form.max,660/(1000*up+2*form.max*down))
  const base=390+500*scale*up
  return {up,down,scale,base}
 }
 return {shape,mesh,object,section,glazes,stationNames,framing,clamp,curve}
})()
if(typeof module==='object'&&module.exports)module.exports=vesselShape
