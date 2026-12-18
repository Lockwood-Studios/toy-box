// Run against the dev server and an existing Chromium CDP connection.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { maps, folds, layout, toggle } from '../pocketatlas/maps.js'

const [endpoint, url] = process.argv.slice(2)
const browser = await chromium.connectOverCDP(endpoint)

// Click the artwork independently of button bounds. Using a locator to click
// the button's centre misses overlaps between an arrow and a different crease.
function point(stage, map, order, side, arrow) {
  const { x, y, w, h } = layout(map, order).rect
  const { axis, line } = folds[side]
  const vertical = axis === 'x'
  const tabX = (w/2 + 0.36) * (map.folds.includes('B') ? -1 : 1)
  const tabY = (h/2 + 0.36) * (order.includes('T') ? 1 : -1)
  const dx = vertical ? line - x - w/2 : (arrow ? tabX : 0)
  const dy = vertical ? (arrow ? tabY : 0) : line - y - h/2
  return [
    Math.round(stage.x + stage.width * (.5 + dx/11)),
    Math.round(stage.y + stage.height * (.5 + dy/9))
  ]
}

async function play(width, height, touch) {
  const context = await browser.newContext({
    viewport: { width, height }, hasTouch: touch, isMobile: touch
  })
  try {
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    const click = (x,y) => touch ? page.touchscreen.tap(x,y) : page.mouse.click(x,y)
    async function advance() {
      const next = page.locator('#next')
      await next.waitFor({ state:'visible' })
      const {x,y,width,height} = await next.boundingBox()
      await click(x+width/2,y+height/2)
    }
    await page.goto(new URL('/?sort=new&q=pocket%20atlas', url).href)
    const card = page.locator('a[href*="pocketatlas"]')
    if (touch) await card.tap()
    else await card.click()
    await page.waitForSelector('.fold')
    for (const [i,solution] of ['L','R','LT','RB','RTL'].entries()) {
      let order = ''
      async function fold(side, arrow = true) {
        const stage = await page.locator('#page').boundingBox()
        const coords = point(stage, maps[i], order, side, arrow)
        await click(...coords)
        order = toggle(order, side)
        await page.waitForFunction(() => !/^(Folding|Opening)/.test(document.querySelector('#note').textContent))
        const actual = await page.locator('.fold[aria-pressed=true]').evaluateAll(bs => bs.map(b => b.dataset.side).sort())
        assert.deepEqual(actual, [...order].sort(), maps[i].name+' at '+coords+' on '+width+'px')
      }
      if (solution === 'RTL') {
        await fold('R')
        await page.waitForFunction(() => document.querySelector('#note').textContent.startsWith('Trail ends'))
        await fold('T')
        await fold('T')
        await fold('R', false)
        console.log(width, 'Moonrise Peak arrow and crease recovery passed')
      }
      for (const side of solution) await fold(side)
      await advance()
    }
    assert.equal(await page.innerText('h2'), 'Four walks home')
    assert.equal(await page.locator('.done').count(), 4)
    await advance()
    assert.equal(await page.innerText('h2'), 'Pine Hollow')
    await page.locator('.toybox-home').click()
    await page.waitForURL(new URL('/', url).href)
    assert.deepEqual(errors, [])
    console.log(width, 'passed')
  } finally {
    await context.close()
  }
}

try {
  const runs = await Promise.allSettled([play(1280,720,false), play(390,844,true)])
  for (const result of runs) if (result.status==='rejected') {
    console.error(result.reason)
    process.exitCode = 1
  }
} finally {
  await browser.close()
}
