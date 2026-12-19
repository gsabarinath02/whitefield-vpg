import * as T from './three.module.min.js'
const canvas=document.getElementById('flight'),scene=new T.Scene(),eye=new T.PerspectiveCamera(57,1,.25,1600)
const handheld=matchMedia("(max-width:900px), (pointer:coarse)").matches
const gl=canvas.getContext('webgl2',{antialias:!handheld,alpha:false})
const gpu=gl?new T.WebGLRenderer({canvas,context:gl,antialias:!handheld}):null
let paint=null,worker=null
let seed=714
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const {sin,cos,PI}=Math
const batches={}
function surface(name,map=null,sky=false,cut=false){
 const data={positions:[],colors:[],uv:[],indices:[],sky,cut,name}
 let mat=new T.ShaderMaterial({
 side:T.DoubleSide,vertexColors:true,
 uniforms:{atlas:{value:map}},
 vertexShader:`varying vec2 tex;varying vec3 tint;varying float depth;
 void main(){tex=uv;tint=color;vec4 p=modelViewMatrix*vec4(position,1.);depth=-p.z;gl_Position=projectionMatrix*p;}`,
 fragmentShader:`varying vec2 tex; varying vec3 tint;varying float depth;uniform sampler2D atlas;
 void main(){vec4 albedo=${map?'texture2D(atlas,tex)':'vec4(1.0)'}; if(albedo.a<.4)discard;
 float fog=${sky?'0.':'depth*depth/(25000.+depth*depth)'};
 gl_FragColor=vec4(mix(tint*albedo.rgb,vec3(.267,.322,.424),fog),1.);}`
 })
 mat.userData=data;data.mat=mat;batches[name]=data
 if(map&&!gpu){let c=document.createElement('canvas');data.w=c.width=sky?2048:name==='room'?(handheld?2048:4096):1024;data.h=c.height=sky?512:name==='room'?(handheld?2048:4096):1024;let x=c.getContext('2d');x.drawImage(map.image,0,0,c.width,c.height);data.bytes=x.getImageData(0,0,c.width,c.height).data}
}
const roomAssets=Promise.all([fetch('room.bin').then(r=>r.arrayBuffer()),new T.TextureLoader().loadAsync('reflection.webp'),fetch('leaves.json').then(r=>r.json())])
surface('stone')
function paving(){
 const c=document.createElement('canvas');c.width=c.height=1024
 const brush=c.getContext('2d'),image=brush.createImageData(1024,1024)
 for(let y=0;y<1024;y++)for(let x=0;x<1024;x++){
 let row=y>>7,X=x/1024,Y=y/1024
 let col=Math.floor((x+row%2*64)/128)
 let grains=(rand()-.5)*21+8*sin(row*11+col*17)+3*sin(y*.62)
 let tile=((x+row%2*64)%128<2||y%128<2)?.43:1
 let falloff=Math.min(X,1-X)
 let distance=Math.min(Y,1-Y)
 let pool=Math.exp(-((falloff-.03)**2*120+distance*distance*37))
 let v=(35+grains+17*sin(X*PI))*tile
 let at=(y*1024+x)*4
 image.data[at]=v+pool*158;image.data[at+1]=v*1.08+pool*83;image.data[at+2]=v*1.24+pool*29;image.data[at+3]=255
 }
 brush.putImageData(image,0,0)
 const tex=new T.CanvasTexture(c);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4
 return tex
}
surface('paving',paving())
await Promise.all(['windows','ground','sky','tree','room'].map(async name=>{
 let map=await new T.TextureLoader().loadAsync(name+'.webp')
 map.wrapS=map.wrapT=name==='room'?T.ClampToEdgeWrapping:T.RepeatWrapping;map.anisotropy=gpu?Math.min(handheld?4:8,gpu.capabilities.getMaxAnisotropy()):1
 if(name==='room'){map.minFilter=T.LinearFilter;map.generateMipmaps=false}
 surface(name,map,name==='sky',name==='tree')
}))
// A grazing-angle sky reflection over the window interiors.
const glass=batches.windows.mat
glass.uniforms.horizon={value:batches.sky.mat.uniforms.atlas.value}
glass.vertexShader=glass.vertexShader.replace('void main()','varying vec3 pos;void main()').replace('tex=uv;', 'pos=position;tex=uv;')
glass.fragmentShader=glass.fragmentShader.replace('void main()', 'uniform sampler2D horizon;varying vec3 pos;void main()').replace('float fog=',`
 vec3 normal=normalize(cross(dFdx(pos),dFdy(pos)));
 vec3 toEye=normalize(cameraPosition-pos);
 vec3 reflected=reflect(-toEye,normal);
 float strength=.095+.42*pow(1.-abs(dot(normal,toEye)),3.);
 float az=atan(reflected.x,-reflected.z)/6.2831853;
 vec3 sky=texture2D(horizon,vec2(abs(fract(az*2.)*2.-1.),clamp(.035+reflected.y*.77,.015,.96))).rgb;
 albedo.rgb=mix(albedo.rgb,sky,strength);
 float fog=`)
const light=(col,f)=>col.map(x=>x*f)
function quad(kind,a,b,c,d,col,u=0,v=0,U=1,V=1){
 let g=batches[kind],i=g.positions.length/3
 g.positions.push(...a,...b,...c,...d);g.indices.push(i,i+1,i+2,i,i+2,i+3)
 g.uv.push(u,v,U,v,U,V,u,V)
 for(let j=0;j<4;j++)g.colors.push(col[0]/255,col[1]/255,col[2]/255)
}
const white=[255,255,255],bronze=[103,68,48],dark=[25,28,36],trim=[255,189,104],cream=[184,158,135],leaf=[33,53,43]
function top(x,y,z,w,d,col,kind='stone',repeat=1){
 let l=x-w/2,r=x+w/2,b=z+d/2,t=z-d/2
 quad(kind,[l,y,b],[r,y,b],[r,y,t],[l,y,t],col,0,0,repeat,repeat)
}
function face(x,y,z,w,h,a,col,kind='stone',uv=[0,0,1,1]){
 let dx=cos(a)*w/2,dz=-sin(a)*w/2
 quad(kind,[x-dx,y,z-dz],[x+dx,y,z+dz],[x+dx,y+h,z+dz],[x-dx,y+h,z-dz],col,...uv)
}
function box(x,y,z,w,h,d,col,underside=false){
 top(x,y+h,z,w,d,light(col,1.12))
 if(underside)top(x,y,z,w,d,light(col,.39))
 for(let i=0;i<4;i++){
  let a=i*PI/2
  face(x+sin(a)*w/2,y,z+cos(a)*d/2,i%2?d:w,h,a,light(col,[1,.78,.74,.91][i]))
 }
}
// Each key corresponds to a proposal landmark. Both splines use the same parameter.
const keys=[
 [63,15,71,6,18,0],
 [34,12,60,2,16,0],
 [11,7.7,49,-7,14,1],
 [0,3.6,39,0,3.3,8],
 [-1,2.6,27,1,4,-18],
 [-4,3.4,16,12,11,-10],
 [1,5.8,6,-4,6,-30],
 [3,4,-5,-6,8,-38],
 [1,2.1,-15,-26,9,-21],
 [-3,7.5,-22,-25,25.175,6],
 [-13.5,22.3,-15,-19,25.4,-4],
 [-18.7,25.78,-9.5,-19.65,25.25,-2],
 [-19.35,25.48,-5.58,-20.45,25.12,.2],
 [-19.55,25.36,-2.84,-21.3,25.09,2.55],
 [-19.67,25.32,-.76,-21.05,25.21,4.7],
 [-19.36,25.37,.95,-17.3,25.16,5.2],
 [-17.22,25.4,1.4,-13.85,25.18,3.1],
 [-14.6,25.41,1.54,-9.4,25.35,1.5],
 [-11.6,25.53,1.66,-2,25.4,.9],
 [-5.6,26.17,1.78,14,25,-2],
 [2.4,28.6,.14,24,22,-5],
 [5,36.6,-11,21,21,-1],
 [1,47,-6,15,17,5],
 [-11,53,20,0,18,-16],
 [-42,40,34,-3,19,-8],
 [-51,24,5,-15,18,-16],
 [-45,16,-25,-8,15,-1],
 [-26,12,-30,0,16,5],
 [-9,19,-22,8,19,5],
 [-2,28,-9,-17,24,6],
 [5,39,26,-10,15,-9],
 [32,51,76,0,14,-12]
]
const curve=i=>new T.CatmullRomCurve3(keys.map(k=>new T.Vector3(...k.slice(i,i+3))),false,'catmullrom',.46)
const route=curve(0),aim=curve(3),stops=[...document.querySelectorAll('main section,footer')]

const directions=new T.CatmullRomCurve3(keys.map(k=>new T.Vector3(...k.slice(3)).sub(new T.Vector3(...k.slice(0,3))).normalize()),false,'catmullrom',.46)
const flightSamples=route.getPoints(420)
function palm(x,z,size,y=0){
 let a=rand()*PI
 if(flightSamples.some(p=>p.y<size+1.6&&Math.hypot(p.x-x,p.z-z)<size*.57+3))return
 for(let i=0;i<2;i++)face(x,y,z,size,size,a+i*PI/2,[140,143,157],'tree',[.14,.002,.86,.998])
}
function planting(x,y,z,w,d){
 box(x,y,z,w,.52,d,[80,68,56])
 for(let i=0;i<Math.min(30,w*d*3);i++){
 let h=.6+rand()*.85
 face(x+(rand()-.5)*w,y+.45,z+(rand()-.5)*d,1.9,h,rand()*PI,[136,155,123],'tree',[.17,.55,.83,1])
 }
}
function building(x,z,id){
 const levels=9,H=3.65,Y=5.6
 if(id===0){
  box(x,0,z,23.8,23.8,19.8,dark)
  box(x,27.4,z,23.8,10.92,19.8,dark)
  box(x-6,23.85,z,11.8,3.55,19.8,dark)
  box(x+6,23.85,z+5.1,11.8,3.55,9.6,dark)
 }else box(x,0,z,23.8,38.32,19.8,dark)
 for(let i=0;i<=levels;i++){
  let y=Y+H*i
  box(x,y-.45,z,27.8,.45,23.8,[157,137,120],true)
  box(x,y-.18,z,27.82,.065,23.82,[218,191,164])
  box(x,y-.54,z,27.5,.05,23.5,[255,183,98],true)
  box(x,y-.49,z,27.68,.045,23.68,trim,true)
  if(i===levels)break
  for(let j=0;j<4;j++){
   let a=j*PI/2,w=j%2?20:24,r=j%2?12:10
   const panel=(u,v,b,width,height,color,kind,uv)=>face(x+cos(a)*u+sin(a)*v,y+b,z+cos(a)*v-sin(a)*u,width,height,a,color,kind,uv)
   for(let n=0;n<w/4;n++){
    let u=-w/2+2+4*n,k=Math.floor(rand()*16),L=k%4/4,B=Math.floor(k/4)/4
    let tone=rand()<.2?[90,118,165]:light([310,267,225],.76+.47*rand())
    if(id===0&&i===5&&((j===2&&n<3)||(j===1&&n>=2)))continue
    panel(u,r,.01,4,3.19,tone,'windows',[L+.001,B+.002,L+.249,B+.248])
    panel(u-1.96,r+.05,0,.13,3.22,bronze)
    if(n%2===0)panel(u,r+.12,3.01,3.88,.06,trim)
    for(let m=0;m<2;m++)panel(u-2+m*2,r+1.72,.02,.045,1.07,dark)
   }
   panel(0,r+1.7,1.04,w+3.4,.066,[175,162,145])
   panel(0,r+1.7,.025,w+3.4,.11,[55,65,74])
   panel(0,r+1.65,.16,w+3.3,.09,[97,109,120])
   panel(0,r+.05,2.92,w,.2,[77,59,51])
   for(let n=-1;n<=1;n+=2)panel(n*1.06,r+1.8,0,.055,3.2,[255,184,97])
   panel(0,r+1.72,0,2.1,3.2,[85,58,46])
   for(let n=-4;n<=4;n++)panel(n*.215,r+1.77,0,.075,3.23,n%2?cream:bronze)
   let u=(i%2?1:-1)*(w/2-2)
   let X=x+cos(a)*u+sin(a)*(r+1.23),Z=z+cos(a)*(r+1.23)-sin(a)*u
   planting(X,y,Z,j%2?.76:3.5,j%2?3.5:.76)
  }
 }
 let roof=Y+levels*H
 top(x,roof+.02,z,27.5,23.5,[127,125,120],'paving',3)
 for(let sign of [-1,1]){
  box(x+sign*13.65,roof,z,.36,.76,23.5,cream)
  box(x,roof,z+sign*11.6,27.5,.76,.32,cream)
  for(let j=-6;j<=6;j+=3)planting(x+sign*12,roof,z+j,1.55,2.8)
 }
 box(x,roof,z,12,2.1,9,[83,86,91])
 box(x,roof+2.1,z,12.7,.13,9.7,cream)
 for(let n=-2;n<=2;n++)planting(x+n*4.5,roof,z+9,4,1.15)
 for(let j=0;j<4;j++){
  let a=j*PI/2,w=j%2?20:24,r=j%2?12:10
  face(x+sin(a)*r,.05,z+cos(a)*r,w,5,a,[308,257,207],'windows',[0,0,w/16,.25])
  for(let n=-w/2;n<=w/2;n+=4)
   box(x+cos(a)*n+sin(a)*(r+1),0,z-sin(a)*n+cos(a)*(r+1),.44,5.2,.44,bronze)
 }
 for(let n of [-1,1]){
  box(x+n*9.35,5,z+11.86,.8,34.4,.37,[137,101,65])
  box(x+n*9.35,5,z+12.06,.065,34.4,.04,trim)
 }
}
building(-25,6,0);building(25,-4,1);building(0,-43,2)
function decking(){
 const c=document.createElement('canvas');c.width=c.height=1024
 const b=c.getContext('2d')
 b.fillStyle='#261c17';b.fillRect(0,0,1024,1024)
 for(let j=0;j<12;j++){
  const x=1024*j/12,tone=112+14*Math.sin(j*5.2)
  b.fillStyle='rgb('+tone+','+tone*.74+','+tone*.53+')';b.fillRect(x+1,0,83,1024)
  for(let i=0;i<80;i++){
   b.fillStyle='rgba(19,12,0,'+(.08+.09*cos(i*53))+')'
   b.fillRect(x+i,Math.abs(sin(31*i))*440,1,300+350*Math.sin(i))
  }
 }
 let grad=b.createLinearGradient(0,0,1024,0);grad.addColorStop(0,'#100900aa');grad.addColorStop(.3,'#ffbb5622');grad.addColorStop(.84,'#cd875445');grad.addColorStop(1,'#0d0c1666')
 b.fillStyle=grad;b.fillRect(0,0,1024,1024)
 let map=new T.CanvasTexture(c);map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;return map
}
surface('deck',decking())
for(let i=0;i<9;i++){
 const y=5.6+i*3.65+.012
 for(let n=0;n<6;n++){
  top(-12.06,y,-3.17+2*n,1.88,1.995,[214,211,209],'deck')
  top(-24+2*n,y,-4.95,1.996,1.87,[195,194,188],'deck')
 }
}
for(let i=0;i<5;i++){
 let z=-3.7+i*2
 box(-11.25,23.88,z,.046,1.02,.046,[70,59,47])
 box(-11.25,23.9,z+.98,.035,.035,1.94,[175,148,110])
}

// Illuminated pedestrian bridge above the central promenade.
for(let y of [13,16.9])box(0,y,0,23,.33,5,bronze,true)
for(let i=-21;i<=21;i++)box(i*.52,17.23,0,.18,.12,5.06,[146,112,80])
for(let s of [-1,1]){
 face(0,13.33,s*2.44,23,3.55,0,[242,206,166],'windows',[0,.5,1.5,.75])
 box(0,13,s*2.53,23,.065,.08,trim)
 for(let i=-11;i<=11;i+=2)box(i,13,s*2.5,.135,4,.12,dark)
}
for(let i=-10;i<=10;i++)box(i,12.82,0,.18,.17,5,bronze,true)
for(let i of [-2,2])box(0,12.75,i,23,.065,.12,trim,true)
// Covered drop-off, recessed ceiling lights, stone piers.
box(0,6,29,25,.75,10,bronze,true)
box(0,6.73,29,25.3,.1,10.3,trim,true)
top(0,6.85,29,25.1,10.1,[130,115,100],'paving',2)
for(let i=-20;i<=20;i++)box(i*.59,5.82,29,.27,.18,9.9,[134,94,65],true)
for(let s of [-1,1]){
 box(s*5.9,5.78,29,.13,.05,9.95,trim,true)
 for(let z of [25,33]){
  box(s*9,0,z,1.1,6,1.1,cream)
  box(s*8.42,0,z,.12,6,.09,trim)
 }
 for(let i=0;i<12;i++){
  let z=56-i*7.25
  if(i!==4&&i!==3)palm(s*(8+rand()*2),z,7+rand()*5)
  planting(s*8.8,0,z,3.4,6.8)
  box(s*6.8,0,z,.18,.89,.18,dark);box(s*6.8,.88,z,.2,.25,.2,trim)
 }
 for(let i=0;i<18;i++)palm(s*(40+rand()*13),-65+i*7.7,7+rand()*11)
 for(let i=0;i<13;i++)palm(s*(15+rand()*45),33+rand()*17,7+rand()*9)
}
for(let i=0;i<25;i++){
 let z=59-i*3.6
 if(z< -3)break
 top(0,.055,z,13.9,3.57,white,"paving")
 for(let s of [-1,1]){
  top(s*6.1,.07,z,.05,3.54,trim)
  top(s*4.7,.07,z,.09,3.54,[138,132,122])
 }
}
// Reflect the actual buildings in a recessed pool, with a dark teal attenuation.
for(let g of [batches.stone,batches.windows,batches.tree]){
 g.mirrorStart=g.positions.length;let n=g.positions.length
 for(let i=0;i<n;i+=12){
  if(g.positions[i+1]<.1&&g.positions[i+7]<.1)continue
  let idx=g.positions.length/3
  for(let j=0;j<12;j+=3){
   g.positions.push(g.positions[i+j],-g.positions[i+j+1],g.positions[i+j+2])
   g.colors.push(g.colors[i+j]*.35,g.colors[i+j+1]*.52,g.colors[i+j+2]*.64)
  }
  g.uv.push(...g.uv.slice(i/1.5,i/1.5+8));g.indices.push(idx,idx+1,idx+2,idx,idx+2,idx+3)
 }
}
for(let b of Object.values(batches))b.mirrorEnd=b.positions.length
for(let s of [-1,1]){
 top(s*33,0,0,55,126,[117,121,129],'ground',2)
 for(let n=0;n<18;n++)top(s*9,.032,59-n*7,7,6.99,[126,116,104],'paving');top(s*5.54,.04,-16,.13,23,trim)
 top(0,0,s>0?29.25:-45.25,11,s>0?67.5:35.5,[66,67,69])
 top(s*230,-.1,0,339,800,white,'ground',3)
 top(0,-.1,s*231.5,121,337,[171,187,193],'ground',1)
}
for(let i=0;i<330;i++)top(rand()*10.5-5.25,.01,-27+rand()*22,.06+.7*rand(),.012+rand()*.024,[88,125,146])
for(let i=0;i<170;i++){
 let a=rand()*PI*2,r=95+rand()*210,h=4+rand()**2*53,x=r*cos(a),z=r*sin(a)
 box(x,0,z,12,h,12,[35,44,60])
 for(let j=0;j<4;j++){
 let b=j*PI/2;face(x+6.03*sin(b),0,z+6.03*cos(b),12,h,b,[121,124,150],'windows',[0,0,1,h/13])
 }
}
for(let j=0;j<96;j++){
 let a=j*PI/48,b=a+PI/48,pt=(q,h)=>[520*sin(q),h,-520*cos(q)]
 const uv=m=>.002+.996*Math.abs((m/24)%2-1)
 quad('sky',pt(a,-18),pt(b,-18),pt(b,700),pt(a,700),white,uv(j),.01,uv(j+1),.999)
}
top(0,700,0,1100,1100,[62,65,88],'sky',1)
const [bin,ref,leaves]=await roomAssets
const packed=new Float32Array(bin)
for(let i=0;i<packed.length;i+=17){
 const v=j=>packed.subarray(i+j,i+j+3)
 quad('room',v(0),v(3),v(6),v(9),white,packed[i+12],packed[i+13],packed[i+14],packed[i+15])
}
leaves.forEach(args=>quad(...args))
const room=batches.room,rm=room.mat
const floorUV=packed.slice(12,16)
if(!gpu){
 const c=document.createElement('canvas');c.width=2048;c.height=1536
 const b=c.getContext('2d');b.drawImage(ref.image,0,0)
 room.reflection=b.getImageData(0,0,2048,1536).data
 room.floorUV=floorUV
}
rm.uniforms.reflected={value:ref};rm.uniforms.frame={value:0}
rm.vertexShader=rm.vertexShader.replace('void main()', 'varying vec3 world;void main()').replace('tex=uv;', 'world=position;tex=uv;')
rm.fragmentShader=rm.fragmentShader.replace('void main()',`
 varying vec3 world;uniform sampler2D reflected;uniform float frame;
 vec3 reflectedAt(float f,vec2 loc){
  vec2 tile=vec2(mod(f,4.),2.-floor(f/4.));
  return texture2D(reflected,(tile+clamp(loc,.004,.996))/vec2(4.,3.)).rgb;
 }
 void main()`).replace('float fog=',`
 if(abs(world.y-23.866)<.001){
  vec2 at=(world.xz-vec2(-25.,-4.))/vec2(12.,10.);
  vec3 refl=mix(reflectedAt(floor(frame),vec2(at.x,1.-at.y)),reflectedAt(min(11.,ceil(frame)),vec2(at.x,1.-at.y)),fract(frame));
  float fresnel=pow(1.-abs(normalize(cameraPosition-world).y),3.);
  if(world.x> -19.39||world.x< -24.09||world.z< -.42||world.z>4.16)albedo.rgb=mix(albedo.rgb,refl,.115+.32*fresnel);
 }else{
  vec3 N=normalize(cross(dFdx(world),dFdy(world)));
  vec3 V=normalize(cameraPosition-world);
  vec3 L=normalize(vec3(-16.15,26.03,3.89)-world);
  float glint=pow(max(0.,dot(normalize(V+L),N)),44.);
  albedo.rgb+=vec3(.18,.146,.09)*glint;
 }
 float fog=`)

for(let g of Object.values(batches)){
 let geometry=new T.BufferGeometry()
 for(let [key,arr,n] of [['position',g.positions,3],['uv',g.uv,2],['color',g.colors,3]])geometry.setAttribute(key,new T.Float32BufferAttribute(arr,n))
 geometry.setIndex(g.indices);scene.add(new T.Mesh(geometry,g.mat))
 delete g.mat;delete g.positions;delete g.colors;delete g.uv;delete g.indices
}
// Draw the furnished apartment before distant, occluded exterior surfaces.
scene.children.sort((a,b)=>{const order=m=>m.material.userData.name==='room'?-1:m.material.userData.sky?1:0;return order(a)-order(b)})
let busy=false,pending=null,quality=1,slow=0,fast=0,previousRender=0
const caption=document.querySelector('#suite span'),suite=document.getElementById('suite'),pauseButton=document.getElementById('pause')
const gaze=new T.Vector3(),aPoint=new T.Vector3(),bPoint=new T.Vector3()

if(!gpu){
 const software=await import('./software.js')
 paint=software.software(canvas)
 if(window.Worker&&window.OffscreenCanvas){
  try{
   worker=new Worker('./raster-worker.js',{type:'module'})
   const meshes=scene.children.map(m=>{
    const a=m.geometry.attributes
    return {p:a.position.array,c:a.color.array,uv:a.uv.array,index:m.geometry.index.array,texture:m.material.userData}
   })
   worker.postMessage({meshes},meshes.flatMap(m=>[m.texture.bytes?.buffer,m.texture.reflection?.buffer]).filter(Boolean))
   worker.onmessage=({data})=>{
    if(canvas.width!==data.width||canvas.height!==data.height){canvas.width=data.width;canvas.height=data.height}
    canvas.getContext('2d').drawImage(data,0,0);data.close()
    atmosphere();busy=false
    if(pending){worker.postMessage(pending);busy=true;pending=null}
   }
   worker.onerror=()=>{
    worker?.terminate();worker=null
    for(let mesh of scene.children){
     let texture=mesh.material.userData,map=mesh.material.uniforms.atlas.value
     const read=(image,w,h)=>{let b=document.createElement('canvas');b.width=w;b.height=h;let x=b.getContext('2d');x.drawImage(image,0,0,w,h);return x.getImageData(0,0,w,h).data}
     if(map)texture.bytes=read(map.image,texture.w,texture.h)
     if(texture.name==='room')texture.reflection=read(ref.image,2048,1536)
    }
    request()
   }
  }catch{worker=null}
 }
}
const limit=x=>Math.min(1,Math.max(0,x)),ease=t=>t*t*(3-2*t)
let offsets=[],index=0,raf=0,previous=0,cleared=false,velocity=0
const stage=document.getElementById('stage'),floor=document.getElementById('floor')
const towerCenters=[[-25,6],[25,-4],[0,-43]]
let lookYaw=0,goalYaw=0,lookPitch=0,goalPitch=0,anchor=null,picked=false
const select=()=>{
 let i=[...document.querySelectorAll('#blocks button')].findIndex(b=>b.getAttribute('aria-pressed')==='true')
 const [x,z]=towerCenters[Math.max(0,i)]
 const dx=x-eye.position.x,dz=z-eye.position.z
 goalYaw=Math.atan2(dx,-dz)
 goalPitch=Math.atan2(7.1+3.65*(+floor.value-1)-eye.position.y,Math.max(5,Math.hypot(dx,dz)-12))
 if(!picked){
 const d=eye.getWorldDirection(new T.Vector3())
 lookYaw=Math.atan2(d.x,-d.z);lookPitch=Math.asin(d.y)
 }
 goalYaw=lookYaw+Math.atan2(sin(goalYaw-lookYaw),cos(goalYaw-lookYaw))
 picked=true;request()
}
floor.addEventListener('input',select)
document.getElementById('blocks').addEventListener('click',select)
document.getElementById('reset').addEventListener('click',()=>{picked=false;anchor=null;request()})
stage.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return
 if(!picked)select()
 anchor=[e.clientX,goalYaw]
})
stage.addEventListener('pointermove',e=>{if(anchor){goalYaw=anchor[1]-(e.clientX-anchor[0])*.006;request()}})
for(let k of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(k,()=>{anchor=null;request()})
const bloom=document.getElementById('bloom'),bc=bloom.getContext('2d')
function atmosphere(){
 let w=Math.ceil(canvas.width/5),h=Math.ceil(canvas.height/5)
 if(bloom.width!==w||bloom.height!==h){bloom.width=w;bloom.height=h}
 bc.drawImage(canvas,0,0,w,h)
}
const root=document.documentElement
const shot=document.getElementById('viewOnly')
shot.setAttribute('aria-label','View campus');shot.onclick=()=>{cleared=!cleared;root.classList.toggle('clearView',cleared);shot.textContent=cleared?'Show proposal':'View campus';shot.setAttribute('aria-label',shot.textContent);shot.setAttribute('aria-pressed',cleared);request()}
addEventListener('keydown',e=>{if(e.key==='Escape'&&cleared)shot.click()})
function locate(){
 let j=0
 while(j<offsets.length-2&&scrollY>=offsets[j+1])j++
 const span=offsets[j+1]-offsets[j],u=limit((scrollY-offsets[j])/span)
 const d0=j?2*span/(offsets[j+1]-offsets[j-1]):1
 const d1=j<offsets.length-2?2*span/(offsets[j+2]-offsets[j]):1
 return j+u*(d0+u*(3-2*d0-d1+u*(d0+d1-2)))
}
function measure(){
 offsets=stops.map(el=>el.getBoundingClientRect().top+scrollY)
 let suite=document.getElementById('suite'),begin=suite.getBoundingClientRect().top+scrollY
 offsets.splice(10,0,...Array.from({length:10},(_,j)=>begin+j*suite.offsetHeight/10))
 offsets[offsets.length-1]=document.documentElement.scrollHeight-innerHeight
 request()
}
const film=document.getElementById('film'),seek=document.getElementById('seek')
seek.addEventListener('frame',request)
document.getElementById('pause').addEventListener('click',request)
film.addEventListener('close',()=>{index=locate();velocity=0;request()})
function request(){if(!raf)raf=requestAnimationFrame(tick)}
function tick(now){
 raf=0
 let target=locate(),elapsed=previous?Math.min(75,now-previous):75
 previous=now
 let delta=target-index
 if(Math.abs(delta)>.00016||Math.abs(velocity)>.00002){
   const dt=Math.min(40,elapsed),omega=.015+Math.min(.015,Math.abs(delta)*.01),decay=Math.exp(-omega*dt)
   const b=velocity-omega*delta
   index=target+(-delta+b*dt)*decay
   velocity=(velocity-omega*b*dt)*decay
   request()
 }else{index=target;velocity=0}
 const t=film.open?+seek.value/+seek.max:limit(index/(keys.length-1))
 const W=innerWidth,H=innerHeight,ratio=W/H,mobile=W<=900
 const moving=!!raf||picked&&Math.abs(goalYaw-lookYaw)+Math.abs(goalPitch-lookPitch)>.001||film.open&&pauseButton.textContent==='Pause'||!!anchor
 if(gpu&&handheld&&moving){
  const interval=now-previousRender
  if(interval>23&&interval<125){slow++;fast=0}else if(interval<18){fast++;slow=0}
  if(slow>=9){quality=Math.max(.6,quality-.2);slow=0}
  if(fast>=100){quality=Math.min(1,quality+.2);fast=0}
 }
 previousRender=now
 const pixels=handheld?850000:2600000
 const resolution=gpu?Math.min(devicePixelRatio,1.65,Math.sqrt(pixels/(W*H)))*(moving?quality:1):Math.min(1.25,Math.sqrt((moving?(handheld?96000:215000):1400000)/(W*H)))
 let width=Math.round(W*resolution),height=Math.round(H*resolution)
 // Smooth acceleration through the keys without introducing breaks at chapter boundaries.
 gaze.set(0,0,0)
 eye.position.set(0,0,0)
 for(let n=-11;n<=11;n++){
  const k=limit(t+n*.0024),weight=(12-Math.abs(n))/144
  eye.position.addScaledVector(route.getPoint(k,aPoint),weight)
  gaze.addScaledVector(directions.getPoint(k,bPoint),weight)
 }
 eye.lookAt(gaze.normalize().add(eye.position));eye.aspect=ratio
 const position=t*(keys.length-1),inside=ease(limit((position-10)/2))*ease(limit((19.8-position)/2))
 eye.fov=mobile?76+12*inside:56+5*sin(PI*t)+9*inside
 eye.updateProjectionMatrix()
 if(picked&&!film.open){
 let strength=ease(limit((index-8.55)/.42))*ease(limit((9.95-index)/.38))
 if(!strength)picked=false
 let k=1-Math.exp(-Math.min(73,elapsed)/140)
 lookYaw+=(goalYaw-lookYaw)*k;lookPitch+=(goalPitch-lookPitch)*k
 let desired=new T.Quaternion().setFromEuler(new T.Euler(lookPitch,-lookYaw,0,'YXZ'))
 eye.quaternion.slerp(desired,strength)
 if(Math.abs(goalYaw-lookYaw)+Math.abs(goalPitch-lookPitch)>.001)request()
 }
 let i=Math.floor(target<10?target:Math.max(9,target-10)),f=ease(limit((target-(i>=10?i+10:i)-.77)/.23))
 let immersion=ease(limit((target-9.68)/.38))*ease(limit((20.23-target)/.52))
 let marker=caption
 let label=index<12?'Block A  /  Balcony':index<15?'Living room':index<17?'Dining area':index<18.9?'Corner terrace':'Across to Block B'
 if(marker.textContent!==label)marker.textContent=label
 suite.style.setProperty('--done',limit((target-10)/10))
 marker.parentElement.style.opacity=Math.min(immersion,limit((19.96-target)*4))
 const side=n=>stops[n]?.classList.contains('flip')?-1:1
 let sign=side(i)*(1-f)+side(i+1)*f
 let gi=Math.floor(index<10?index:Math.max(9,index-10)),gf=ease(limit((index-(gi>=10?gi+10:gi)-.63)/.37))
 let glide=side(gi)*(1-gf)+side(gi+1)*gf
 if(!cleared&&!film.open){
 eye.projectionMatrix.elements[8]=-glide*(mobile?0:.255)*(1-immersion)
 eye.projectionMatrix.elements[9]=mobile&&ratio<1?-.46*(1-immersion):0
 }
 const focus=0
 root.style.setProperty('--veilLeft',String((1+sign)*.5*(1-focus)*(1-immersion)))
 root.style.setProperty('--veilRight',String((1-sign)*.5*(1-focus)*(1-immersion)))
 root.style.setProperty('--travel',immersion);root.style.setProperty('--titleShade',String(.4*focus))
 root.style.setProperty('--flightAmount',String(ease(limit(index*2.7))))
 const frame=position<15?Math.max(0,position-11):position<18?4+2*(position-15):Math.min(11,10+position-18)
 rm.uniforms.frame.value=frame
 if(gpu){
  if(width!==canvas.width||height!==canvas.height)gpu.setSize(width,height,false)
  const roomMesh=scene.children[0];if(roomMesh.material.userData.name==='room')roomMesh.visible=eye.position.distanceToSquared({x:-19,y:25,z:1})<55*55
  gpu.render(scene,eye);window.samples?.push(performance.now())
 }else if(worker){
  const task={width,height,position:eye.position.toArray(),rotation:eye.quaternion.toArray(),projection:eye.projectionMatrix.toArray(),frame}
  if(busy)pending=task
  else{worker.postMessage(task);busy=true}
 }else{paint(scene,eye,width,height,frame);atmosphere()}
 if(!root.classList.contains('ready')){
 document.querySelector('#E .script>p').textContent='Choose a block and floor. Drag to look around.'
 root.classList.add('ready','tour')
 }
}
root.classList.add('tour')
if(gpu)bloom.style.display='none'
const link=document.createElement('a');link.href='#suite';link.textContent='Inside the apartment'
document.querySelector('#links a[href="#E"]').after(link)
if(location.hash==='#suite')document.getElementById('suite').scrollIntoView({behavior:'instant'})
measure();index=locate()
new ResizeObserver(measure).observe(document.body)
addEventListener('resize',measure);addEventListener('scroll',request,{passive:true})
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();root.classList.remove('tour')})
canvas.addEventListener('webglcontextrestored',request)
