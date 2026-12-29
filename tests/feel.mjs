// 仅在自动化浏览器内观测原版游戏事件。无需向发布的页面暴露调试入口。
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>{
  const buttons=Array.from({length:16},()=>({pressed:false}))
  const data=window.sessionReport={buttons,rumble:[],render:[],intervals:[],master:0,music:0,mix:0}
  const pad={mapping:'standard',buttons,axes:[0,0],vibrationActuator:{playEffect:async(_,e)=>data.rumble.push(e)}}
  Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]})
  const orig=AudioNode.prototype.connect
  const meters=[]
  AudioNode.prototype.connect=function(out,...args){
   if(out instanceof AudioDestinationNode||out instanceof WaveShaperNode){
    const meter=this.context.createAnalyser()
    meter.fftSize=1024
    orig.call(this,meter)
    meters.push({meter,key:this instanceof WaveShaperNode?'mix':this instanceof DynamicsCompressorNode?'master':'music'})
   }
   return orig.call(this,out,...args)
  }
  const samples=new Float32Array(1024)
  const raf=requestAnimationFrame.bind(window)
  let prev
  window.requestAnimationFrame=fn=>raf(t=>{
   const track=fn.name==='loop'&&!document.getElementById('battle')?.hidden&&document.getElementById('overlay')?.hidden
   const start=performance.now()
   fn(t)
   if(track){
    data.render.push(performance.now()-start)
    if(prev)data.intervals.push(t-prev)
    prev=t
    for(const {meter,key} of meters){
     meter.getFloatTimeDomainData(samples)
     for(const value of samples)data[key]=Math.max(data[key],Math.abs(value))
    }
   }else prev=0
  })
 })
 await p.goto(process.argv[2]||pathToFileURL(resolve('dist/breakrush/index.html')).href)
 await p.waitForSelector('.tile')
 await p.click('[data-action=prev]')
 await p.click('[data-action=start]')
 await p.waitForTimeout(350)
 const tap=async n=>{
  await p.evaluate(async idx=>{
   const b=window.sessionReport.buttons[idx]
   const next=()=>new Promise(r=>requestAnimationFrame(r))
   b.pressed=true;await next();await next()
   b.pressed=false;await next();await next()
  },n)
 }
 for(const n of [2,2,3])await tap(n)
 await p.waitForTimeout(1600)
 const impacts=await p.evaluate(()=>window.sessionReport.rumble)
 assert.equal(impacts.length,3)
 assert.ok(impacts[0].strongMagnitude<impacts[2].strongMagnitude)
 await tap(9)
 assert.equal(await p.innerText('#dialog h2'),'对局暂停')
 await tap(9)
 await p.waitForTimeout(900)
 await tap(5)
 await p.waitForTimeout(2100)
 assert.deepEqual(errors,[])
 const data=await p.evaluate(()=>window.sessionReport)
 const stats=arr=>{
  arr.sort((a,b)=>a-b)
  return {samples:arr.length,median:arr[Math.floor(arr.length/2)],p95:arr[Math.floor(arr.length*.95)],max:arr.at(-1)}
 }
 console.log({renderMs:stats(data.render),intervalMs:stats(data.intervals),peakMusic:data.music,peakEffects:data.master,peakMix:data.mix,rumble:data.rumble.length})
 assert.ok(data.rumble.length>=10)
 assert.ok(data.music>.0001&&data.master>.01)
 assert.ok(data.mix>.1&&data.mix<.93)
}finally{await browser.close()}
