import {roster,keys,p2keys,verbs} from './roster.js'
import {Match,modes,levels,frame} from './engine.js'
import {arena,menuFX,loadPortraits,changeStage,stageTitles,impactLevel,cycleImpact} from './view.js'
import {unlock,sound,muted,toggle,soundtrack} from './sound.js'
const $=id=>document.getElementById(id)
const icon=id=>'<svg><use href="#'+id+'"/></svg>'
const button=(action,content,cls='soft')=>'<button class="'+cls+'" data-action="'+action+'">'+content+'</button>'
const hint=(...keys)=>keys.map(k=>'<kbd>'+k+'</kbd>').join('')
const touch=navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches
document.documentElement.classList.toggle('mobile',touch)
const stage=arena($('screen')),menu=menuFX($('embers'))
let venue=0,side=0,mode=0,level=1,chosen=[0,1],match=null,modal='',previous='',page=0,bookSide=0,noticeTimer
const gridOrder=[0,2,3,4,5,6,7,1,...Array.from({length:24},(_,i)=>i+8)]
const tiles=gridOrder.map(id=>{
 const f=roster[id],tile=document.createElement('button')
 tile.className='tile';tile.title=f.name;tile.setAttribute('aria-label',f.name);tile.style.setProperty('--color',f.aura)
 tile.innerHTML='<div><img alt="" draggable="false" src="'+f.thumb+'" class="'+(id<2?'tall':'')+(id===1?' ice':'')+'"></div>'
 tile.onclick=()=>pick(id)
 $('roster').append(tile)
 return tile
})
const label=i=>i===0?'1P':['CPU','2P','木桩'][mode]
function pick(id){
 chosen[side]=id;sound({kind:'pick'});drawMenu()
}
function drawMenu(){
 $('mode').innerHTML=icon(mode===0?'fight':mode===1?'pad':'star')+modes[mode]
 $('side').innerHTML='选边 <b style="color:'+(side?'var(--blue)':'var(--orange)')+'">'+label(side)+'</b>'+icon('arrow')
 $('level').innerHTML=mode===0?'难度 · '+levels[level]+icon('arrow'):mode===1?'双人键位 '+icon('pad'):'练习说明 '+icon('list')
 const start=document.querySelector('.center .start span')
 start.textContent=mode===2?'进入训练':'开始对战'
 tiles.forEach((el,k)=>{
  const id=gridOrder[k]
  el.classList.toggle('a',id===chosen[0]);el.classList.toggle('b',id===chosen[1])
  el.querySelectorAll('b').forEach(b=>b.remove())
  for(let i=0;i<2;i++)if(id===chosen[i]){
   let tag=document.createElement('b');tag.textContent=label(i);tag.className=i?'cpu':'';el.append(tag)
  }
  el.setAttribute('aria-pressed',chosen[side]===id)
 })
 chosen.forEach((id,i)=>{
  const f=roster[id],hero=$('hero'+i)
  if(hero.getAttribute('src')!==f.art){
   hero.src=f.art;hero.className=(id>1?'square ':'')+(id===1?'reverse ':'')
   void hero.offsetWidth;hero.classList.add('pop')
  }
  $('info'+i).innerHTML=button('side'+i,'<b>'+label(i)+'</b><strong>'+f.name+'</strong>','name'+(f.name.length>2?' long':''))+
   '<p>'+icon(i?'star':'fire')+f.style+'</p>'+button('moves'+i,icon('list')+'招式表','book')
 })
 updateNav()
}
function updateNav(){
 document.querySelectorAll('[data-action=sound]').forEach(b=>{b.innerHTML=icon(muted?'mute':'sound');b.title=muted?'打开声音':'关闭声音'})
 document.querySelectorAll('[data-action=full]').forEach(b=>b.innerHTML=icon(document.fullscreenElement?'exit':'full'))
}
function show(msg){$('notice').textContent=msg;$('notice').hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').hidden=true,2200)}
function start(){
 close();$('select').hidden=true;$('battle').hidden=false
 $('battleGuide').innerHTML=mode===1?'<span>1P　WASD　J K U I　L 爆气</span><span>2P　↑ ← ↓ →　1 2 4 5　3 爆气</span>':
 [['A D','移动'],['W','跳跃'],['S','防御'],['J K','轻拳腿'],['U I','重拳腿'],['L','爆气'],['Esc','暂停']].map(([k,v])=>'<span>'+hint(...k.split(' '))+v+'</span>').join('')
 loadPortraits(chosen);changeStage(venue)
 match=new Match([...chosen],mode,level,battleEvent)
 $('mobileTip').innerHTML=mode===2?'轻拳 → 轻拳 → 重拳　·　试试连招':'双击方向冲刺　·　按住防御挡招'
 sound({kind:'start'});soundtrack(true);stage.render(match,0)
 if(touch&&mode===1)show('本地双人需连接键盘')
}
function open(kind,title,content,cls=''){
 modal=kind;match?.clear();releaseAll();soundtrack(false)
 $('overlay').hidden=false
 $('dialog').className=cls
 $('dialog').innerHTML=(kind==='result'?'':button('close',icon('close'),'close'))+'<h2>'+title+'</h2>'+content
 $('dialog').scrollTop=0;updateNav()
}
function close(){
 modal='';$('overlay').hidden=true;previous='';soundtrack(!!match);$('dialog').innerHTML=''
}
function pause(){
 open('pause','对局暂停','<div class="stack">'+button('resume','继续对战','start')+button('moves','招式表')+button('help','操作说明')+button('stage','场地 · '+stageTitles[venue]+'　›')+
 button('intensity','镜头与震动 · '+['关闭','柔和','强烈'][impactLevel]+'　›')+
 button('restart',mode===2?'重置训练':'重新开局')+button('home','返回选人')+'</div><nav>'+button('sound','','')+button('full','','')+'</nav>','panel')
}
function help(){
 if(modal!=='help')previous=modal
 const rows=[['移动','A D','← →'],['跳跃 / 防御','W S','↑ ↓'],['轻拳 / 轻腿','J K','1 2'],['重拳 / 重腿','U I','4 5'],['满气爆发','L','3']]
 open('help','操作说明','<div class="help"><div class="map"><b>动作</b><b>1P</b><b>2P</b>'+
 rows.map(r=>'<span>'+r[0]+'</span>'+r.slice(1).map(k=>'<div>'+hint(...k.split(' '))+'</div>').join('')).join('')+'</div>'+
 '<p><b>三键连招</b>　轻拳或轻腿起手，再接任意两次拳腿。比如 '+hint('J','J','U')+'。可以提前按，挨打会中断。每名斗士有 32 套组合技。</p>'+
 '<p><b>抢身位</b>　连按两次同一方向冲刺。按住防御减伤，防御条耗尽会破防。攒满下方气槽后，靠近对手按爆气释放必杀。</p>'+
 '<p><b>拆招</b>　在命中前 3 帧内按防御可弹开普通攻击。打断起手触发反击，抓住收招空当可打出惩罚。强力击飞可让对手撞墙反弹。</p>'+
 '<p><b>对战</b>　每回合 60 秒，先赢两回合获胜。时间到按剩余体力比例判定。双人共用键盘，2P 支持数字行和小键盘。</p>'+
 '<p><b>标准手柄</b>　方向键或左摇杆移动。X / A 为轻拳腿，Y / B 为重拳腿，LB 防御，RB 爆气，Start 暂停。可连接两只手柄。</p>'+
 '<p><b>训练场</b>　气槽常满，对手自动回血。打开招式表可点招式演示。暂停时可以更换场地。手机推荐横屏，可滑动方向键，另一只手同时出拳。</p>'+
 '<p><b>选人</b>　点选边或两侧名字切换选手。电脑按 Tab 换边，M 换模式，B 看招式，Esc 暂停或返回。</p></div>')
}
function moves(i=0,n=0){
 if(modal!=='moves')previous=modal
 page=n;bookSide=i
 const f=roster[chosen[i]],k=i&&mode===1?p2keys:keys,canTry=match&&mode===2&&!i
 const entries=f.moves.slice(n*8,n*8+8).map(a=>{
  const count=a.hits+(f.id===14&&a.input[2]===0||f.id===18&&a.hits>1||f.id===28?1:0)
  const desc=a.name+' <small>'+count+' 段收招 · '+(f.id===26&&a.input[2]%2===0?'浮空':f.id===24&&a.input[2]===3||f.id===7&&a.input[2]===1?'击倒':a.lift>=14?'浮空':a.knock>=18?'击飞':a.pose==='low'?'下扫':'追击')+'</small>'
  const inner='<div>'+desc+'</div><span>'+hint(...a.input.map(j=>k[j]))+'</span>'+(canTry?'<b>演示</b>':'')
  return canTry?button('try'+a.id,inner,'entry'):'<div class="entry">'+inner+'</div>'
 }).join('')
 open('moves',f.name+' · 招式表','<div class="stats">'+[['力量',f.power],['速度',f.speed],['体力',f.hp]].map(([s,v])=>'<span>'+s+' <b>'+v+'</b></span>').join('')+button('switchBook','切换至 '+label(1-i),'switcher')+'</div>'+
 '<p class="trait">'+f.trait+'</p><div class="entries">'+entries+'</div><div class="pages">'+button('before','上一页')+'<span>'+(n*8+1)+' – '+(n+1)*8+' / 32</span>'+button('after','下一页')+'</div><p class="note">'+
 k.slice(0,4).map((x,j)=>x+' '+verbs[j]).join('　')+(canTry?'　·　点按演示':'')+'</p>','booklet')
}
function result(){
 const w=match.winner
 open('result',w===0?'胜利':mode===1?'胜利':'败北','<div class="result-name">'+label(w)+' · '+roster[chosen[w]].name+'</div><p class="score">'+match.wins.join('　:　')+'</p><div class="stack">'+button('restart','再战一局','start')+button('home','重选斗士')+'</div>','panel')
}
function act(a){
 unlock()
 if(a==='sound'){toggle();updateNav();return}
 if(a==='full'){
  if(window.webkit?.messageHandlers?.fullscreen){window.webkit.messageHandlers.fullscreen.postMessage('toggle');return}
  if(window.chrome?.webview){window.chrome.webview.postMessage('fullscreen');return}
  if(document.fullscreenElement)document.exitFullscreen()
  else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>show('当前浏览器未允许全屏'))
  else show('浏览器不支持全屏，可横屏游玩')
  return
 }
 sound({kind:'pick'})
 if(a==='close'){if(modal==='result')return;if(previous==='pause')pause();else close();return}
 if(a==='resume'){close();return}
 if(a==='home'){match=null;close();$('select').hidden=false;$('battle').hidden=true;drawMenu();return}
 if(a==='start'||a==='restart'){start();return}
 if(a==='help')return help()
 if(a==='pause')return pause()
 if(a==='intensity'){cycleImpact();pause();return}
 if(a==='stage'){
  venue=(venue+1)%stageTitles.length;changeStage(venue);pause()
  return
 }
 if(a.startsWith('moves'))return moves(a.length===6?+a[5]:match?0:side)
 if(a==='switchBook')return moves(1-bookSide)
 if(a==='before'||a==='after')return moves(bookSide,(page+(a==='before'?3:1))%4)
 if(a.startsWith('try')){
  close();match.reset();$('mobileTip').textContent='招式演示';const move=match.players[0].f.moves[+a.slice(3)]
  for(const k of move.input)match.press(0,k)
  return
 }
 if(a==='level'&&mode!==0)return help()
 if(a==='level')level=(level+1)%3
 if(a==='mode'||a==='prev')mode=(mode+(a==='mode'?1:2))%3
 if(a.startsWith('side'))side=a.length===5?+a[4]:1-side
 if(a==='random')return pick((chosen[side]+1+Math.floor(Math.random()*31))%32)
 drawMenu()
}
document.addEventListener('fullscreenchange',updateNav)
document.addEventListener('pointerdown',unlock,{passive:true})
document.addEventListener('click',e=>{
 const el=e.target.closest('button[data-action]')
 if(el){el.blur();act(el.dataset.action)}
 else if(e.target===$('overlay'))act('close')
})
const mapping={KeyA:'left',KeyD:'right',KeyW:'jump',KeyS:'guard',KeyJ:0,KeyK:1,KeyU:2,KeyI:3,KeyL:4}
const mapping2={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'jump',ArrowDown:'guard'}
p2keys.forEach((k,i)=>{mapping2['Digit'+k]=mapping2['Numpad'+k]=i})
function handle(e,down){
 const k=e.code
 if(e.metaKey||e.ctrlKey||e.altKey)return
 if(down)unlock()
 if(modal){
  if(!down||e.repeat)return
  if(k==='Escape'){act('close');return}
  if(modal==='moves'&&k.startsWith('Arrow'))act(k==='ArrowLeft'||k==='ArrowUp'?'before':'after')
  if(k==='Enter'&&!e.target.closest('button'))act(modal==='result'?'restart':'close')
  return
 }
 if(match){
  if(['Escape','KeyP','KeyB'].includes(k)&&down&&!e.repeat){act(k==='KeyB'?'moves':'pause');return}
  let i=k in mapping?0:1,cmd=i?mapping2[k]:mapping[k]
  if(cmd===undefined||i&&mode!==1)return
  e.preventDefault()
  if(!e.repeat)match.press(i,cmd,down)
 }else if(down){
  const shift={KeyW:-8,KeyA:-1,KeyS:8,KeyD:1,ArrowUp:-8,ArrowDown:8,ArrowLeft:-1,ArrowRight:1}[k]
  if(shift){e.preventDefault();pick(gridOrder[(gridOrder.indexOf(chosen[side])+shift+32)%32]);return}
  const action={Tab:'side',KeyR:'random',KeyM:'mode',Enter:'start',KeyB:'moves',Space:'start'}[k]
  if(action&&!e.repeat){e.preventDefault();act(action)}
 }
}
window.addEventListener('keydown',e=>handle(e,true))
window.addEventListener('keyup',e=>handle(e,false))
const pointers=new Map()
function release(id){
 const b=pointers.get(id)
 if(!b)return
 pointers.delete(id)
 if(!Array.from(pointers.values()).includes(b)){
  b.classList.remove('held')
  if(match&&!modal)match.press(0,b.dataset.key,false)
 }
}
function releaseAll(){for(let id of [...pointers.keys()])release(id)}
function touchKey(e,b){
 release(e.pointerId)
 if(b&&match&&!modal){
  pointers.set(e.pointerId,b);b.classList.add('held')
  let k=b.dataset.key
  match.press(0,isNaN(+k)?k:+k)
 }
}
$('touch').addEventListener('pointerdown',e=>{
 const b=e.target.closest('[data-key]')
 if(!b)return
 e.preventDefault();unlock();$('touch').setPointerCapture(e.pointerId);touchKey(e,b)
})
$('touch').addEventListener('pointermove',e=>{
 const b=pointers.get(e.pointerId)
 if(!b||!b.closest('.dpad'))return
 const next=document.elementFromPoint(e.clientX,e.clientY)?.closest('.dpad button')
 if(next&&next!==b)touchKey(e,next)
})
for(const type of ['pointerup','pointercancel','lostpointercapture'])$('touch').addEventListener(type,e=>release(e.pointerId))
window.addEventListener('blur',()=>{if(match&&!modal)pause()})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&match&&!modal)pause()})
const padStates=[new Set(),new Set()]
let pads=[]
function battleEvent(e){
 stage.event(e)
 if(!impactLevel||!['hit','parry','wall'].includes(e.kind))return
 for(let i=0;i<pads.length;i++){
  if(i===1&&mode!==1)continue
  const motor=pads[i]?.vibrationActuator
  if(!motor?.playEffect)continue
  const strength=Math.min(1,(e.force??.86)*impactLevel*.47*(e.p.side===i?.78:1))
  try{motor.playEffect('dual-rumble',{duration:Math.round(36+strength*78),strongMagnitude:strength,weakMagnitude:Math.min(1,strength+.16)}).catch(()=>{})}catch{}
 }
}
function pollPads(){
 if(!navigator.getGamepads)return
 try{pads=Array.from(navigator.getGamepads()).filter(p=>p?.mapping==='standard').slice(0,2)}catch{return}
 for(let i=0;i<2;i++){
  const pad=pads[i],held=padStates[i]
  if(!pad&&!held.size)continue
  const down=n=>pad?.buttons[n]?.pressed
  const input=[['left',down(14)||pad?.axes[0]<-.52],['right',down(15)||pad?.axes[0]>.52],
   ['jump',down(12)||pad?.axes[1]<-.64],['guard',down(4)||down(13)||pad?.axes[1]>.64],
   [0,down(2)],[1,down(0)],[2,down(3)],[3,down(1)],[4,down(5)],['menu',down(9)]]
  for(const [key,state] of input){
   if(!!state===held.has(key))continue
   if(state)held.add(key);else held.delete(key)
   if(!state){if(match&&!modal&&typeof key==='string'&&key!=='menu')match.press(i,key,false);continue}
   if(key==='menu'){act(modal==='result'?'restart':modal?'close':match?'pause':'start');continue}
   if(modal){
    if(key===3)act('close')
    if(key===1)act(modal==='result'?'restart':'close')
   }else if(match){
    if(!i||mode===1)match.press(i,key)
   }else{
    const shift={left:-1,right:1,jump:-8,guard:8}[key]
    if(shift){side=i||side;pick(gridOrder[(gridOrder.indexOf(chosen[side])+shift+32)%32])}
    else act(['side','start','mode','random','moves'][key])
   }
  }
 }
}
let last=0,acc=0,lastMenu=-100
function loop(t){
 if(!document.hidden)pollPads()
 const dt=Math.min(90,t-last);last=t
 if(!match){if(t-lastMenu>33){menu(t);lastMenu=t}}
 else if(!modal){
  acc+=dt
  while(acc>=frame){match.step();acc-=frame}
  stage.render(match,dt/frame)
  if(touch&&mode===2){
   let p=match.players[0]
   const tip=p.inputs.map(x=>verbs[x]).join(' → ')+(p.combo?'　'+p.combo+' 击 · '+p.total+' 伤害':'')
   if(tip&&$('mobileTip').textContent!==tip)$('mobileTip').textContent=tip
  }
  if(match.phase==='result')result()
 }
 requestAnimationFrame(loop)
}
drawMenu();requestAnimationFrame(loop)
