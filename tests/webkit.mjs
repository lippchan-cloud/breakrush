import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
const {webkit}=createRequire(import.meta.url)('playwright')
const browser=await webkit.launch()
const base=process.argv[2]||'http://127.0.0.1:4179/'
const failures=[]
mkdirSync('previews',{recursive:true})
try{
 for (let mobile of [false,true]){
  const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1280,height:720},isMobile:mobile,hasTouch:mobile})
  page.on('pageerror',e=>failures.push(e.message))
  page.on('response',r=>{if(r.status()>=400)failures.push(r.status()+' '+r.url())})
  const response=await page.goto(base,{timeout:45000})
  assert.equal(response.status(),200)
  await page.waitForSelector('.tile',{timeout:12000})
  await page.evaluate(()=>document.fonts.ready)
  assert.equal(await page.locator('.tile').count(),32)
  assert.ok(await page.evaluate(()=>Array.from(document.images).every(im=>im.naturalWidth>0)))
  const interact=async target=>{
   const b=page.locator('[data-action="'+target+'"]:visible').last()
   if(mobile)await b.tap();else await b.click()
  }
  const name=mobile?'ios':'desktop'
  await page.screenshot({path:'previews/'+name+'-entry.jpg'})
  await interact('prev');await interact('start')
  await interact('moves');await interact('try2')
  await page.waitForTimeout(980)
  await page.screenshot({path:'previews/'+name+'-combat.jpg'})
  if(mobile)assert.match(await page.locator('#mobileTip').textContent(),/3 击/)
  await interact('pause');await interact('stage');await interact('resume')
  await page.waitForTimeout(1100)
  await page.screenshot({path:'previews/'+name+'-moon.jpg'})
  await interact('pause');await interact('home')
  await page.close();console.log(name+' passed')
 }
 assert.deepEqual(failures,[])
}finally{
 await browser.close()
 if(failures.length)console.log(failures)
}
