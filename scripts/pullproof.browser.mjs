// Use an existing Chromium connection and the built site on the local dev server.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { jobs } from '../pullproof/press.js'

const [endpoint,url,shots] = process.argv.slice(2)
const browser = await chromium.connectOverCDP(endpoint)

async function play(width,height,touch) {
  const context = await browser.newContext({
    viewport:{width,height}, hasTouch:touch, isMobile:touch
  })
  try {
    const p = await context.newPage()
    const errors = []
    p.setDefaultTimeout(6000)
    p.on('pageerror',e=>errors.push(e.message))
    p.on('console',e=>{
      if (e.type()!=='error') return
      // The board requests Google Fonts on both visits. The studio browser is local only.
      if (new URL(p.url()).pathname==='/' && e.location().url.startsWith('https://fonts.googleapis.com/')
          && e.text().includes('ERR_NAME_NOT_RESOLVED')) return
      errors.push(e.location().url+' '+e.text())
    })
    const cdp = await context.newCDPSession(p)
    const click = el=>touch ? el.tap() : el.click()
    const canvas = p.locator('#print')
    const shot = async label=>{
      if(shots) await p.screenshot({path:shots+'/'+width+'-'+label+'.png'})
    }
    async function drag(dx,dy,cancel=false) {
      const box = await canvas.boundingBox()
      const x = box.x+box.width*.5, y = box.y+box.height*.5
      const scale = box.width/500
      if(touch) {
        const send = (type,frac)=>cdp.send('Input.dispatchTouchEvent',{
          type, touchPoints:frac===undefined ? [] : [{x:x+dx*scale*frac,y:y+dy*scale*frac}]
        })
        await send('touchStart',0)
        await send('touchMove',.5)
        await send('touchMove',1)
        await send(cancel?'touchCancel':'touchEnd')
      } else {
        await p.mouse.move(x,y)
        await p.mouse.down()
        await p.mouse.move(x+dx*scale,y+dy*scale,{steps:4})
        await p.mouse.up()
      }
    }
    async function fits() {
      const size = await p.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight])
      assert.deepEqual(size,[width,height],width+' overflow')
    }
    await p.goto(new URL('/?sort=new&q=pull%20proof',url).href)
    const played = p.waitForResponse(r=>r.url().endsWith('/api/plays/pullproof'))
    await click(p.locator('a[href*="pullproof"]'))
    assert.ok((await played).ok(),'play count')
    await canvas.waitFor()
    await shot('start')
    await drag(100,40)
    assert.match(await p.innerText('#status'),/again/)
    await click(p.locator('#reset'))
    if(touch) await drag(12,40,true)
    for(const [i,job] of jobs.entries()) {
      assert.equal(await p.innerText('h2'),job.title)
      await fits()
      const order = Object.entries(job.inks)
      if(touch) order.reverse()
      for(const [j,[name,[x,y]]] of order.entries()) {
        const tab = p.locator('#tabs button').filter({hasText:name})
        await click(tab)
        assert.equal(await tab.getAttribute('aria-pressed'),'true')
        if(i===4 && j===2 || i===1 && j===1) await shot('ink'+i)
        await drag(-x+2,-y-1)
        if(j+1<order.length) {
          assert.equal(await tab.isDisabled(),true,name+' not seated')
          assert.equal(await p.locator('#tabs button[aria-pressed=true]').count(),1)
        }
      }
      if(i<4) {
        await p.locator('#next').waitFor()
        await fits()
        await p.waitForTimeout(200)
        if(i===3) await shot('train')
        await click(p.locator('#next'))
      }
      console.log(width,job.title,'passed')
    }
    await p.locator('#again').waitFor()
    await p.waitForTimeout(850)
    await fits()
    await shot('gallery')
    for(const [i,job] of jobs.entries()) {
      const thumb = p.locator('nav button').nth(i)
      await click(thumb)
      assert.equal(await canvas.getAttribute('aria-label'),job.title)
      assert.equal(await thumb.getAttribute('aria-pressed'),'true')
    }
    await click(p.locator('#again'))
    assert.equal(await p.innerText('h2'),jobs[0].title)
    if (!touch) {
      await canvas.focus()
      for (let i=0;i<11;i++) await p.keyboard.press('ArrowLeft')
      for (let i=0;i<8;i++) await p.keyboard.press('ArrowDown')
      await p.keyboard.press('Enter')
      await p.locator('#next').waitFor()
    }
    await click(p.locator('.toybox-home'))
    await p.waitForURL(new URL('/',url).href)
    assert.deepEqual(errors,[])
    console.log(width,'gallery, replay and Home passed')
  } finally {
    await context.close()
  }
}
try {
  const results = await Promise.allSettled([play(1280,720,false),play(390,844,true),play(320,568,true),play(568,320,true)])
  for(const r of results) if(r.status==='rejected') {
    console.error(r.reason)
    process.exitCode=1
  }
} finally {
  await browser.close()
}
