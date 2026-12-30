import {roster} from './roster.js'
export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
export const frame=1000/60
export const modes=['人机对战','本地双人','训练场']
export const levels=['新手','标准','高手']
const maxX=1208,minX=72
const dir=()=>({left:false,right:false,guard:false})
function fighter(index,side,training){
 const f=roster[index]
 return {f,side,x:640+(side?1:-1)*(training?70:225),y:0,vx:0,vy:0,face:side?-1:1,hp:f.life,trail:f.life,
  power:training?100:0,guard:100,blocking:false,broken:0,hurt:0,blockstun:0,invincible:0,
  guardAt:-99,guardReady:0,hitZone:'mid',hitPower:0,hitAge:100,wallReady:false,wallStun:0,
  notice:'',noticeTime:0,stagger:0,comboOpen:false,
  queued:[],chain:[],inputs:[],move:null,dash:0,dashDir:0,walk:0,walkPhase:0,streak:0,streakTime:0,
  damage:0,tag:'',tagTime:0,lastTap:-100,lastDir:0,down:0,lastHit:0,slow:0,haste:0,seal:0,revived:false,combo:0,total:0}
}
const norm=[
 {pose:'jab',damage:39,reach:148,wind:4,recover:10,step:27,knock:4,lift:0},
 {pose:'kick',damage:48,reach:190,wind:6,recover:12,step:35,knock:5,lift:0},
 {pose:'cross',damage:90,reach:165,wind:10,recover:17,step:58,knock:15,lift:5},
 {pose:'high',damage:98,reach:199,wind:12,recover:19,step:55,knock:17,lift:8}
]
function setTag(p,msg,d=52){p.tag=msg;p.tagTime=d}
function signal(p,msg){p.notice=msg;p.noticeTime=43}
function interrupt(p){
 p.move=null;p.chain=[];p.queued=[];p.dash=0;p.comboOpen=false
}
function zone(a){
 if(a.pose==='low')return 'low'
 if(a.pose==='upper'||a.pose==='high'||a.pose==='hook'||a.pose==='jab')return 'head'
 return 'mid'
}
// 用命中类型而非屏幕刷新率决定受击停顿和冲击强度。
function impactProfile(a,last,block,counter,ko,crush){
 if(ko)return [17,1.45]
 if(block)return [a.key>=2?4:2,.28]
 if(crush)return [11,1.12]
 if(!last)return [2,.32]
 if(a.super)return [14,1.32]
 if(a.finish)return [a.lift>=14?10:9,1]
 if(counter)return [8,.88]
 if(a.key>=2)return [7,.79]
 return a.key===1?[4,.55]:[3,.4]
}
function enhance(p,a){
 const punch=a.key%2===0
 switch(p.f.id){
  case 3:a.recover-=7;break
  case 5:if(p.hp*2<p.f.life)a.damage*=1.4;break
  case 7:if(a.key===1)a.lift=13;break
  case 13:if(p.power>=20){p.power-=20;a.damage*=1.5}break
  case 14:if(a.key===0){a.hits++;a.damage+=26}break
  case 15:a.step+=55;break
  case 17:if(a.key<=1)a.recover=0;break
  case 18:if(a.hits>1){a.hits++;a.damage*=1.15}break
  case 19:a.knock+=9;break
  case 24:if(a.key===3)a.lift=16;break
  case 26:if(punch)a.lift=Math.max(a.lift,17);break
  case 27:if(punch)p.invincible=a.wind+1;break
  case 28:a.hits++;a.wind-=2;a.damage+=12;break
  case 30:if(p.hp===p.f.life)a.damage*=1.3;break
 }
}
function bonus(p,q,a){
 switch(p.f.id){
  case 0:return a.key===2?32:0
  case 1:q.slow=120;break
  case 4:p.hp=Math.min(p.f.life,p.hp+35);break
  case 6:p.invincible=26;break
  case 8:{const stolen=Math.min(q.power,18);q.power-=stolen;if(!p.seal)p.power+=stolen;break}
  case 9:p.haste=120;break
  case 11:return a.lift>=14?40:0
  case 12:p.guard=Math.min(100,p.guard+45);if(!p.seal)p.power+=10;break
  case 16:return q.hp<.3*q.f.life?56:0
  case 20:if(a.key%2)q.power=Math.max(0,q.power-30);break
  case 21:p.guard=100;break
  case 22:if(!p.seal)p.power+=23;break
  case 23:p.hp+=Math.round((p.f.life-p.hp)*.09);break
  case 25:q.seal=180;break
  case 29:if(p.power>=100)p.hp=Math.min(p.f.life,p.hp+60);break
 }
 return 0
}
export class Match{
 constructor(ids,mode=0,level=1,emit=()=>{}){
  this.ids=ids;this.mode=mode;this.level=level;this.emit=emit
  this.round=1;this.wins=[0,0];this.tick=0;this.held=[dir(),dir()];this.reset()
 }
 reset(){
  this.players=this.ids.map((id,i)=>fighter(id,i,this.mode===2))
  this.phase=this.mode===2?'fight':'intro';this.delay=this.mode===2?0:85
  this.time=60*60;this.stop=0;this.cpu={wait:14};this.winner=-1
  this.clear();this.emit({kind:'round',n:this.round})
 }
 clear(){this.held=[dir(),dir()];for(const p of this.players)p.queued=[]}
 press(i,key,on=true){
  const p=this.players[i]
  if(typeof key==='string' && key!=='jump'){
   if(this.held[i][key]===on)return
   this.held[i][key]=on
  }
  if(!on||this.phase!=='fight')return
  if(p.stagger&&typeof key==='string')return
  if(key==='guard'){
   if(!p.hurt&&!p.move&&!p.down&&!p.blockstun&&!p.broken&&!p.y&&this.tick>=p.guardReady){
    p.guardAt=this.tick;p.guardReady=this.tick+24
   }
  }else if(key==='right'||key==='left'){
   const sign=key==='right'?1:-1
   if(p.lastDir===sign&&this.tick-p.lastTap<14&&!p.y&&!p.hurt&&!p.move&&!p.blockstun&&!p.down){
    p.dash=9;p.dashDir=sign;p.lastTap=-90;this.emit({kind:'dash',p})
   }else{p.lastTap=this.tick;p.lastDir=sign}
  }else if(key==='jump'){
   if(!p.y&&!p.hurt&&!p.down&&!p.move&&!p.blockstun){
    p.vy=19;p.y=1;p.dash=0;p.vx=p.walk*2.3;this.emit({kind:'jump',p})
   }
  }else if(Number.isInteger(key)&&key>=0&&key<=4&&p.queued.length<3){
   p.queued.push({key,expires:this.tick+30})
  }
 }
 start(p,key){
  if(key===4 && p.power<100){setTag(p,'气槽未满',30);return}
  const f=p.f
  if(!p.move)p.chain=[]
  const chain=p.chain.concat(key)
  let a
  if(key===4){
   p.power=0;p.invincible=18
   a={pose:'palm',name:f.signature+' · 终式',damage:Math.round(270*f.force),hits:7,reach:232,knock:27,lift:16,
    step:195,wind:11,recover:24,super:true,finish:true}
   this.stop=14;this.emit({kind:'super',p})
  }else if(chain.length===3){
   a={...f.moves[chain[0]*16+chain[1]*4+key],finish:true,key};enhance(p,a)
  }else{
   const link=chain.length===2
   a={...norm[key],hits:1}
   if(link){
    a.wind=Math.min(7,a.wind);a.step+=20;a.knock=4;a.lift=0;a.damage*=.83
    a.pose=['cross','low','hook','spin'][key]
   }
   a.wind=Math.max(3,a.wind+Math.round((7-f.speed)/3))
   a.damage=Math.round(a.damage*f.force)
   a.link=link||key<2
  }
  p.chain=chain;p.dash=0;p.blocking=false
  if(!p.y)p.vx=0
  p.inputs=this.tick-p.inputTime>48?[]:p.inputs
  p.inputs=[...p.inputs,key].slice(-7);p.inputTime=this.tick
  p.move={...a,key,t:0,landed:0,next:a.wind,end:a.wind+4*(a.hits-1)+4}
  if(a.name)setTag(p,a.name,64)
  this.emit({kind:'swing',p,a})
 }
 cpuThink(){
  const [q,p]=this.players,h=this.held[1],ai=this.cpu,l=this.level,d=Math.abs(p.x-q.x)
  if(--ai.wait>0)return
  ai.wait=[14,9,6][l]+Math.floor(Math.random()*6)
  h.left=h.right=h.guard=false
  if(p.down||p.hurt>3||p.move||p.queued.length)return
  if(q.move && d<235 && Math.random()<[.18,.45,.76][l]&&p.guard>16){h.guard=true;return}
  if(d>187&&!(d<365&&p.power>=100)){
   h[p.face>0?'right':'left']=true
   if(d>320&&Math.random()<.14)this.press(1,'jump')
   if(d>400&&Math.random()<.24){p.dash=8;p.dashDir=p.face}
  }else if(Math.random()<[.39,.63,.86][l]){
   if(p.power>=100&&Math.random()<.73)this.press(1,4)
   else if(Math.random()<[.26,.57,.84][l]){
    const input=p.f.moves[Math.floor(Math.random()*32)].input
    for(const k of input)this.press(1,k)
   }else this.press(1,Math.floor(Math.random()*4))
   ai.wait+=[23,11,3][l]
  }else{
   const retreat=Math.random()<.44
   if(retreat)h[p.face>0?'left':'right']=true
   else h.guard=true
  }
 }
 advance(p,q){
  const h=this.held[p.side]
  for(const t of ['tagTime','streakTime','hurt','blockstun','invincible','broken','down','slow','haste','seal','wallStun','noticeTime','stagger'])if(p[t]>0)p[t]--
  p.hitAge++
  if(!p.hurt)q.comboOpen=false
  if(p.streakTime<=0){p.streak=0;p.damage=0}
  if(this.tick-p.lastHit>16)p.trail=Math.max(p.hp,p.trail-10)
  if(!p.move&&!p.hurt&&!p.down)p.face=q.x>=p.x?1:-1
  p.queued=p.queued.filter(x=>x.expires>=this.tick)
  let a=p.move
  const link=a&&a.link&&a.t>=a.wind+4
  if(a&&a.t>=a.end+a.recover){p.move=null;p.chain=[];a=null}
  let free=!p.hurt&&!p.down&&!p.blockstun&&!p.stagger
  if(free&&p.queued.length&&(!a||link)){
   this.start(p,p.queued.shift().key);a=p.move
  }
  p.blocking=p.blockstun>0||!!(free&&h.guard&&!a&&!p.broken&&!p.y)
  if(!p.blocking&&!p.broken&&p.guard<100)p.guard=Math.min(100,p.guard+.44)
  p.walk=free&&!a&&!p.blocking?(+h.right)-(+h.left):0
  if(a){
   a.t++
   if(a.t<=a.wind){
    const t=a.t/a.wind,prev=(a.t-1)/a.wind
    const remaining=(q.x-p.x)*p.face-108
    // 拳脚在接近命中时加速，近身时收住步幅，避免整套招把对手推着走。
    p.x+=p.face*Math.min(Math.max(0,remaining),a.step*(t*t-prev*prev))
   }
  }else if(p.dash&&free&&!p.blocking){
   p.x+=p.dashDir*(11+p.dash*.7);p.dash--
  }else if(p.walk){
   p.x+=p.walk*p.f.pace*(p.slow?.56:p.haste?1.45:1)*(p.y?.65:p.walk===p.face?1:.8);p.walkPhase+=.23
  }
  p.x+=p.vx
  if(p.wallReady&&p.hurt&&(p.x<=minX||p.x>=maxX)&&Math.abs(p.vx)>5){
   const dir=p.x<=minX?1:-1
   p.wallReady=false;p.wallStun=12;p.vx=dir*9;p.vy=8;p.hurt=32
   p.y=Math.min(p.y,102);p.hitAge=0;p.hitPower=.95
   this.stop=Math.max(this.stop,6);signal(q,'WALL BOUNCE')
   this.emit({kind:'wall',p,x:clamp(p.x,minX,maxX),y:577-p.y-125,dir})
  }
  p.vx*=p.y?.94:.78
  if(p.y>0||p.vy>0){
   p.y+=p.vy;p.vy-=1.04
   if(p.y<=0){
    if(p.vy<-10)this.emit({kind:'land',p,hard:p.hurt>0})
    p.vy=0;p.y=0
    if(p.hurt){p.down=12;p.invincible=18;p.hurt=0;p.wallReady=false;q.comboOpen=false}
   }
  }
  p.x=clamp(p.x,minX,maxX)
 }
 contact(p,q){
  const a=p.move
  if(!a||a.t<a.next||a.t>=a.end||a.landed>=a.hits||q.invincible||q.down)return null
  const d=(q.x-p.x)*p.face
  if(d<0||d>a.reach||q.y-p.y>(a.pose==='low'?60:a.pose==='upper'?220:145)||p.y-q.y>170)return null
  a.landed++;a.next=a.t+4
  const height={low:55,high:195,upper:199,axe:158,kick:106,smash:124}[a.pose]||159
  a.contact={x:d-(q.blocking?43:22),y:p.y-q.y-height}
  return {p,q,a,counter:!!q.move&&q.move.t<q.move.wind,punish:!!q.move&&q.move.t>=q.move.end}
 }
 impact({p,q,a,counter,punish}){
  const last=a.landed===a.hits, heavy=last&&(a.finish||a.key>=2)
  const fin=a.finish&&!a.super&&last
  let block=q.blocking,crush=false
  if(block&&!a.super&&this.tick-q.guardAt<=3&&!q.blockstun){
   interrupt(p);p.stagger=17;p.vx=-p.face*6;p.invincible=0
   q.guardAt=-99;q.power=Math.min(100,q.power+(q.seal?0:14))
   signal(q,'PERFECT');this.stop=Math.max(this.stop,7)
   this.emit({kind:'parry',p:q,q:p,x:q.x-p.face*42,y:577-q.y-155,dir:-p.face})
   return
  }
  if(block){
   q.guard-=heavy?32:12
   if(fin){q.guard-=({2:46,10:100,19:28}[p.f.id]||0);if(p.f.id===24&&a.key===3)q.guard=0}
   if(q.guard<=0){
    q.guard=0;q.broken=73;block=q.blocking=false;q.blockstun=0;crush=true;setTag(q,'破防！')
   }
  }
  if(!p.comboOpen||block){p.streak=0;p.damage=0}
  const rate=block?.1:counter?1.22:punish?1.12:1
  const scale=Math.max(.56,1-Math.max(0,p.streak-2)*.07)
  const amount=Math.round(a.damage/a.hits*rate*(a.super?1:scale))+(fin&&!block?bonus(p,q,a):0)
  q.hp=Math.max(this.mode===2||block?1:0,q.hp-amount);q.lastHit=this.tick
  if(!q.hp&&q.f.id===31&&!q.revived){q.hp=1;q.revived=true;q.power=100;q.invincible=38;setTag(q,"凰火重生",78)}
  interrupt(q)
  const [freeze,force]=impactProfile(a,last,block,counter,!q.hp,crush)
  q.hitPower=force;q.hitAge=0;q.hitZone=zone(a);q.wallStun=0
  q.wallReady=!block&&heavy&&a.knock>=16
  if(!block){
   if(counter)signal(p,'COUNTER')
   if(punish)signal(p,'PUNISH')
   if(crush)signal(p,'GUARD BREAK')
   q.hurt=!last?11:a.link?21:a.lift?Math.max(18,Math.ceil(a.lift*2.1)):18
   q.vy=last?a.lift:0
   if(!last&&q.y>25)q.y=25
   if(!q.hp){q.vy=16;q.hurt=45}
   q.vx=p.face*(last?a.knock:1)
   if(counter||crush)q.hurt+=5
   p.comboOpen=true
   p.streak++;p.damage+=amount;p.streakTime=46;p.combo=p.streak;p.total=p.damage
  }else{
   q.blockstun=heavy?13:9;q.vx=p.face*(heavy?7:3)
  }
  if(!q.hp)q.vx=p.face*22
  if(!a.super&&!p.seal)p.power=Math.min(100,p.power+(block?4:heavy?14:8))
  if(!q.seal)q.power=Math.min(100,q.power+(block?6:10))
  this.stop=Math.max(this.stop,freeze)
  this.emit({kind:'hit',p,q,a,amount,block,heavy:heavy&&!block,last,counter,punish,crush,force,freeze,
   x:p.x+p.face*a.contact.x,y:577-p.y+a.contact.y})
 }
 step(){
  if(this.phase==='result')return
  if(this.stop>0){this.stop--;return}
  if(this.phase==='intro'){
   if(--this.delay===22)this.emit({kind:'fight'})
   if(!this.delay)this.phase='fight'
   return
  }
  if(this.phase==='end'){
   for(const p of this.players){
    if(!p.hp){
     p.x=clamp(p.x+p.vx,minX,maxX);p.vx*=.88;p.y=Math.max(0,p.y+p.vy);p.vy-=.9
     if(!p.y)p.down=100
    }
   }
   if(--this.delay===0){
    if(Math.max(...this.wins)>=2){this.phase='result';this.emit({kind:'result'})}
    else{this.round++;this.reset()}
   }
   return
  }
  this.tick++
  if(this.mode===0)this.cpuThink()
  const [p,q]=this.players
  this.advance(p,q);this.advance(q,p)
  const gap=87-Math.abs(p.x-q.x)
  if(gap>0&&Math.abs(p.y-q.y)<130){
   let left=p.x<=q.x?p:q,right=left===p?q:p
   left.x=clamp(left.x-gap/2,minX,maxX-87);right.x=left.x+87
  }
  // 先求双方本帧命中，再同时结算，允许相杀。
  const contacts=[this.contact(p,q),this.contact(q,p)]
  for(const hit of contacts)if(hit)this.impact(hit)
  if(this.mode===2){
   p.power=100
   if(this.tick-q.lastHit>85){q.hp=q.trail=q.f.life}
   if(this.tick-q.lastHit===120&&!p.move&&!p.walk&&!p.y&&Math.abs(p.x-q.x)>166){
    q.x=clamp(p.x+p.face*140,minX,maxX)
   }
  }else if(--this.time<=0||!p.hp||!q.hp){
   const delta=p.hp/p.f.life-q.hp/q.f.life
   this.winner=delta===0?-1:delta>0?0:1
   if(this.winner!==-1)this.wins[this.winner]++
   this.phase='end';this.delay=111;this.emit({kind:'ko',timeout:this.time<=0})
  }
 }
}
