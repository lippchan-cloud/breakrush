// 所有瞬态音效与模拟帧事件同步，低音瞬态、噪声裂响和空气尾音分别包络。
let ctx,noise,master,pan,duck
const music=new Audio('assets/rush.mp3')
music.preload='none';music.loop=true;music.volume=.27
export let muted=false
try{muted=localStorage.getItem('breakrush-mute')==='1'}catch{}
let playing=false
export function unlock(){
 if(muted)return
 if(!ctx){
  const AudioCtx=window.AudioContext||window.webkitAudioContext
  if(!AudioCtx)return
  ctx=new AudioCtx({latencyHint:'interactive'})
  // 在音效和配乐叠加后留出峰值余量。轻击保留瞬态，重击峰值平滑收束。
  const output=ctx.createWaveShaper()
  output.curve=Float32Array.from({length:4097},(_,i)=>{
   const x=i/2048-1
   return Math.abs(x)<.63?x:Math.sign(x)*(.63+.29*Math.tanh((Math.abs(x)-.63)/.29))
  })
  output.connect(ctx.destination)
  master=ctx.createDynamicsCompressor();master.threshold.value=-14;master.ratio.value=6;master.connect(output)
  pan=ctx.createStereoPanner();pan.connect(master)
  duck=ctx.createGain();duck.connect(output)
  ctx.createMediaElementSource(music).connect(duck)
  noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
  let n=noise.getChannelData(0)
  for(let i=0;i<n.length;i++)n[i]=Math.random()*2-1
 }
 if(ctx.state==='suspended')ctx.resume().catch(()=>{})
}
export function soundtrack(play){
 playing=play
 if(play&&!muted)music.play().catch(()=>{})
 else music.pause()
}
export function toggle(){
 muted=!muted
 try{localStorage.setItem('breakrush-mute',muted?'1':'0')}catch{}
 if(!muted)unlock()
 soundtrack(playing)
}
function part(kind,from,to,duration,gain,delay=0){
 const t=ctx.currentTime+delay,g=ctx.createGain()
 let src,frequency
 if(kind==='noise'){
  src=ctx.createBufferSource();src.buffer=noise
  const filter=ctx.createBiquadFilter();filter.type='bandpass';filter.Q.value=.85
  frequency=filter.frequency;src.connect(filter);filter.connect(g)
 }else{
  src=ctx.createOscillator();src.type=kind;frequency=src.frequency;src.connect(g)
 }
 frequency.setValueAtTime(from,t);frequency.exponentialRampToValueAtTime(to,t+duration)
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(gain,t+.003);g.gain.exponentialRampToValueAtTime(.0001,t+duration)
 g.connect(pan);src.start(t,kind==='noise'?Math.random()*.46:0);src.stop(t+duration+.005)
}
export function sound({kind,heavy,block,a,hard,x,p,force=1,counter,crush}){
 if(muted||!ctx)return
 const now=ctx.currentTime
 pan.pan.setTargetAtTime(((x??p?.x??640)-640)/1250,now,.008)
 if(heavy||kind==='ko'||kind==='super'||kind==='parry'){
  const g=duck.gain
  g.cancelScheduledValues(now);g.setTargetAtTime(.36,now,.012);g.setTargetAtTime(1,now+.12,.09)
 }
 if(kind==='parry'){
  part('noise',7800,1550,.2,.75)
  part('sine',1720,1370,.48,.28);part('triangle',2600,2300,.32,.18,.02);return
 }
 if(kind==='wall'){
  part('sine',114,32,.56,.93);part('noise',880,72,.52,1.2)
  for(let i=0;i<5;i++)part('noise',1800+i*250,430,.12,.28,.04+i*.03)
  return
 }
 const hit=heavy||hard
 if(kind==='hit'||kind==='land'){
  if(block){part('noise',6100,1100,.21,.68);part('triangle',680,250,.13,.29);return}
  const leg=a&&a.key%2===1
  const f=(hit?110:175)*(leg?.84:1.04)*(.94+Math.random()*.12)
  part('sine',f*1.85,36,hit?.4:.21,.96)
  part('triangle',f,46,hit?.31:.16,.56,.017)
  part('noise',leg?2700:5400,610,leg?.145:.078,.65*force+.19)
  part('noise',920+Math.random()*250,94,hit?.4:.23,1.1,.009)
  if(hit){part('noise',2450,230,.36,.45,.052);part('sine',72,29,.46,.54,.044)}
  if(counter||crush)part('noise',7300,250,.3,.86,.04)
  if(a?.finish&&hit){part('triangle',330,54,.15,.42,.016);part('noise',440,72,.43,.47,.084)}
 }else if(kind==='swing'||kind==='dash'||kind==='jump'){
  part('noise',a?.finish?3400:1500,230,a?.finish?.3:.17,.31)
 }else if(kind==='ko'||kind==='super'||kind==='fight'||kind==='start'){
  part('sine',166,34,.67,1);part('noise',4700,88,.56,.65)
  part('sawtooth',kind==='super'?80:220,kind==='super'?800:50,.42,.15)
 }else if(kind==='pick'){
  part('triangle',610,1300,.09,.18);part('noise',4400,105,.08,.24)
 }
}
