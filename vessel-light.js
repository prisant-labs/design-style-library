/* Orthographic studio renderer. Shade the actual mesh and keep a depth
   buffer for the rolled lip, flutes, interior and underside of the foot. */
function lightVessel(canvas,form,s,draft=false,onShelf=false){
 const {up,down,scale,base}=vesselShape.framing(form,s.tilt,onShelf)
 const {verts:v,n,length,triangles}=vesselShape.mesh(form,draft&&!form.flutes?96:192)
 const factor=draft?.68:1.36
 const w=canvas.width=1000*factor,h=canvas.height=800*factor
 const ctx=canvas.getContext('2d')
 const pixels=ctx.createImageData(w,h),data=pixels.data
 const depth=new Float32Array(w*h).fill(-2000)
 const total=length+2
 const xs=new Float32Array(total),ys=new Float32Array(total),zs=new Float32Array(total)
 const shade=new Float32Array(total),shine=new Float32Array(total),bands=new Float32Array(total)
 const [,rgb,gloss]=vesselShape.glazes[s.glaze]
 const [red,green,blue]=rgb
 const sat=t=>Math.max(0,Math.min(1,t))
 const tone=c=>c<179?c:179+76*(c-179)/(76+.81*(c-179))
 const bell=(a,b)=>1/(1+a*a+b*b)
 for(let k=0;k<total;k++){
  const i=k*3,x=v[i],y=v[i+1],z=v[i+2]
  const row=Math.floor(k/n)
  xs[k]=(500+x*scale)*factor
  ys[k]=(base+(z*down-y*up)*scale)*factor
  zs[k]=z*up+y*down
  const p=form.rings[row]
  if(k>=length){shade[k]=.21;continue}
  const a=3*(k%n?k-1:k+n-1),b=3*((k+1)%n?k+1:k-n+1)
  const c=k<n?i:i-3*n,d=k>=length-n?i:i+3*n
  const tx=v[b]-v[a],tz=v[b+2]-v[a+2]
  const ax=v[d]-v[c],ay=v[d+1]-v[c+1],az=v[d+2]-v[c+2]
  let nx=-tz*ay,ny=tz*ax-tx*az,nz=tx*ay
  const norm=1/Math.hypot(nx,ny,nz)
  nx*=norm;ny*=norm;nz*=norm
  const view=sat(nz*up+ny*down)
  const key=sat(-.58*nx+.64*ny+.5*nz)
  const side=sat(.79*nx+.35*ny-.49*nz)
  const occlusion=(1-.75*p.inside*(1-sat((y-860)/160)))*(.55+.45*sat(y/85))
  const ground=sat(-ny)*(.53-.28*sat(y/150))
  const texture=Math.sin(y*.44+Math.sin(y*.09))*.011+Math.sin(y*1.45)*.006
  shade[k]=(.39+key*.71+side*.46+.12*ny+ground+texture)*occlusion
  const u=nx+.31+.06*(y/1000-.5),t=ny-.36-.55*down
  const window=bell(u*10,t*5)*(.15+.67*bell(u*23,t*11))
  const strip=bell((nx+.665)*25,(ny-.17)*4)*.31
  const soft=bell((nx-.52)*7,(ny-.04)*2.3)*.17
  const edge=Math.pow(1-view,3)*(.15+.41*sat(ny+.45))
  shine[k]=((window+strip+soft)*gloss+edge*(gloss+.15)+.08*key)*occlusion*225
  bands[k]=y
 }
 function triangle(a,b,c){
  const ax=xs[a],ay=ys[a],dx=xs[b]-ax,dy=ys[b]-ay,ex=xs[c]-ax,ey=ys[c]-ay
  const det=dx*ey-dy*ex
  if(det>=-1e-7)return
  const minX=Math.max(0,Math.ceil(Math.min(ax,xs[b],xs[c])))
  const maxX=Math.min(w-1,Math.floor(Math.max(ax,xs[b],xs[c])))
  const minY=Math.max(0,Math.ceil(Math.min(ay,ys[b],ys[c])))
  const maxY=Math.min(h-1,Math.floor(Math.max(ay,ys[b],ys[c])))
  const du=ey/det,dv=-dy/det
  for(let y=minY;y<=maxY;y++){
   let u=((minX-ax)*ey-(y-ay)*ex)/det,vv=((y-ay)*dx-(minX-ax)*dy)/det
   for(let x=minX;x<=maxX;x++,u+=du,vv+=dv){
    const t=1-u-vv
    if(u<-.00001||vv<-.00001||t<-.00001)continue
    const index=y*w+x
    const z=t*zs[a]+u*zs[b]+vv*zs[c]
    if(z<=depth[index])continue
    depth[index]=z
    const light=t*shade[a]+u*shade[b]+vv*shade[c]
    const band=t*bands[a]+u*bands[b]+vv*bands[c]
    const seed=Math.imul(index^57137,1597334677)
    const grain=(Math.imul(seed^(seed>>>16),2246822519)>>>0)/4294967296-.5
    let hi=t*shine[a]+u*shine[b]+vv*shine[c]
    hi+=grain*(18-10*gloss)+Math.sin(band*.41+x*.004)*(2-gloss)
    if(grain<-.496)hi-=46*(1.1-gloss)
    const j=index*4
    data[j]=tone(red*light+hi)
    data[j+1]=tone(green*light+hi*.993)
    data[j+2]=tone(blue*light+hi*.978)
    data[j+3]=255
   }
  }
 }
 triangles(triangle)
 ctx.putImageData(pixels,0,0)
 ctx.globalCompositeOperation='destination-over'
 ctx.scale(factor,factor)
 function shadow(x,y,rx,ry,alpha){
  ctx.save()
  ctx.translate(x,y);ctx.scale(rx,ry)
  const gradient=ctx.createRadialGradient(0,0,0,0,0,1)
  gradient.addColorStop(0,'rgba(43,28,19,'+alpha+')')
  gradient.addColorStop(.5,'rgba(54,36,23,'+(alpha*.55)+')')
  gradient.addColorStop(1,'rgba(73,54,41,0)')
  ctx.fillStyle=gradient;ctx.fillRect(-1,-1,2,2);ctx.restore()
 }
 const foot=form.rings[0].r*scale
 if(onShelf)shadow(500+scale*325,base-30*scale,(form.max*1.25+390)*scale,104*scale,.36)
 else shadow(581,base-5,form.max*scale*1.4+75,44,.21)
 shadow(500,base,foot*1.42,foot*down*1.45+10,.7)
 shadow(500,base+1,foot*1.11,foot*down*1.1+4,.84)
 ctx.resetTransform()
 ctx.globalCompositeOperation='source-over'
}
