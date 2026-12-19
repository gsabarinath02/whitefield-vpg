const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],motion=!matchMedia('(prefers-reduced-motion:reduce)').matches;
let scene=0
function move(n){scene=(scene+n+3)%3;all('.scene img').forEach((img,i)=>img.classList.toggle('active',i===scene));$('#count').textContent='0'+(scene+1);$('.line').style.setProperty('--progress',(scene+1)*100/3+'%')}
$('#prev').onclick=()=>move(-1);$('#next').onclick=()=>move(1)
if(motion&&!matchMedia("(pointer:coarse)").matches){
 const c=$('#overview canvas'),ctx=c.getContext('2d'),stars=Array.from({length:82},()=>[Math.random(),Math.random(),Math.random()*1.5+.3])
 let x=0,y=0
 $('#overview').onpointermove=e=>{x=e.clientX/innerWidth-.5;y=e.clientY/innerHeight-.5}
 function dust(t){requestAnimationFrame(dust);if(scrollY>innerHeight||$('dialog[open]'))return
 if(c.width!==c.clientWidth||c.height!==c.clientHeight){c.width=c.clientWidth;c.height=c.clientHeight}
 ctx.clearRect(0,0,c.width,c.height);ctx.fillStyle='#ffda95'
 stars.forEach(([a,b,d])=>{ctx.globalAlpha=.16+.15*Math.sin(a*700+t/1200);ctx.beginPath();ctx.arc(a*c.width+12*d*(x+Math.sin(t/6000+b*8)),((b+1-t*d/120000%1)%1)*c.height+15*y*d,d,0,7);ctx.fill()})}
 requestAnimationFrame(dust)
}
function tabs(id,names,select,initial=0){
 const el=$(id);el.innerHTML=names.map(n=>'<button>'+n+'</button>').join('')
 const list=[...el.children];list.forEach((b,i)=>b.onclick=()=>{list.forEach(x=>x.setAttribute('aria-pressed',x===b));select(i)});list[initial].click()
}
const world=$('#world'),stage=$('#stage'),floor=$('#floor')
let block=0,angle=-24,drag=null
function render(){world.style.transform='scale('+Math.min(1,stage.clientWidth/690)+') rotateX(-19deg) rotateY('+angle+'deg)';all('.tower b').forEach(b=>b.style.transform='rotateY('+(-angle)+'deg) rotateX(19deg)')}
function highlight(){
 $('#level').textContent=floor.value
 $('#view').textContent='Block '+'ABC'[block]+' · '+(floor.value<=4?'Garden view':block===1?'City skyline':'White Meadows view')
 all('.slab').forEach((s,i)=>s.classList.toggle('lit',i===block*9+Number(floor.value)-1))
}
for(let b=0;b<3;b++){
 let tower=document.createElement('div');tower.className='tower';tower.style.transform='translate3d('+((b-1)*192)+'px,0,'+(b===1?-72:32)+'px)'
 tower.innerHTML='<b>'+'ABC'[b]+'</b><div class="roof"></div>'
 for(let i=0;i<9;i++){
 let slab=document.createElement('div');slab.className='slab';slab.style.top=(8-i)*36+'px'
 for(let j=0;j<4;j++)slab.innerHTML+='<div class="face" style="transform:rotateY('+90*j+'deg) translateZ(71px)"></div>'
 slab.onclick=()=>{if(drag?.moved)return;floor.value=i+1;$('#blocks').children[b].click()};tower.append(slab)}
 world.append(tower)
}
tabs('#blocks',['Block A','Block B','Block C'],i=>{block=i;highlight()})
floor.oninput=highlight
stage.onpointerdown=e=>{if(e.target.closest('button'))return;drag={x:e.clientX,a:angle};e.target.setPointerCapture(e.pointerId)}
stage.onpointermove=e=>{if(!drag||drag.up)return;let dx=e.clientX-drag.x;if(Math.abs(dx)>4)drag.moved=true;if(drag.moved){angle=drag.a+dx*.4;render()}}
stage.onpointerup=stage.onpointercancel=()=>{if(drag)drag.up=true}
$('#reset').onclick=()=>{angle=-24;floor.value=6;$('#blocks').children[0].click();render()}
onresize=render;render()
all('.close').forEach(b=>b.onclick=()=>b.closest('dialog').close())
const film=$('#film'),seek=$('#seek')
const pitch=new Audio(),sound=$('#sound'),pause=$('#pause'),frames=$('#frames')
pitch.preload='none';pitch.src='whitefield.mp3'
const cues=[
 [1.25,5.8,'There’s a moment when a stranger starts to picture a place as home.'],
 [6.65,9.2,'It usually sounds something like this.'],
 [10.5,12.9,'“Hey, come look at this one.”'],
 [14.65,17.02,'That’s where we’d start the Whitefield launch.'],
 [17.02,20.2,'With a film worth sending to someone you love.'],
 [21.7,23.94,'Imagine a couple looking for a home.'],
 [23.94,27.9,'One evening, a short film takes them through this garden.'],
 [29.65,34.3,'They tap the screen, choose a floor, and step out onto the balcony.'],
 [36.35,40.5,'And suddenly, they’re talking about where the sofa would go.'],
 [42.65,45.45,'“Would our table fit by that window?”'],
 [47.1,50.4,'“Could we have everyone over for Sunday lunch?”'],
 [52.4,54.5,'By the time they step back outside,'],
 [54.5,57.4,'there’s really only one question left.'],
 [58.75,61.35,'“Can we see it on Saturday?”'],
 [63.32,67.4,'With Veloscope, your sales team can see which film brought them here,'],
 [67.4,70.76,'and follow that enquiry all the way to a visit.'],
 [72.52,75.94,'Over 90 days, we’ll use what we learn from those visits'],
 [75.94,80.45,'to decide what to film next and where to spend your ad budget.'],
 [83,85.1,'For VPG, that’s the goal.'],
 [85.1,87.97,'Take someone from “Come look at this one”'],
 [87.97,90.49,'to “Let’s go see it.”']
]
const actsFilm=[[0,'Whitefield · Bengaluru','dusk'],[14,'The launch film','garden'],[29,'The corner residence','home'],[51.6,'The terrace','garden'],[62,'From enquiry to visit','dusk'],[71.8,'90 days · 36 or 60 films','garden'],[81,'VPG × Veloscope','dusk']]
frames.innerHTML='<img alt=""><article><small></small><p></p></article><div class="finale" hidden><small>Whitefield · Bengaluru</small><h2>Let’s go <em>see it.</em></h2><div><a href="#F" class="gold">See the launch plan</a><button type="button" class="outline">Replay film</button></div></div>'
const endScene=frames.querySelector('.finale'),caption=frames.querySelector('p'),slug=frames.querySelector('article small')
const cc=document.createElement('button');cc.textContent='CC';cc.setAttribute('aria-label','Captions');cc.setAttribute('aria-pressed','true')
const clock=document.createElement('time');clock.setAttribute('aria-hidden','true')
sound.before(clock,cc)
cc.onclick=()=>{caption.hidden=!caption.hidden;cc.setAttribute('aria-pressed',String(!caption.hidden))}
let playing=false,time=0,last,raf,silent=false,beat=-1,part=-1,readout=-1
function paint(){
 seek.value=time;seek.dispatchEvent(new Event('frame'))
 const i=cues.findIndex(c=>time>=c[0]&&time<c[1]),j=actsFilm.findLastIndex(b=>b[0]<=time)
 if(j!==part){
  part=j;slug.textContent=actsFilm[j][1];frames.firstChild.src=actsFilm[j][2]+'.webp'
 }
 if(i!==beat){beat=i;caption.textContent=i<0?'':cues[i][2]}
 if(readout!==Math.floor(time)){
  readout=Math.floor(time)
  clock.textContent=Math.floor(readout/60)+':'+String(readout%60).padStart(2,'0')+' / 1:34'
  seek.setAttribute('aria-valuetext',readout+' seconds of 94')
 }
 endScene.hidden=time<90.5
}
function finish(){
 if(!film.open)return
 playing=false;time=94;sync();paint()
}
function tick(t){
 if(!playing)return
 time=silent?time+Math.max(0,t-last)/1000:pitch.currentTime
 if(time>=94||(!silent&&pitch.ended)){finish();return}
 paint();last=t;raf=requestAnimationFrame(tick)
}
function fallback(){
 if(!playing||silent)return
 pitch.pause();silent=true;sound.disabled=true;sound.textContent='No audio';if(caption.hidden)cc.click()
}
function sync(){
 cancelAnimationFrame(raf)
 pause.textContent=playing?'Pause':time>=94?'Replay':'Resume'
 if(!playing){pitch.pause();return}
 if(!silent)pitch.play().catch(e=>{if(e.name!=='AbortError')fallback()})
 last=performance.now();raf=requestAnimationFrame(tick)
}
pitch.onended=finish;pitch.onerror=fallback
sound.onclick=()=>{pitch.muted=!pitch.muted;sound.textContent=pitch.muted?'Unmute':'Mute'}
pause.onclick=()=>{if(time>=94){startFilm();return}playing=!playing;sync();paint()}
seek.oninput=()=>{time=+seek.value;if(!silent)pitch.currentTime=time;if(!playing)sync();paint()}
function startFilm(){
 seek.max=94
 if(!film.open)film.showModal()
 pitch.currentTime=time=0;silent=sound.disabled=false
 sound.textContent=pitch.muted?'Unmute':'Mute';playing=true;paint();sync()
}
$('#play').onclick=startFilm
endScene.querySelector('button').onclick=startFilm
endScene.querySelector('a').onclick=()=>film.close()
film.onclose=()=>{playing=false;sync()}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&film.open&&playing){playing=false;sync()}})
