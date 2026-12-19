// Perspective-correct, depth-tested fallback for browsers with WebGL 2 disabled.
// Uses the same indexed Three.js meshes, sRGB texture atlas and camera matrices.
import {Matrix4,Frustum,Box3} from './three.module.min.js'
export function software(canvas){
 const ctx=canvas.getContext('2d',{alpha:false}),matrix=new Matrix4(),pv=new Matrix4()
 let rf,fl,fi,fn,blend,w,h,depth,image,rgba,tex,tw,th,source,masked
 // Each batch is a stream of independent four-vertex faces. Cull small
 // contiguous clusters before projecting and allocating individual vertices.
 const frustum=new Frustum()
 function clusters(P,tex){
  const groups=[]
  for(let start=0;start<P.length;){
   const mirrored=start>=tex.mirrorStart&&start<tex.mirrorEnd
   const edge=start<tex.mirrorStart?tex.mirrorStart:mirrored?tex.mirrorEnd:P.length
   const end=Math.min(start+12*16,edge)
   const box=new Box3().setFromArray(P.subarray(start,end))
   groups.push({start,end,box,mirrored})
   start=end
  }
  return groups
 }
 const fog=[68,82,108]
 function vertex(x,y,z,u,v,r,g,b){return {x,y,z,u,v,r,g,b}}
 function screen(a){
  const q=1/a.z
  return vertex((a.x*q+1)*w*.5,(1-a.y*q)*h*.5,q,a.u*q,a.v*q,a.r*q,a.g*q,a.b*q)
 }
 function intersect(a,b){
  let p=(.25-a.z)/(b.z-a.z),k=1-p
  return vertex(a.x*k+b.x*p,a.y*k+b.y*p,.25,a.u*k+b.u*p,a.v*k+b.v*p,a.r*k+b.r*p,a.g*k+b.g*p,a.b*k+b.b*p)
 }
 function raster(a,b,c){
  let dx=b.x-a.x,dy=b.y-a.y,ex=c.x-a.x,ey=c.y-a.y,det=dx*ey-dy*ex
  if(Math.abs(det)<.01)return
  const x0=Math.max(0,Math.floor(Math.min(a.x,b.x,c.x))),x1=Math.min(w-1,Math.ceil(Math.max(a.x,b.x,c.x)))
  const y0=Math.max(0,Math.floor(Math.min(a.y,b.y,c.y))),y1=Math.min(h-1,Math.ceil(Math.max(a.y,b.y,c.y)))
  if(x0>x1||y0>y1)return
  const ix=ey/det,jx=-dy/det,iy=-ex/det,jy=dx/det
  const flat=a.r/a.z,green=a.g/a.z,blue=a.b/a.z
  for(let y=y0;y<=y1;y++){
   let l=x0,r=x1
   // Bound the span before sampling very thin architectural triangles.
   let i=(x0+.5-a.x)*ix+(y+.5-a.y)*iy,j=(x0+.5-a.x)*jx+(y+.5-a.y)*jy
   if(ix>0)l=Math.max(l,x0-i/ix);else if(ix<0)r=Math.min(r,x0-i/ix);else if(i<0)continue
   if(jx>0)l=Math.max(l,x0-j/jx);else if(jx<0)r=Math.min(r,x0-j/jx);else if(j<0)continue
   let k=1-i-j,s=-ix-jx
   if(s>0)l=Math.max(l,x0-k/s);else if(s<0)r=Math.min(r,x0-k/s);else if(k<0)continue
   l=Math.ceil(l-.00001);r=Math.floor(r+.00001)
   i+=(l-x0)*ix;j+=(l-x0)*jx
   for(let x=l,index=y*w+l;x<=r;x++,index++,i+=ix,j+=jx){
    const f=1-i-j,q=f*a.z+i*b.z+j*c.z
    if(depth[index]>=q)continue
    let R=flat,G=green,B=blue
    if(source){
     let u=(a.u*f+b.u*i+c.u*j)/q,v=(a.v*f+b.v*i+c.v*j)/q
     let id=((Math.floor(u*tw)&(tw-1))+(Math.floor((1-v)*th)&(th-1))*tw)*4
     if(masked&&source[id+3]<100)continue
     R*=source[id]/255;G*=source[id+1]/255;B*=source[id+2]/255
     if(rf&&u>=fl[0]&&u<=fl[2]&&v>=fl[3]&&v<=fl[1]){
       let X=(u-fl[0])/(fl[2]-fl[0]),Y=(v-fl[3])/(fl[1]-fl[3])
       if(X<.076||X>.468||Y<.358||Y>.816){
        const p=((Math.min(511,X*512|0)+Math.min(511,Y*512|0)*2048)<<2)
        const a=fi+p,b=fn+p,s=.14+.24*Math.max(0,1-2.6*q)
        R+=(rf[a]*(1-blend)+rf[b]*blend-R)*s
        G+=(rf[a+1]*(1-blend)+rf[b+1]*blend-G)*s
        B+=(rf[a+2]*(1-blend)+rf[b+2]*blend-B)*s
       }
     }
    }
    let mist=tex.sky?0:Math.min(.99,1/(1+q*q*25000))
    let p=index*4
    rgba[p]=R+(fog[0]-R)*mist;rgba[p+1]=G+(fog[1]-G)*mist;rgba[p+2]=B+(fog[2]-B)*mist;rgba[p+3]=255
    depth[index]=q
   }
  }
 }
 return (scene,camera,width,height,frame=0)=>{
  const base=t=>((t%4)*512+(t>>2)*512*2048)*4
  fi=base(Math.floor(frame));fn=base(Math.ceil(frame));blend=frame%1
  if(w!==width||h!==height){
   w=canvas.width=width;h=canvas.height=height;depth=new Float32Array(w*h)
   image=ctx.createImageData(w,h);rgba=image.data
  }
  depth.fill(0);new Uint32Array(rgba.buffer).fill(0xff564132)
  camera.updateMatrixWorld();scene.updateMatrixWorld();pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  for(let mesh of scene.children){
   if(!mesh.visible||!mesh.isMesh)continue
   const g=mesh.geometry.attributes,P=g.position.array,C=g.color.array,U=g.uv.array,idx=mesh.geometry.index.array
   tex=mesh.material.userData
   if(tex.name==='room'&&camera.position.distanceToSquared({x:-19,y:25,z:1})>55*55)continue
   rf=tex.reflection;fl=tex.floorUV;source=tex.bytes;tw=tex.w;th=tex.h;masked=tex.cut
   const m=matrix.multiplyMatrices(pv,mesh.matrixWorld).elements
   let vs=tex.cache||(tex.cache=[])
   let mirror=tex.mirrorStart!=null&&(Math.abs(camera.position.x)>15||camera.position.z>40||camera.position.z< -28)
   frustum.setFromProjectionMatrix(matrix)
   const groups=tex.groups ||= clusters(P,tex)
   for(const {start,end,box,mirrored} of groups){
    if((mirror&&mirrored)||!frustum.intersectsBox(box))continue
   for(let t=start,u=start*2/3;t<end;t+=3,u+=2){
    let x=P[t],y=P[t+1],z=P[t+2]
    let v=vs[t/3]||(vs[t/3]=vertex(0,0,0,U[u],U[u+1],C[t]*255,C[t+1]*255,C[t+2]*255))
    v.x=x*m[0]+y*m[4]+z*m[8]+m[12];v.y=x*m[1]+y*m[5]+z*m[9]+m[13];v.z=x*m[3]+y*m[7]+z*m[11]+m[15]
   }
   for(let t=start/2;t<end/2;t+=3){
    let a=vs[idx[t]],b=vs[idx[t+1]],c=vs[idx[t+2]]
    if(a.z<.25&&b.z<.25&&c.z<.25)continue
    if(a.x>a.z&&b.x>b.z&&c.x>c.z||a.x< -a.z&&b.x< -b.z&&c.x< -c.z||a.y>a.z&&b.y>b.z&&c.y>c.z||a.y< -a.z&&b.y< -b.z&&c.y< -c.z)continue
    if(a.z>=.25&&b.z>=.25&&c.z>=.25)raster(screen(a),screen(b),screen(c))
    else{
     let list=[],prev=c
     for(let v of [a,b,c]){if((v.z>=.25)!=(prev.z>=.25))list.push(screen(intersect(prev,v)));if(v.z>=.25)list.push(screen(v));prev=v}
     for(let i=2;i<list.length;i++)raster(list[0],list[i-1],list[i])
    }
   }
  }
  }
  ctx.putImageData(image,0,0)
 }
}
