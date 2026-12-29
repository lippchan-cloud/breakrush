import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.argv[2]||pathToFileURL(resolve('dist/breakrush/index.html')).href
const browser=await chromium.launch({channel:'chrome',headless:true})
const errors=[]
mkdirSync('previews',{recursive:true})
async function load(width,height,touch=false){
 const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error') errors.push(m.text())})
 await p.goto(url,{waitUntil:'load',timeout:65000})
 await p.evaluate(()=>document.fonts.ready)
 await p.waitForTimeout(310)
 assert.equal(await p.locator('.tile').count(),32)
 assert.equal(await p.evaluate(()=>Array.from(document.images).every(im=>im.complete&&im.naturalWidth>0)),true)
 return p
}
const snap=(p,name)=>p.screenshot({path:'previews/'+name+'.jpg',quality:92})
try{
 const p=await load(1440,900)
 const click=a=>p.locator('[data-action="'+a+'"]:visible').last().click()
 await snap(p,'roster')
 await click('help')
 await click('close')
 await click('sound')
 assert.equal(await p.locator('[data-action="sound"]:visible use').getAttribute('href'),'#mute')
 await click('sound')
 await p.locator('.tile').nth(16).click()
 await click('side')
 await p.locator('.tile').nth(25).click()
 await p.waitForTimeout(280)
 await snap(p,'other')
 await click('moves0')
 for(const text of ['1 – 8','9 – 16','17 – 24','25 – 32']){
  assert.match(await p.locator('.pages').innerText(),new RegExp(text))
  assert.equal(await p.locator('.entry').count(),8)
  await click('after')
 }
 await click('switchBook')
 assert.match(await p.locator('#dialog h2').innerText(),/银魂/)
 await click('close')
 await p.keyboard.press('m')
 await click('start')
 await p.waitForTimeout(1630)
 await p.keyboard.down('d');await p.keyboard.down('ArrowLeft')
 await p.waitForTimeout(500)
 await p.keyboard.up('d');await p.keyboard.up('ArrowLeft')
 await p.keyboard.press('1');await p.keyboard.press('2');await p.keyboard.press('4')
 await p.waitForTimeout(510)
 await snap(p,'duel')
 await p.keyboard.press('Escape');await click('moves');await click('close')
 assert.equal(await p.locator('#dialog h2').innerText(),'对局暂停')
 await click('resume')
 await click('pause');await click('home')
 await p.reload();await p.waitForTimeout(200)
 await click('prev');await click('start')
 await snap(p,'training')
 for(const loc of ['moon','neon']){
  await click('pause');await click('stage');await click('resume')
  await p.waitForTimeout(370);await snap(p,loc)
 }
 await click('moves')
 await click('try2')
 await p.waitForTimeout(635)
 await snap(p,'hit')
 await p.waitForTimeout(950)
 await p.keyboard.press('l');await p.waitForTimeout(150);await snap(p,'super')
 await p.waitForTimeout(1000)
 await click('pause');await click('home')
 await click('mode')
 await click('level')
 await click('start')
 await p.waitForTimeout(1810)
 await snap(p,'arena')
 await p.locator('[data-action=restart]').waitFor({timeout:62000})
 await snap(p,'finish')
 await click('restart')
 await p.keyboard.press('Escape');await click('home')
 await p.close()
 for(const [w,h] of [[390,844],[844,390],[375,667],[740,360]]){
  const page=await load(w,h,true)
  await snap(page,'select-'+w)
  const tap=a=>page.locator('[data-action="'+a+'"]:visible').last().tap()
  await tap('prev');await tap('start')
  const cd=await page.context().newCDPSession(page)
  const point=async(key,id)=>{
   const box=await page.locator('[data-key="'+key+'"]').boundingBox()
   return {id,x:box.x+box.width/2,y:box.y+box.height/2}
  }
  const touch=(type,...touchPoints)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints})
  const right=await point('right',1)
  await touch('touchStart',right)
  for(let key of ['0','0','2']){
   await touch('touchStart',right,await point(key,2));await touch('touchEnd',await point(key,2))
   await page.waitForTimeout(80)
  }
  await touch('touchEnd')
  await page.waitForTimeout(760)
  const tip=await page.locator('#mobileTip').textContent()
  assert.match(tip,/轻拳 → 轻拳 → 重拳.*3 击.*伤害/)
  await snap(page,'game-'+w)
  await tap('moves');await tap('after');await tap('try10');await page.waitForTimeout(1100)
  assert.match(await page.locator('#mobileTip').textContent(),/伤害/)
  await tap('pause');await tap('home')
  await page.close()
 }
 assert.deepEqual(errors,[])
 console.log('Desktop, touch, training, versus, CPU result, rematch passed.')
}finally{await browser.close();if(errors.length)console.log(errors)}
