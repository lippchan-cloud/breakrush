import {clamp} from './engine.js'
const palette=new Map()
const ink='#101123',black='#1c1c31',navy='#34334b',light='#fff7db'
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
function tone(col,x){
 const key=col+x
 if(palette.has(key))return palette.get(key)
 const result='#'+[1,3,5].map(i=>clamp(Math.round(parseInt(col.slice(i,i+2),16)*x),0,255).toString(16).padStart(2,'0')).join('')
 palette.set(key,result);return result
}
// 两段肢体的反向运动学。肘膝在接近伸直时仍保持确定的弯曲方向。
function joint([x,y],[u,v],l,sign){
 let h=Math.hypot(u-x,v-y)||1, bend=sign*Math.sqrt(Math.max(l*l-h*h*.25,8))/h
 return [(x+u)*.5-(v-y)*bend,(y+v)*.5+(u-x)*bend]
}
const target={
 jab:[122,-161],cross:[135,-149],hook:[119,-175],upper:[84,-235],palm:[143,-164],smash:[131,-105],
 kick:[148,-109],high:[134,-195],axe:[135,-130],spin:[153,-142],low:[157,-40]
}
const kicks=['kick','high','spin','axe','low']
function poseOf(a){
 if(a.super)return ['jab','cross','kick','hook','upper','high','palm'][Math.min(6,Math.max(0,Math.round((a.t-a.wind)/4)))]
 return a.pose
}
export function drawFighter(c,p,time,echo=false){
 const f=p.f,F=f.body==='f',B=f.body==='b',k=B?1.2:F?.84:1,cloth=f.cloth,aura=f.aura,skin=f.skin,
  hair=f.hair,shade=tone(cloth,.49),edge=tone(cloth,1.55),sShade=tone(skin,.64),hShade=tone(hair,.55)
 const stroke=(fill,w)=>{if(fill){c.fillStyle=fill;c.fill()}if(w){c.strokeStyle=ink;c.lineWidth=w;c.stroke()}}
 function poly(col,pts,w=0){
  c.beginPath();c.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
  c.closePath();stroke(col,w)
 }
 function oval(col,x,y,rx,ry,w=0){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);stroke(col,w)}
 function line(col,w,...pts){c.beginPath();c.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.lineWidth=w;c.strokeStyle=col;c.stroke()}
 function at(pos,rot,fn){c.save();c.translate(...pos);c.rotate(rot);fn();c.restore()}
 function limb(a,b,r,s,col,dark,mark,bulk=false){
  at(a,Math.atan2(b[1]-a[1],b[0]-a[0]),()=>{
   const len=Math.hypot(b[0]-a[0],b[1]-a[1]),x=len*.4,d=bulk?1.18:1
   poly(col,[-r*.55,0,0,-r,x,-r*d,len,-s,len+s*.5,0,len,s,len*.52,s*d,4,r,-r*.42,r*.6],2.8)
   poly(dark,[-r*.4,0,x,r*.42,len*.78,-s*.1,len,s*.86,len*.52,s*d,4,r])
   line('rgba(9,8,23,.38)',1.3,5,r*.27,x,r*.61,len*.76,r*.08)
   if(len>40){
    poly(dark,[x*.4,-r*.7,x*1.12,-r*.46,x*1.65,-r*.73,x,-r*.3])
    line('rgba(255,221,168,.55)',1.45,4,-r*.84,x,-r*d+1)
   }
   poly('rgba(255,246,214,.44)',[2,-r*.9,x,-r*d+1,len*.8,-s+1,x,-r*.58])
   if(mark){
    line(mark,3,x*.25,-r*.63,len*.64,-r*.58,len*.8,-s*.35)
    poly(ink,[len*.34,r*.8,len*.68,r*.05,len*.52,r*.8])
   }
   if(bulk)poly(dark,[len*.4,-r,len*.72,-r*.35,len*.5,-r*.4])
  })
 }
 const a=p.move, wave=Math.sin(time*(.072+f.speed*.004)+f.id),striding=p.walk&&!a&&!p.hurt&&!p.y&&!p.blocking,
  walking=striding?Math.sin(p.walkPhase)*p.walk*p.face:0
 let sit=p.blocking?18:p.dash?24:0,headTurn=0, lean=p.dash?34:10,offset=0
 let feet=[[-62+walking*32,-10-Math.max(0,walking)*22],[57-walking*32,-10-Math.max(0,-walking)*22]],
  hands=[[70+wave*3,-171+wave*4],[19,-145-wave*4]],swing=0,leg=false,pose='',strike=0,prep=0
 if(!a&&!p.hurt&&!p.blocking&&!striding&&!p.y){
  const st=f.id%5
  if(st===1){hands=[[79,-158+wave*5],[22,-166-wave*4]];sit=6}
  if(st===2){hands=[[53,-185+wave*3],[15,-173-wave*3]];lean=16}
  if(st===3){hands=[[73,-131+wave*5],[-5,-119-wave*4]];sit=11;lean=2}
  if(st===4){hands=[[67,-184+wave*3],[26,-129-wave*5]];feet[0][0]=-73;lean=2}
  lean+=wave*3.5
 }
 if(p.y>0){feet=[[-58,-56],[56,-76]];hands=[[67,-185],[5,-168]];lean=16}
 if(p.blocking){hands=[[44,-184],[30,-174]];lean=6;headTurn=.23}
 if(p.stagger){hands=[[67,-98],[-10,-94]];lean=29;sit=18;headTurn=.36}
 if(p.dash){hands=[[-57,-112],[-38,-75]];feet=[[-86,-10],[36,-10]]}
 if(a){
  pose=poseOf(a);leg=kicks.includes(pose);swing=['jab','kick','low','palm'].includes(pose)?0:1
  const since=a.t-a.wind,after=since-(a.hits-1)*4
  prep=since<0?Math.sin(Math.PI*a.t/a.wind):0
  strike=since<0?Math.pow(a.t/a.wind,3):after<=0?1-.43*Math.sin(Math.PI*(since%4)/4):1-clamp((after-3)/Math.max(6,a.recover*.65),0,1)
  const aim=target[pose].slice()
  if(a.contact){
   // 在攻击判定的接触帧把手套或鞋面约束在对手表面。
   aim[0]=clamp(a.contact.x,leg?74:60,aim[0]+22)
   aim[1]=clamp(a.contact.y,aim[1]-32,aim[1]+35)
  }
  if(leg){
   lean-=strike*(pose==='low'?42:34);sit+=strike*(pose==='low'?45:5)
   feet[swing]=mix(mix(feet[swing],[35,-90],prep),aim,strike)
   if(pose==='axe')feet[swing][1]-=Math.sin(Math.PI*strike)*100
   if(pose==='spin'){
    const arc=Math.sin(Math.PI*strike)
    feet[swing][0]-=arc*(a.t<a.wind?104:17)
    feet[swing][1]-=arc*(a.t<a.wind?82:32)
    offset+=strike*13
   }
   hands=[mix(hands[0],[20,-153],strike),mix(hands[1],[-90,-112],strike)]
   feet[1-swing]=mix(feet[1-swing],[-25,-10],strike)
  }else{
   lean+=strike*(pose==='upper'?18:31)-prep*19;offset+=strike*14
   sit+=prep*(pose==='upper'?37:10)+(pose==='smash'?20*strike:0)
   hands[swing]=mix(mix(hands[swing],[-24,-130],prep),aim,strike)
   hands[1-swing]=mix(hands[1],[6,-123],strike)
   feet[0][0]-=22*strike;feet[1][0]+=13*strike
  }
 }
 if(p.hurt&&!p.down){
  const recoil=clamp(p.hurt/9,0,1)*Math.min(1.15,.37+p.hitPower*.76)
  const snap=recoil*Math.exp(-p.hitAge*.19)
  offset=-8*snap;headTurn=-.36*recoil;lean=-15*recoil
  hands=[[55,-122],[-43,-103]];sit=9*recoil
  if(p.hitZone==='head'){
   lean-=22*snap;headTurn-=.43*snap;hands[0]=[44,-155]
  }else if(p.hitZone==='low'){
   feet[1]=[43,-12-65*recoil];lean+=33*recoil;sit+=23*recoil
   hands[1]=[-56,-157]
  }else{
   lean=19*recoil;offset-=20*recoil;sit+=16*snap;headTurn=.48*recoil
   hands=[[45,-90],[-3,-101]]
  }
  if(p.y){
   const spin=clamp(p.vy/18,-1,1)
   feet=[[-16,-15-23*spin],[64,-46+24*spin]];lean=-38
   hands=[[48,-110+27*spin],[-88,-144+38*spin]]
  }
  if(p.wallStun){lean=-12;hands=[[35,-175],[18,-125]];headTurn=-.42}
 }
 const hip=[offset,-105+wave*2.5+sit],chest=[offset+lean,-170+wave*3.8+sit+Math.abs(lean)*.23],
  neck=[chest[0]+lean*.21,chest[1]-20]
 const shoulders=[[chest[0]+17*k,chest[1]+4],[chest[0]-18*k,chest[1]+5]]
 const pant=[1,4,6,10,11,13,15,20,21,24,28,29,30].includes(f.id)?shade:black
 function boot(pos,i){
  const extended=leg&&i===swing?strike:0
  at(pos,extended*(-1.14)+(p.y?.27:0),()=>{
   poly(ink,[-13,-15,10,-15,13,-6,30,2,31,9,19,11,-14,10],2)
   poly(navy,[-11,-13,7,-13,13,-3,24,2,5,4,-11,0])
   poly(cloth,[-10,-12,8,-13,11,-8,-10,-6])
   line(aura,2.6,-12,6,14,7,29,5);line(light,1.6,4,-5,13,-6,6,-2,18,-3)
  })
 }
 function drawLeg(i){
  const pivot=[hip[0]+(i?10:-10),hip[1]], foot=feet[i],
    knee=joint(pivot,foot,60,-1)
  if(i===0&&!leg)knee[0]-=24
  if(leg&&i===swing)knee[1]-=Math.sin(strike*Math.PI)*24
  limb(pivot,knee,22*k,16*k,pant,tone(pant,.56),cloth,!F)
  limb(knee,foot,16*k,11*k,pant,tone(pant,.54),aura,!F)
  at(knee,0,()=>{
   poly(tone(pant,1.35),[-12,-7,10,-10,16,-3,12,9,-8,4])
   line(ink,2.3,-11,-6,8,-2,16,-5)
  })
  boot(foot,i)
 }
 function glove(hand,elbow,hit){
  at(hand,Math.atan2(hand[1]-elbow[1],hand[0]-elbow[0]),()=>{
   c.scale(k,k)
   poly(black,[-17,-9,-6,-15,8,-15,15,-8,14,9,6,14,-12,11],2.6)
   poly(navy,[-14,-7,-4,-13,8,-13,12,-7,6,1,-13,2])
   poly(cloth,[-16,-10,-8,-12,-6,10,-15,10])
   line(aura,2.5,-13,-8,-5,-12,7,-11)
   for(let i=0;i<3;i++)line(ink,1.7,6,-5+i*5,14,-6+i*5)
   oval(hit?light:navy,0,8,7,5,1.5)
  })
 }
 function drawArm(i){
  const s=shoulders[i],hand=hands[i],elbow=joint(s,hand,44,1)
  const sleeved=[1,3,4,6,7,8,10,11,12,13,17,20,21,22,23,25,27,28,29,30,31].includes(f.id)
  const arm=sleeved?cloth:skin,dark=sleeved?shade:sShade
  limb(s,elbow,16*k,11*k,arm,dark,sleeved?aura:null,true)
  oval(arm,s[0],s[1],17*k,16*k,2.2)
  poly(dark,[s[0]-14*k,s[1],s[0],s[1]+7,s[0]+13*k,s[1]+5,s[0]+5,s[1]+15,s[0]-10*k,s[1]+11])
  line('rgba(255,242,195,.78)',1.7,s[0]-13*k,s[1]-6,s[0]-5*k,s[1]-13,s[0]+6*k,s[1]-12)
  if(!sleeved){
   const b=mix(s,elbow,.46)
   line(dark,1.45,b[0]-9,b[1]+5,b[0]-3,b[1]+8,b[0]+6,b[1]+4)
  }else{
   poly(shade,[s[0]-16*k,s[1]-5,s[0]-8*k,s[1]-12,s[0]+12*k,s[1]-8,s[0]+16*k,s[1]+3,s[0],s[1]+10,s[0]-14*k,s[1]+5],1.3)
   line(aura,2,s[0]-12*k,s[1]-4,s[0],s[1]+4,s[0]+10*k,s[1])
  }
  limb(elbow,hand,13*k,8*k,sleeved?shade:skin,sleeved?ink:sShade,null)
  limb(mix(elbow,hand,.43),hand,11*k,9*k,sleeved?black:'#e4dbc9',sleeved?navy:'#918b98',aura)
  for(let j=0;j<3;j++){
   const z=mix(elbow,hand,.49+j*.11)
   at(z,Math.atan2(hand[1]-elbow[1],hand[0]-elbow[0]),()=>line(sleeved?navy:'#787581',1.25,1,-8*k,-1,7*k))
  }
  glove(hand,elbow,a&&i===swing&&strike>.9&&!leg)
 }
 function torso(){
  at(hip,Math.atan2(chest[0]-hip[0],hip[1]-chest[1]),()=>{
   const h=Math.hypot(chest[0]-hip[0],hip[1]-chest[1])
   c.scale(k,h/64)
   poly(shade,[-21,-21,-48,12,-32,9,-57,23,-15,18,5,-9],2)
   poly(cloth,[-28,5,-21,-20,-35,-55,-29,-72,-10,-83,22,-74,36,-59,28,-32,23,-18,31,5],3)
   poly(shade,[-28,3,-21,-19,-33,-53,-18,-64,-10,-42,4,-30,-10,-18,7,-3])
   poly(edge,[-27,-65,-21,-78,0,-81,24,-72,29,-61,14,-66,-7,-67])
   const open=[0,2,5,8,16,17,19,21,24,26,29].includes(f.id)
   poly(open?skin:black,[-8,-70,18,-71,28,-57,18,-32,15,-8,3,-8,6,-37],2)
   if(open){
    poly(sShade,[-6,-64,12,-55,25,-59,21,-52,12,-50,5,-52,9,-42,18,-45,17,-41,7,-37,11,-11,4,-11,3,-39])
    line(sShade,2,4,-30,17,-33,11,-30,12,-14)
   }
   poly(shade,[-25,-85,-5,-81,6,-38,-7,-51,-1,-52,-21,-65],2)
   line(aura,2.8,-22,-82,-7,-78,4,-45)
   poly(shade,[29,-82,17,-72,23,-61,32,-72],2)
   poly(ink,[-25,-16,21,-12,26,-4,-25,-5],1.6)
   line(aura,2.7,-24,-11,23,-8)
   poly(light,[9,-14,17,-14,16,-5,9,-6],1.5)
   if(f.id===1||f.id===20||f.id===25){
    poly(shade,[-18,-15,-16,18,-53,34,-93,18+wave*7,-70,19,-48,12],2)
    line(aura,2,-78,21+wave*4,-54,30,-24,18)
   }
   if(f.id===0||f.id===5){
    poly(shade,[-27,-42,-46,-63,-37,-66,-48,-73,-9,-82,-4,-71],2)
    line(aura,2,-38,-69,-16,-75,-9,-69)
   }
   if(f.id===29)for(let i=-3;i<=3;i++)oval('#723622',9+i*6,-45-i*i*3.5,4.5,5,1)
  })
 }
 function head(){
  at(neck,headTurn+lean*.003,()=>{
   c.scale(F?.94:B?1.1:1,1)
   if(['tail','braid','twin','long','mane','sage','curl'].includes(f.cut)){
    const flutter=wave*6-strike*21-(p.dash?14:0)
    for(let n=0;n<3;n++){
     const w=35+13*n
     poly(n===1?hair:hShade,[-5,-39,-27,-43,-w-8,-23+flutter,-w-20,28+flutter-n*5,-w-7,18+flutter,-w-8,39+flutter,-20,3,4,-21],2)
    }
    if(f.cut==='tail'||f.cut==='braid')oval(cloth,-21,-39,7,7,2)
    for(let j=0;j<4;j++){
     const b=flutter+j*3
     c.beginPath();c.moveTo(-15,-37+j*2);c.quadraticCurveTo(-34-j*6,-69+j*11,-63-j*5,3+b)
     c.quadraticCurveTo(-65-j*5,14+b,-76-j*3,19+b)
     c.quadraticCurveTo(-49-j*5,13+b,-45-j*4,-12+b)
     c.quadraticCurveTo(-36,-28,-25,-21);stroke(j%2?hair:hShade,1.2)
    }
   }
   poly(sShade,[-14,-18,9,-11,11,5,0,16,-16,4],2)
   poly(skin,[-17,-27,0,-38,19,-32,20,-18,25,-11,21,-9,18,2,8,4,-9,-6,-17,-8],2.5)
   poly(sShade,[-14,-28,11,-29,6,-16,1,-12,5,-5,13,2,0,-2,-14,-7])
   oval(skin,-8,-13,4,6,1.5)
   poly('#fff', [5,-19,18,-16,14,-13,9,-14],1)
   oval(ink,15,-16,1.6,2.4);line(ink,2.5,4,-21,17,-17,20,-19)
   line(ink,1.4,12,-5,19,-5)
   if(f.cut==='bot'||f.cut==='lucha'){
    poly(f.cut==='bot'?cloth:light,[-19,-9,-22,-33,-7,-45,13,-42,22,-33,23,-10,16,3,4,2,-7,-7],2.5)
    poly(ink,[-9,-28,22,-18,17,-12,5,-13,-1,-20])
    line(aura,3,5,-20,18,-17);poly(shade,[0,-10,17,-9,10,0])
   }else if(f.cut==='bald')oval(skin,-1,-29,19,14,2)
   else if(f.cut==='hood'){
    poly(cloth,[-25,2,-26,-31,-12,-50,6,-50,25,-32,3,-23,-9,0],2)
    poly(shade,[-24,-20,-8,-41,23,-31,4,-24,-14,1])
   }else if(['tail','long','twin','braid','curl'].includes(f.cut)){
    const gold=f.id===31?'#ffca49':hair
    c.beginPath();c.moveTo(-18,-3);c.bezierCurveTo(-34,-34,-14,-58,15,-43)
    c.quadraticCurveTo(30,-39,29,-11);c.lineTo(16,-32);c.quadraticCurveTo(12,-26,-1,-18);c.lineTo(-5,-25)
    c.quadraticCurveTo(-11,-6,1,10);c.lineTo(-11,-2);c.lineTo(-15,-22);c.closePath();stroke(hair,2.1)
    poly(hShade,[-22,-18,-18,-36,-4,-42,-9,-32,-1,-39,-13,-17,-13,-24,-17,-12])
    line(tone(hair,1.5),2,-16,-36,-9,-41,4,-42,17,-38)
    line(hShade,1.5,11,-38,6,-29,-5,-19)
    if(f.id===31)poly(gold,[0,-24,6,-35,15,-27,19,-33,23,-29,14,-23],1)
    if(f.cut==='tail'){
     oval(hair,-19,-43,10,8,2)
     line(cloth,4,-17,-47,-14,-39,-22,-33)
    }
   }else if(f.cut==='bob'){
    poly(hair,[-26,0,-25,-29,-15,-42,6,-46,19,-37,23,-20,13,-25,2,-23,-5,-28,-5,-8,-10,3],2)
    line(tone(hair,1.5),3,-20,-27,-10,-35,9,-35)
   }else if(f.cut==='flat'||f.cut==='hawk'){
    poly(hair,[-17,-17,-24,-44,-13,-50,21,-48,22,-31,0,-32,-8,-19],2)
    line(hShade,4,-15,-29,-18,-43,12,-44)
   }else{
    poly(hair,[-13,-6,-27,-13,-21,-16,-32,-28,-20,-27,-28,-42,-9,-36,-14,-53,3,-41,8,-54,13,-39,28,-45,20,-34,29,-32,19,-22,16,-30,8,-21,9,-32,-5,-17,-5,-25],2.4)
    poly(hair,[-16,-21,-36,-19,-23,-32,-38,-41,-15,-39,-23,-48,0,-38],1.5)
    poly(hShade,[-19,-22,-9,-25,-13,-35,6,-31,-6,-17,-5,-26,-14,-10])
    line(tone(hair,1.6),2,-16,-36,-5,-33,-8,-39,8,-34)
   }
   if(['sage','knot','bun','twin','curl'].includes(f.cut))oval(hair,-14,-41,11,11,2)
   if(f.cut==='horn')poly('#fbce80',[-3,-33,-9,-58,5,-41],2)
   if(f.cut==='cap')poly(cloth,[-19,-24,-26,-42,-6,-51,22,-46,18,-30,31,-24,10,-24],2)
   if(['flat','hawk','bald','knot','sage'].includes(f.cut)&&![22,27,29].includes(f.id))
    poly(f.cut==='sage'?hair:f.id===2?black:hair,[-9,-11,8,-3,18,-3,21,8,11,f.cut==='sage'?37:10,-1,3],1.6)
   if(f.id===0){line('#9f4441',1.3,-2,-8,9,-13);line('#9f4441',1,3,-7,8,-10)}
   if(f.cut==='mask'||f.cut==='hood')poly(black,[-11,-13,6,-12,23,-14,21,0,8,6,-10,0],2)
   if(f.cut==='band'||f.cut==='braid'||f.id===31){
    poly(cloth,[-21,-30,19,-25,18,-20,-22,-23],1.4)
    poly(cloth,[-18,-25,-42,-33,-78,-25+wave*8,-55,-26,-39,-24,-17,-22],1.5)
   }
   if(f.cut==='glass'||f.id===12||f.id===27)poly(f.id===17?'#ffab1b':ink,[-9,-20,21,-20,19,-12,9,-11,4,-18],1.5)
   if(f.id===1||f.cut==='mask'||f.cut==='hood'||f.id===20){
    poly(cloth,[-15,-7,19,4,22,10,3,19,-26,4,-55,15,-97,2+wave*9,-58,6,-32,-5],2)
    line(aura,2,-75,7+wave*4,-48,11,-28,2,2,14,17,9)
   }
  })
 }
 c.save();c.lineJoin=c.lineCap='round'
 c.translate(p.x,577-p.y);c.scale(p.face,1)
 if(p.down){
  // 绕身体中心翻倒，让重心落在脚下的地面上。
  const getUp=p.hp?clamp((p.down-1)/8,0,1):1
  c.translate(-5,-107+getUp*73);c.rotate(-Math.PI*.49*getUp);c.translate(0,108)
 }else if(p.hurt&&p.y){
  c.translate(0,-100);c.rotate(p.wallStun?-.16:-.28-.55*clamp(-p.vy/14,0,1));c.translate(0,100)
 }
 c.scale(B?1.08:1.02,B?1.09:F?1:1.04)
 if(echo)c.globalAlpha*=.32
 drawLeg(0);drawLeg(1);drawArm(0);torso();head();drawArm(1)
 c.restore()
}
