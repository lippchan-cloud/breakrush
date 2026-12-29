import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../public/src/engine.js'
import {roster} from '../public/src/roster.js'
const run=(m,n)=>{while(n-->0)m.step()}
function setup(ids=[0,1]){
 let m=new Match(ids,1)
 run(m,85)
 m.players[0].x=570;m.players[1].x=710
 return m
}
test('32 名角色、32 种指令、32 个不同的三键收招和独立特性',()=>{
 assert.equal(roster.length,32)
 for(const k of ['name','art','trait'])assert.equal(new Set(roster.map(f=>f[k])).size,32)
 for(const f of roster){
  assert.equal(f.moves.length,32)
  for(const fn of [a=>a.name,a=>a.input.join(),a=>[a.pose,a.step,a.reach,a.hits,a.damage].join()])assert.equal(new Set(f.moves.map(fn)).size,32)
 }
})
test('1,024 套组合技走真实输入、帧推进和碰撞判定，核对命中与招式编号',()=>{
 let count=0
 for(const f of roster)for(const a of f.moves){
  const hits=[]
  const m=new Match([f.id,(f.id+1)%32],2,1,e=>{if(e.kind==='hit')hits.push(e)})
  for(const key of a.input)m.press(0,key)
  run(m,105)
  const end=hits.at(-1)
  assert.equal(end?.a.id,a.id,f.name+a.name)
  assert.equal(hits.length,end.a.hits+2)
  assert.equal(m.players[0].combo,hits.length)
  assert.equal(m.players[0].total,hits.reduce((sum,h)=>sum+h.amount,0))
  assert.ok(end.last&&end.heavy&&end.q.hp<end.q.f.life)
  count++
 }
 assert.equal(count,1024)
})
test('防御可减伤，铁爵收招破防，破防后防御键不能继续格挡',()=>{
 const m=setup([10,1]),[p,q]=m.players
 m.press(1,'guard')
 m.press(0,0);run(m,6);assert.ok(q.hp>q.f.life-10&&q.guard<100&&q.blocking)
 m.press(0,0);m.press(0,2);run(m,46);assert.ok(q.broken>0&&!q.blocking)
 assert.equal(p.streak,1)
})
test('气槽限制、七段爆发、停顿时不推进计时器，挨打中断后续输入',()=>{
 const m=setup(),[p,q]=m.players
 m.press(0,4);m.step();assert.equal(p.move,null)
 p.power=100;m.press(0,4);m.step()
 assert.equal(p.power,0);const time=m.time;run(m,11);assert.equal(time,m.time)
 run(m,70);assert.equal(p.combo,7);assert.ok(q.hp<q.f.life-200)
 const other=setup()
 other.press(0,0);other.press(1,3);other.press(1,0);run(other,7)
 assert.equal(other.players[1].move,null);assert.deepEqual(other.players[1].queued,[])
})
test('两侧公平相杀、冲刺、跳落、时间判定与先胜两局',()=>{
 const m=setup([0,0]),[p,q]=m.players
 for(let i of [0,1])m.press(i,0)
 run(m,6);assert.equal(p.hp,q.hp);assert.ok(p.hp<p.f.life)
 run(m,40)
 m.press(0,'left');m.press(0,'left',false);m.press(0,'left');assert.equal(p.dash,9)
 m.press(0,'jump');run(m,10);assert.ok(p.y>90);run(m,35);assert.equal(p.y,0)
 q.hp-=1;m.time=1;m.step();assert.equal(m.winner,0);run(m,196)
 assert.equal(m.round,2);assert.equal(m.players[1].hp,q.f.life)
 m.players[1].hp=1;m.time=1;m.step();run(m,111)
 assert.equal(m.phase,'result');assert.deepEqual(m.wins,[2,0])
})
test('重生只会触发一次，训练场不结算且能回血',()=>{
 const m=setup([0,31]),q=m.players[1];q.hp=1
 m.press(0,0);run(m,6);assert.ok(q.revived);assert.equal(q.hp,1)
 run(m,60);m.press(0,2);run(m,30);assert.equal(m.phase,'end')
 const n=new Match([0,31],2);n.press(0,4);run(n,240)
 assert.equal(n.phase,'fight');assert.equal(n.players[1].hp,q.f.life)
})
