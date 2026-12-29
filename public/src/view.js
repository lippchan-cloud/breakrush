import {drawFighter} from './fighter.js'
import {clamp,levels} from './engine.js'
import {keys,verbs,roster} from './roster.js'
import {sound} from './sound.js'
const stages=['twilight','moon','neon']
export const stageTitles=['暮色天台','月下神社','霓虹旧街']
let sceneIndex=0
const bg=new Image()
export function changeStage(i){
 sceneIndex=i%stages.length
 bg.src='assets/'+stages[sceneIndex]+'.webp'
}
changeStage(0)
const portraits=roster.map(()=>new Image())
export function loadPortraits(ids){
 for(let id of ids)if(!portraits[id].src)portraits[id].src=roster[id].art
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
export let impactLevel=reduced?0:2
try{impactLevel=reduced?0:clamp(Number(localStorage.getItem('br-impact')??2),0,2)}catch{}
export function cycleImpact(){
 impactLevel=(impactLevel+1)%3
 try{localStorage.setItem('br-impact',String(impactLevel))}catch{}
}
const rand=(a,b)=>a+Math.random()*(b-a)
const colors=['#ff7434','#43caff']
export function menuFX(canvas){
 const c=canvas.getContext('2d')
 const motes=Array.from({length:116},()=>[Math.random(),Math.random(),rand(.2,1),Math.random()<.5])
 return t=>{
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h}
  c.clearRect(0,0,w,h)
  for(const [x,y,s,left]of motes){
   const p=(y+(reduced?0:t*.000078*s))%1
   const px=w*(x*.28+.07*p)
   c.fillStyle=left?(s>.8?'#ffbe5d':'#ff5724'):(s>.8?'#d3f9ff':'#239eff')
   c.globalAlpha=Math.sin(Math.PI*p)*.89
   c.save();c.translate(left?px:w-px,h*(1-p));c.rotate(left?.66:-.66);c.fillRect(0,0,s*2,s*s*10);c.restore()
  }
 }
}
export function arena(canvas){
 const c=canvas.getContext('2d')
 let particles=[],bursts=[],shake=0,flash=0,cut=null,cutTime=0,num=0,zoom=0
 let impulse=0,axis=1,lift=0,focus=640,accent='#fff',shock=0,focusY=380,craters=[]
 function reset(){particles=[];bursts=[];craters=[];shake=flash=cutTime=zoom=num=shock=impulse=0;cut=null}
 function path(fill,...pts){c.fillStyle=fill;c.beginPath();c.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.closePath();c.fill()}
 function txt(str,x,y,size,col='#fff',align='center',fam='Anton',italic=0,shadow=3){
  c.save();c.translate(x,y);c.transform(1,0,-italic,1,0,0)
  c.font=(fam==='sans-serif'?'900 ':'')+size+'px '+fam+', sans-serif';c.textAlign=align
  c.lineJoin='round';c.lineWidth=shadow;c.strokeStyle='#08081b'
  if(shadow)c.strokeText(str,0,1)
  c.fillStyle=col;c.fillText(str,0,0);c.restore()
 }
 function event(e){
  sound(e)
  let {kind,p,q,x,y,block,heavy}=e
  if(kind==='round'){reset();return}
  if(kind==='super'){cut=p;cutTime=22;flash=.25;return}
  if(kind==='wall'||kind==='parry'){
   const parry=kind==='parry',color=parry?'#47edff':'#ffcc77'
   impulse=0;axis=e.dir;shake=parry?7:12;lift=.25;zoom=.046
   bursts.push({x,y,size:parry?86:109,color,dir:axis,block:parry,t:0})
   for(let i=0;i<26;i++)particles.push({x,y,vx:rand(2,22)*axis,vy:rand(-16,14),life:rand(9,29),color,size:rand(1,6)})
  }
  if(kind==='hit'){
   const size=22+e.force*80,color=block?'#85efff':p.f.aura
   impulse=0;axis=p.face;lift=e.a.lift/21;focus=x;focusY=y;accent=color
   shake=e.force*10
   if(heavy||e.counter||e.crush){
    zoom=.065*e.force;flash=.135*e.force;shock=8*e.force
   }
   if(!q.hp){flash=.31;shake=19;zoom=.12;shock=15}
   bursts.push({x,y,size,color,dir:p.face,block,t:0})
   for(let i=0;i<(heavy?55:21);i++){
    const angle=rand(0,Math.PI*2),v=rand(3,heavy?32:18)
    particles.push({x,y,vx:Math.cos(angle)*v+3*p.face,vy:Math.sin(angle)*v*.8-3,
      color:i%3?color:block?'#efffff':'#ffe599',life:rand(7,heavy?29:18),size:rand(1,heavy?6:4)})
   }
   if(heavy&&impactLevel&&navigator.vibrate&&navigator.maxTouchPoints)navigator.vibrate(32)
  }
  if(kind==='land'||kind==='dash'||kind==='jump'){
   if(e.hard){
    shake=7;impulse=0;lift=1;craters.push({x:p.x,t:0})
   }
   for(let i=0;i<18;i++)particles.push({x:p.x,y:574,vx:rand(-13,13),vy:rand(-5,0),color:'#fee5b9',size:rand(1,4),life:rand(5,17)})
  }
 }
 function special(p){
  const a=p.move
  if(!a||a.t<a.wind-3||a.t>=a.end+5)return
  c.save();c.translate(p.x,577-p.y);c.scale(p.face,1)
  const rad=a.reach*.83, u=(a.t-a.wind+3)/(a.end-a.wind+8)
  c.globalCompositeOperation='lighter'
  c.globalAlpha=Math.sin(u*Math.PI)*.74
  const center=({low:.43,high:-.48,upper:-.7,axe:-.3,kick:.16})[a.pose]??-.15
  const wide=a.finish||a.key>=2
  for(let i=0;i<(wide?4:2);i++){
   const end=center+u*.83-.17+i*.09
   c.beginPath();c.arc(15,-130,rad-i*6,end-(wide?1.85:1),end)
   c.lineWidth=i===1?4:wide?10:3;c.strokeStyle=i===1?'#fff8b6':p.f.aura;c.stroke()
  }
  c.restore()
 }
 function fx(){
  for(const a of craters){
   c.save();c.translate(a.x,577);c.globalAlpha=Math.max(0,1-a.t/22)
   c.strokeStyle='#ffe3ab';c.lineWidth=3;c.beginPath()
   c.ellipse(0,0,38+a.t*6,7+a.t,0,0,Math.PI*2);c.stroke()
   for(const d of [-1,1]){c.scale(d,1);path('#ffe7c888',7,1,85+a.t*2,-35+a.t,62,-8,120+a.t*4,-20+a.t,110,1)}
   c.restore()
  }
  c.save();c.globalCompositeOperation='lighter'
  for(const b of bursts){
   const t=b.t/14, r=b.size*(.62+t*.84)
   c.save();c.translate(b.x,b.y);c.scale(b.dir,1);c.globalAlpha=clamp(1-t,0,1)
   c.lineWidth=6*(1-t)+.5;c.strokeStyle=b.color;c.beginPath()
   c.ellipse(0,0,r*(b.block?.3:.94),r,0,0,Math.PI*2);c.stroke()
   if(!b.block){
    for(let i=0;i<12;i++){
     c.rotate(Math.PI/6)
     const l=r*(i%3?1.22:2.4)
     path(i%2?'#ffeb8a':b.color,0,-9,l,0,0,7,-11,0)
    }
    c.rotate(-.3);if(b.size>100){
     for(let j=0;j<8;j++){
      c.rotate(.7854)
      path(b.color,r*.6,2,r*1.28,2,r*1.67,-14,r*1.39,-3,r*2.06,-7,r*1.44,4,r*1.56,-6,r*1.24,8)
     }
    }
    path('#fff',-r*.44,-4,r*.28,-15,r*2,0,r*.3,9,-r*.7,1)
   }
   c.restore()
  }
  for(const a of particles){
   c.globalAlpha=clamp(a.life/13,0,1)
   path(a.color,a.x,a.y,a.x-a.vx*1.45,a.y-a.vy*1.45,a.x+a.size,a.y+a.size)
  }
  c.restore()
 }
 function stats(p,m){
  const s=p.side,flip=s?-1:1,left=s?'right':'left',dx=x=>s?1280-x:x,col=colors[s]
  c.save();c.translate(s?1280:0,0);c.scale(flip,1)
  path('#0b0b19ee',22,20,581,20,608,55,566,95,42,95)
  path('#444355',86,49,595,49,570,77,86,77)
  function bar(rate,clr){
   const x=567-460*rate
   path(clr,x+16,53,585,53,568,73,x,73)
  }
  bar(p.trail/p.f.life,'#ee4136');bar(p.hp/p.f.life,p.hp<p.f.life*.25?'#ff5722':'#ffca38')
  path('#191927',95,76,567,76,559,87,95,87)
  path(p.broken?'#ff2753':col,560-p.guard*4.52,79,564,79,559,84,558-p.guard*4.52,84)
  for(let i=0;i<2;i++){
   let x=547-i*22
   path(i<m.wins[s]?'#ffb12e':'#6c6976',x,25,x+13,25,x+7,41,x-6,41)
  }
  c.save();path(col,18,16,113,16,97,97,29,97);c.clip()
  c.fillStyle=p.f.cloth;c.fillRect(22,19,86,74)
  const img=portraits[p.f.id]
  if(img.naturalWidth){
   if(p.f.id===1){c.translate(130,0);c.scale(-1,1)}
   if(p.f.id<2)c.drawImage(img,-12,10,145,192)
   else c.drawImage(img,12,17,98,98)
  }
  c.restore()
  path('#0c0d1bdb',25,615,340,615,320,643,25,643)
  const xx=29+2.92*p.power
  path(p.power>=100?'#fff49b':col,29,619,xx+10,619,xx,638,29,638)
  for(let i=1;i<5;i++)path('#0b0b1c',i*59+29,619,i*59+32,619,i*59+25,638,i*59+22,638)
  c.restore()
  txt(p.f.name,dx(119),43,29,'#fff',left,'Brush',.13)
  txt(s?(m.mode===0?'CPU · '+levels[m.level]:m.mode===2?'木桩':'2P'):'1P',dx(229),43,18,col,left,'sans-serif')
  txt(p.power>=100?'MAX   /   '+(s&&m.mode===1?'3':'L'):'POWER',dx(35),611,18,p.power>=100?'#ffed86':col,left,'Anton',.12)
  if(p.slow||p.seal||p.haste)txt(p.slow?'凝霜':p.seal?'封气':'加速',dx(94),116,18,col,left,'sans-serif')
  if(p.streak>1){
   txt(p.streak,dx(65),217,88,'#ffcc3c',left,'Anton',.19,6)
   txt('HITS',dx(120),211,36,'#fff',left,'Anton',.18,5)
   txt(p.damage+' DMG',dx(86),243,22,'#fff',left,'Anton',.12)
  }
  if(p.tagTime>0)txt(p.tag,dx(57),p.streak>1?284:150,26,col,left,'sans-serif',.15,5)
  if(p.noticeTime>0)txt(p.notice,dx(63),p.streak>1?321:194,30,'#ffdc74',left,'Anton',.17,5)
 }
 function render(m,delta=1){
  num+=delta
  const [p,q]=m.players
  c.save()
  const strength=impactLevel*.5
  const scale=1+Math.max(0,1-Math.abs(p.x-q.x)/775)*.19+zoom*strength
  const cx=clamp((p.x+q.x)/2,640/scale,1280-640/scale)
  const shakePx=shake*strength
  // 一次有方向的镜头脉冲，随后衰减。画面更新率变化时保持相同的运动时长。
  const offsetX=shakePx*axis*Math.cos(impulse*1.21)*(1-lift*.54)
  const offsetY=-shakePx*(lift+.32)*Math.cos(impulse*1.45)
  c.translate(640+offsetX,519+offsetY);c.scale(scale,scale);c.translate(-cx,-519)
  if(bg.naturalWidth)c.drawImage(bg,-12,-5,1304,737)
  else{c.fillStyle='#202039';c.fillRect(-20,-20,1320,760)}
  c.fillStyle=cutTime>0?'#08051699':'#1412222c';c.fillRect(-20,-20,1320,760)
  for(let i=0;i<33;i++){
   c.fillStyle=i%2?'#ffdda194':'#ff8a6599'
   if(sceneIndex===2){
    c.fillStyle='#adccff88'
    for(let j=0;j<4;j++)c.fillRect((i*137+num+j*13)%1280,(i*93+num*21+j*163)%720,1,14+j*4)
   }else if(sceneIndex===1){
    c.fillStyle='#ffa7cfe0';c.fillRect((i*127+num*.7)%1280,(i*63+num*.85)%568,5,2+2*Math.sin(i+num*.08))
   }else c.fillRect((i*137+num*.86)%1280,540-((i*63+num*.5)%420),i%4+1,2)
  }
  if(shock>0&&strength){
   const fade=Math.min(1,shock/7)*strength
   c.save();c.fillStyle='rgba(5,3,19,'+(.46*fade)+')';c.fillRect(-15,-15,1310,750)
   c.translate(focus,focusY);c.globalAlpha=.46*fade
   for(let i=0;i<74;i++){
    c.rotate(2*Math.PI/74)
    const d=177+Math.sin(75*i)*78+90*(1-fade)
    path(i%3?accent:'#fff',d,0,1200,-4-i%11,1200,2)
   }
   c.restore()
  }
  for(let a of [p,q]){
   c.fillStyle='#12081db0';c.beginPath();c.ellipse(a.x,577,88-a.y*.15,13,0,0,2*Math.PI);c.fill()
   if(a.dash||a.move?.finish&&a.move.t<=a.move.wind)drawFighter(c,{...a,x:a.x-(a.dash?a.dashDir:a.face)*36},m.tick+num*.15,true)
  }
  for(let a of (p.move?[q,p]:[p,q])){
   c.save()
   if(a.hurt&&a.hitAge===0&&m.stop&&strength)c.filter='brightness('+(1+strength*a.hitPower*.85)+')'
   if(a.side&&p.f===q.f)c.filter='hue-rotate(145deg)'
   drawFighter(c,a,m.tick+num*.15);c.restore();special(a)
   if(a.blocking){
    c.strokeStyle='#77dbffaf';c.lineWidth=4;c.beginPath();c.ellipse(a.x+a.face*47,444,28,87,0,0,2*Math.PI);c.stroke()
   }
  }
  fx();c.restore()
  if(flash&&strength){c.fillStyle='rgba(255,230,190,'+flash*strength+')';c.fillRect(0,0,1280,720)}
  const g=c.createLinearGradient(0,0,0,720);g.addColorStop(0,'#090516ab');g.addColorStop(.28,'#08061500');g.addColorStop(.78,'#09061700');g.addColorStop(1,'#050611c9');c.fillStyle=g;c.fillRect(0,0,1280,720)
  stats(p,m);stats(q,m)
  path('#0b0b18',572,16,708,16,683,84,597,84)
  txt(m.mode===2?'∞':String(Math.ceil(m.time/60)).padStart(2,'0'),640,66,50)
  txt(m.mode===2?'TRAINING':'ROUND '+m.round,640,100,18,'#ffb448')
  if(m.mode===2){
   txt(p.inputs.map(x=>keys[x]).join('   ›   ')||'J   ›   J   ›   U',640,142,23,'#fff')
   txt(p.inputs.length?p.inputs.map(x=>verbs[x]).join('  '):'示例连招',640,166,16,'#ffddac','center','sans-serif')
   if(p.combo&&p.streakTime===0)txt(p.combo+' HITS    /    '+p.total+' DMG',640,202,22,'#ffc24a')
  }
  if(cutTime>0){
   c.save();c.globalAlpha=Math.min(1,cutTime/6)
   path('#0a081be3',0,165,1280,115,1280,278,0,335);c.clip()
   c.fillStyle=cut.f.aura;c.fillRect(0,310,1280,10)
   const im=portraits[cut.f.id]
   if(im.naturalWidth)c.drawImage(im,80,cut.f.id<2?-68:-64,715,cut.f.id<2?955:715)
   txt(cut.f.signature+' · 终式',973,249,75,cut.f.aura,'center','Brush',.19,6);c.restore()
  }
  if(m.phase==='intro'||m.phase==='end'){
   const s=m.phase==='end'?(m.winner<0?'DRAW':m.time===0?'TIME UP':'K.O.'):m.delay>22?'ROUND '+m.round:'FIGHT!'
   txt(s,640,363,115,m.phase==='intro'&&m.delay>22?'#fff':'#ff802b','center','Anton',.19,12)
  }
  for(let a of particles){a.life-=delta;a.x+=a.vx*delta;a.y+=a.vy*delta;a.vy+=.48*delta;a.vx*=.95**delta}
  for(let b of bursts)b.t+=delta
  for(let a of craters)a.t+=delta
  craters=craters.filter(a=>a.t<22);impulse+=delta;shock=Math.max(0,shock-delta)
  particles=particles.filter(a=>a.life>0);bursts=bursts.filter(a=>a.t<14)
  shake*=.81**delta;flash*=.51**delta;zoom*=.91**delta;cutTime=Math.max(0,cutTime-delta)
 }
 return {render,event}
}
