import {PerspectiveCamera,Matrix4} from './three.module.min.js'
import {software} from './software.js'
let scene,paint,canvas
const camera=new PerspectiveCamera()
self.onmessage=({data})=>{
 if(data.meshes){
  canvas=new OffscreenCanvas(1,1)
  paint=software(canvas)
  scene={updateMatrixWorld(){},children:data.meshes.map(m=>({
    isMesh:true,visible:true,matrixWorld:new Matrix4(),material:{userData:m.texture},
    geometry:{attributes:{position:{array:m.p},color:{array:m.c},uv:{array:m.uv}},index:{array:m.index}}
  }))}
  return
 }
 const {width,height,position,rotation,projection,frame}=data
 camera.position.fromArray(position);camera.quaternion.fromArray(rotation);camera.projectionMatrix.fromArray(projection)
 paint(scene,camera,width,height,frame)
 let bitmap=canvas.transferToImageBitmap()
 self.postMessage(bitmap,[bitmap])
}
