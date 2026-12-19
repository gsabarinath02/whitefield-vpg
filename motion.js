const acts=all('.act'), menu=$('#directory'), narrow=matchMedia('(max-width:900px)')
$('#links').innerHTML='<a href="#overview">Overview</a>'+acts.map(a=>'<a href="#'+a.id+'">'+a.dataset.title+'</a>').join('')
$('#contents').onclick=()=>{
 const current=[...document.querySelectorAll('main section,#suite')].filter(el=>el.offsetHeight&&el.getBoundingClientRect().top<innerHeight*.45).pop()
 const links=all('#links a')
 for(const a of links)a.removeAttribute('aria-current')
 const active=links.find(a=>a.hash==='#'+current?.id)
 menu.showModal()
 if(active){
   active.setAttribute('aria-current','location')
   active.scrollIntoView({block:'center',behavior:'instant'})
 }
}
$('#links').onclick=e=>{if(e.target.closest('a'))menu.close()}
$('#journey').innerHTML=ph.map(p=>'<article class="phase"><div class="label">'+p[1]+' · '+p[2]+'</div><h3>'+p[0]+'</h3>'+[6,7].map(j=>'<h4>'+(j===6?'Activities':'Deliverables')+'</h4><ul>'+p[j].map(t=>'<li>'+t+'</li>').join('')+'</ul>').join('')+'<blockquote>'+p[8]+'</blockquote></article>').join('')
const placement=()=>{if(narrow.matches)$('#E #blocks').before(stage);else $('#E .vista').append(stage);render()}
$('#E .vista').removeAttribute('aria-hidden')
placement();narrow.onchange=placement
const pi=Math.PI,tau=2*pi,{sin,cos}=Math,clamp=x=>Math.max(0,Math.min(1,x))
const gold='#ffd394',ice='#b2deff',bright='#fff4d8'
const photos=['dusk','garden','home','shot1','shot2','shot3','shot0'].map(n=>document.querySelector('img[src="'+n+'.webp"]')||new Image())
function draw(c,kind,p){
 const size=Math.min(c.clientWidth,c.clientHeight),d=Math.min(2,devicePixelRatio)
 if(!size)return
 let w=Math.round(c.clientWidth*d),h=Math.round(c.clientHeight*d)
 if(c.width!==w||c.height!==h){c.width=w;c.height=h}
 let ctx=c.getContext('2d');ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,w,h)
 let k=size*d/500;ctx.translate(w/2,h/2);ctx.scale(k,k);ctx.lineJoin='round'
 let turn=p*2.35-.6,tilt=.34+.21*sin(p*5),scale=.82+.16*sin(p*pi)
 let glow=ctx.createRadialGradient(0,0,25,0,0,255);glow.addColorStop(0,'#020c1cbb');glow.addColorStop(1,'#020c1c00');ctx.fillStyle=glow;ctx.fillRect(-260,-260,520,520)
 function project([x,y,z]){
 let a=x*cos(turn)+z*sin(turn),b=z*cos(turn)-x*sin(turn),depth=b*cos(tilt)+y*sin(tilt),q=scale*700/(700-depth)
 return [a*q,(y*cos(tilt)-b*sin(tilt))*q,q]
 }
 function line(pts,alpha=.65,color=gold,width=1.1,fill=0){
 let xy=pts.map(project);ctx.beginPath();xy.forEach(([x,y],j)=>j?ctx.lineTo(x,y):ctx.moveTo(x,y))
 if(fill){ctx.fillStyle='#041526';ctx.globalAlpha=fill;ctx.fill()}
 ctx.globalAlpha=alpha;ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke()
 }
 function dot(v,r=3,col=bright){let [x,y,z]=project(v);ctx.fillStyle=col;for(let j=3;j>0;j--){ctx.globalAlpha=j==1?1:.09;ctx.beginPath();ctx.arc(x,y,r*z*j,0,tau);ctx.fill()}}
 const series=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
 function ring(r,y=0,f=0,alpha=.68,col=gold,width=1.15,arc=1,x=0,z=0){line(series(85,i=>{let t=i*tau/84*arc;return [x+r*cos(t),y+r*sin(t)*sin(f),z+r*sin(t)*cos(f)]}),alpha,col,width)}
 function square(x,y,z,a,b,al=.64,col=gold){line([[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].map(([u,v])=>[x+u*a,y,z+v*b]),al,col,1.2,.07)}
 function tower(x,z,base,r,n,step){
 for(let i=0;i<=n;i++)square(x,base-i*step,z,r,r*.8,i===n?1:.58,i%3?ice:gold)
 for(let side of [-1,1])for(let i=-2;i<=2;i++){
 for(let j of [0,1]){
 let a=x+r*(j?side:i/2),b=z+r*.8*(j?i/2:side)
 line([[a,base,b],[a,base-n*step,b]],.5,bright,.9)
 if(i===2)dot([a,base-n*step,b],2)
 }}
 }
 if(['skyline','city','bars'].includes(kind)){
 turn=p*1.7-.45;tilt=.3
 let n=kind==='skyline'?3:kind==='city'?5:8
 for(let i=0;i<n;i++){
 let r=155/n,x=(i-(n-1)/2)*395/n,z=kind==='bars'?0:cos(i*4)*55
 let floors=kind==='skyline'?9:4+(i*3)%8
 tower(x,z,125,r,Math.max(1,Math.ceil(floors*clamp((p-.045*i)*2.5))),kind==='skyline'?30:24)
 }
 for(let i=-4;i<=4;i++){line([[-205,125,i*35],[205,125,i*35]],.3,ice);line([[i*45,125,-150],[i*45,125,150]],.3,ice)}
 }else if(['blueprint','planes','stack','calendar','steps'].includes(kind)){
 let n={blueprint:9,planes:3,stack:4,calendar:3,steps:7}[kind]
 let gap=(155+115*sin(p*pi))/(n-1);turn=p*2-.5
 for(let i=0;i<n;i++){
 let y=(i-(n-1)/2)*gap,x=kind==='steps'?i*39-117:0,r=kind==='steps'?48:123
 square(x,y,0,r,94,.9,i%2?ice:gold);square(x,y+4,0,r,94,.48)
 let cuts=kind==='calendar'?7:2
 for(let j=1;j<cuts;j++){line([[x-r+2*r*j/cuts,y,-94],[x-r+2*r*j/cuts,y,94]],.43,ice);line([[x-r,y,188*j/cuts-94],[x+r,y,188*j/cuts-94]],.43)}
 dot([x+r,y,94],2.7)
 }
 }else if(kind==='reel'){
 turn=0;tilt=0
 let cards=series(10,i=>{let a=tau*i/10-p*4;return [sin(a)*215,cos(a)*55,cos(a)*250,i]}).sort((a,b)=>a[2]-b[2])
 for(let [x,y,z,i] of cards){let [u,v,q]=project([x,y,z]),img=photos[i%photos.length];ctx.save();ctx.translate(u,v);ctx.scale(q*(1-.54*Math.abs(x/215)),q);ctx.rotate(x*.0007);ctx.globalAlpha=.74+z/1000;ctx.fillStyle='#091627';ctx.fillRect(-70,-99,140,198);if(img.naturalWidth){let c=Math.min(img.width,img.height*.69);ctx.drawImage(img,(img.width-c)*.5,0,c,img.height,-66,-95,132,190)}ctx.strokeStyle=gold;ctx.strokeRect(-70,-99,140,198);ctx.restore()}
 }else if(kind==='lens'||kind==='portal'){
 tilt=1.35;turn=.45*cos(p*pi)
 for(let i=0;i<25;i++){
 let y=(i-12)*(6+6*p),r=kind==='lens'?120+10*cos(i*.65):165-i*4
 if(kind==='lens')ring(r,y,0,.36+i%4*.14,i%4?ice:gold)
 else square(0,y,0,r*.72,r,.25+i*.026)
 }
 if(kind==='lens')for(let i=0;i<12;i++){let a=i*tau/12;line([[119*cos(a),-150,119*sin(a)],[55*cos(a+p),-150,55*sin(a+p)]],.9);dot([55*cos(a+p),-150,55*sin(a+p)],2)}
 }else if(kind==='clock'||kind==='pie'){
 tilt=1.23+.25*sin(p*pi);turn=.38*cos(p*pi)
 for(let r of [119,157,176,181])ring(r,0,0,.62,r===157?ice:gold)
 let n=kind==='clock'?90:100
 for(let i=0;i<n;i++){let a=i*tau/n-pi/2,r=i%5?145:133;line([[r*cos(a),0,r*sin(a)],[168*cos(a),0,168*sin(a)]],i/n<=p?1:.33,i/n<=p?gold:ice,2.6)}
 if(kind==='clock'){let a=p*tau-pi/2;dot([114*cos(a),0,114*sin(a)],6);}
 else for(let i=0;i<4;i++)ring(103-18*i,0,0,.9,i%2?gold:ice,10,[.58,.44,.31,.18][i]*clamp(p*2))
 }else if(kind==='coins'){
 for(let i=0;i<4;i++)for(let j=0;j<10;j++)ring(103+i*6,140-i*(53+25*sin(p*pi))-j*5,0,.68,j%3?gold:bright,1.4,1,25*sin(p*6+i))
 }else if(kind==='network'||kind==='orbit'||kind==='signal'){
 let pts=series(21,i=>{let a=i*2.4,r=Math.sqrt(1-(i/11-.95)**2)*180;return [r*cos(a),i*16-160,r*sin(a)]})
 if(kind==='orbit')for(let i=0;i<6;i++)ring(177,0,i*pi/6,.55,i%2?gold:ice)
 if(kind==='signal'){for(let i=0;i<12;i++)ring((20+i*17),130-i*22,0,.65,i%2?gold:ice,1.5,.82);dot([0,130,0],8)}
 else pts.forEach((v,i)=>{dot(v,3+i%3);if(kind==='network')for(let j of [3,5,8])line([v,pts[(i+j)%21]],.55,j===5?ice:gold)})
 }else{
 for(let j=0;j<22;j++)line(series(141,i=>{let t=i*tau/140,a=j*tau/22,r=108+42*cos(t*3)+22*cos(a);return [r*cos(2*t),64*sin(3*t)+22*sin(a),r*sin(2*t)]}),.55,j%4?gold:ice)
 }
 ctx.globalAlpha=1
}
const items=new Map()
const day=document.createElement('div');day.className='dayRead';$('#F .art').append(day)
const cinematic=[]
function titles(){
 for(let id of cinematic){
 const act=document.getElementById(id),copy=act.querySelector('.script'),holder=act.querySelector('.wideTitle')
 if(!narrow.matches&&!holder){
 const box=document.createElement('div');box.className='wideTitle'
 box.append(copy.querySelector('.label'),copy.querySelector('h2'));act.append(box);act.classList.add('cinema')
 }else if(narrow.matches&&holder){copy.prepend(...holder.children);holder.remove();act.classList.remove('cinema')}
 }
}
titles();narrow.addEventListener('change',titles)
acts.forEach((a,i)=>{
 if([1,3,5,7,9,11,14,16,18].includes(i))a.classList.add('flip')
 items.set(a,{img:a.querySelector('.vista img'),canvas:a.querySelector('canvas'),copy:a.querySelector('.script'),parts:[]})
})
let rafID=0
function schedule(){if(!rafID)rafID=requestAnimationFrame(update)}
function update(){
 rafID=0;let h=innerHeight,active='overview'
 $('header').classList.toggle('solid',scrollY>55)
 $('#progress').style.transform='scaleX('+clamp(scrollY/Math.max(1,document.documentElement.scrollHeight-h))+')'
 if(motion&&scrollY<h){
 let t=scrollY/h
 $('.scene').style.transform='translateY('+scrollY*.27+'px) scale('+(1+.24*t)+')'
 $('.intro').style.transform='perspective(1000px) translateZ('+(-400*t)+'px) rotateX('+t*16+'deg)'
 $('.intro').style.filter='opacity('+clamp(1-t*1.8)+')'
 }
 for(const [act,o] of items){
 let r=act.getBoundingClientRect()
 if(r.top<h*.45&&['A','E','F','I','J','M'].includes(act.id))active=act.id==='A'?'overview':act.id
 if(r.top>h||r.bottom<0)continue
 let p=motion?clamp((h*.58-r.top)/(r.height+.03*h)):.62
 let kind=act.dataset.model
 let hero=act.querySelector('.wideTitle')
 if(hero){
 let u=clamp(-r.top/h)
 act.style.setProperty('--fade',motion?clamp((u-.15)*1.6):1)
 hero.style.transform=motion?'perspective(1300px) translateY('+u*32+'svh) translateZ('+u*370+'px)':''
 hero.style.opacity=motion?clamp(1.22-u*1.85):1
 }
 if(motion&&!document.documentElement.classList.contains("tour")){
 let sign=act.classList.contains('flip')?1:-1
 o.img.style.transform='scale('+(1.07+.24*p)+') translate3d('+(sign*(p-.4)*8)+'%,'+((.5-p)*10)+'%,0)'
 for(let part of o.parts){
 if(part.closest(".wideTitle")){part.style.transform="";part.style.opacity=1;continue}
 let y=part.getBoundingClientRect().top
 let t=clamp((h*.92-y)/(h*.28)),fade=1-t
 part.style.opacity=.18+.82*t
 part.style.transform='perspective(1100px) rotateY('+(sign*11*fade)+'deg) rotateX('+(fade*6)+'deg) translateZ('+(-65*fade)+'px)'
 }
 }
 if(kind==='explore'){
 if(motion&&!document.documentElement.classList.contains("tour")&&!drag&&r.top>-h*.3){angle=-24+95*clamp(r.top/h);render()}
 }else{
 if(kind==='clock'){
 let current=Math.max(1, Math.round(p*90))
 day.textContent='Day '+current;p=current/90
 }
 if(!document.documentElement.classList.contains('tour'))draw(o.canvas,kind,p)
 }
 }
 all('nav a').forEach(a=>{
   const current=a.hash==='#'+active
   a.classList.toggle('on',current)
   if(current)a.setAttribute('aria-current','location')
   else a.removeAttribute('aria-current')
 })
 document.documentElement.classList.toggle('atFooter',$('footer').getBoundingClientRect().top<h)
}
addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule)
addEventListener('load',schedule);new ResizeObserver(schedule).observe(document.body)
photos.forEach(i=>i.onload=schedule)
document.addEventListener('click',schedule);update()
