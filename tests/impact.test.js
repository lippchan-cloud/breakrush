import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../public/src/engine.js'
function fight(){
 const events=[]
 const m=new Match([0,1],1,1,e=>events.push(e))
 while(m.phase==='intro')m.step()
 const [p,q]=m.players;p.x=570;q.x=710
 const step=n=>{for(let i=0;i<n;i++)m.step()}
 return {m,events,p,q,step}
}
test('轻拳、腿、重拳、收招和必杀的停顿分级，冻结期间输入不丢失',()=>{
 const times=[]
 for(const seq of [[0],[1],[2],[0,0,2],[4]]){
  const {p,m,events,step}=fight()
  p.power=100
  m.press(0,seq[0]);step(6)
  if(seq.length>1){assert.ok(m.stop>0);m.press(0,seq[1]);m.press(0,seq[2])}
  step(100)
  times.push(events.filter(e=>e.kind==='hit').at(-1).freeze)
 }
 assert.deepEqual(times,[3,4,7,10,14])
})
test('命中前 3 帧防御弹开来拳，长按防御仍扣除防御条',()=>{
 const {m,p,q,step,events}=fight()
 m.press(0,0);step(1);m.press(1,'guard');step(4)
 assert.equal(q.hp,q.f.life);assert.equal(p.move,null)
 assert.ok(events.some(e=>e.kind==='parry'));assert.ok(p.stagger>0)
 step(35);m.press(0,2);step(13);assert.ok(q.guard<100)
})
test('抓起手与抓收招可区分，连续命中必须保持对手硬直',()=>{
 const {m,p,q,step,events}=fight()
 m.press(1,2);m.press(0,0);step(6)
 assert.equal(p.notice,'COUNTER');assert.ok(q.hp<q.f.life-40)
 step(36);m.press(0,0);step(6);assert.equal(p.combo,1)
 assert.equal(events.filter(e=>e.kind==='hit').length,2)
 const b=fight()
 b.q.x=900;b.m.press(1,3);b.step(16);b.q.x=710;b.m.press(0,0);b.step(6)
 assert.equal(b.p.notice,'PUNISH')
})
test('重踢只能撞墙一次，弹回后落地',()=>{
 const {m,p,q,step,events}=fight();p.x=1010;q.x=1150
 m.press(0,3);step(32)
 assert.equal(events.filter(e=>e.kind==='wall').length,1)
 assert.ok(q.vx<0);step(60)
 assert.equal(q.y,0);assert.equal(q.hurt,0)
})
test('挥空不产生伤害、震屏或命中停顿',()=>{
 const {m,q,events,step}=fight();q.x=1180
 m.press(0,2);step(32)
 assert.equal(q.hp,q.f.life);assert.equal(m.stop,0);assert.ok(!events.some(e=>e.kind==='hit'))
})
