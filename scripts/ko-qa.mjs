import { chromium } from 'playwright'
import { once } from 'node:events'
import express from 'express'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { tideline } from '../src/golf/course.js'
import { newRound, takeShot } from '../src/golf/round.js'

const remote = process.argv[2]
const server = remote ? null : express().use('/AstraLinks', express.static('dist-static')).listen(0, '127.0.0.1')
if (server) await once(server, 'listening')
const url = new URL(remote || `http://127.0.0.1:${server.address().port}/AstraLinks/`)
const screens = process.env.ASTRALINKS_QA_SCREENSHOTS
if (screens) await mkdir(screens, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
  args: ['--enable-unsafe-swiftshader'],
})
const has = (page, selector, text) => page.waitForFunction(
  ([selector, text]) => document.querySelector(selector)?.textContent.includes(text), [selector, text], { timeout: 12000 },
)
const visible = (page, selector) => page.locator(selector).waitFor({ state: 'visible' })
const screenshot = async (page, file) => {
  if (!screens) return
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: `${screens}/${file}.png`, animations: 'disabled' })
}
try {
  for (const mobile of [false, true]) {
    const context = await browser.newContext({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 900 },
      hasTouch: mobile, isMobile: mobile, reducedMotion: 'reduce',
      permissions: ['clipboard-read', 'clipboard-write'],
    })
    const page = await context.newPage()
    const shot = async n => { if(screens) await screenshot(page, `${mobile ? 'mobile' : 'desktop'}-${n}`) }
    const faults = [], assets = new Set()
    page.on('pageerror', error => faults.push(error.message))
    page.on('requestfailed', response => faults.push(`${response.url()} ${response.failure()?.errorText}`))
    page.on('response', response => {
      if (response.status() >= 400) faults.push(`${response.url()} ${response.status()}`)
      else assets.add(new URL(response.url()).pathname)
    })
    page.on('request', request => {
      const loaded = new URL(request.url())
      if (loaded.origin === url.origin && !loaded.pathname.startsWith(url.pathname)) faults.push(`Escaped project path: ${request.url()}`)
      if (loaded.pathname.includes('/api/')) faults.push(`Unexpected API: ${request.url()}`)
    })
    page.on('websocket', () => faults.push('Unexpected WebSocket'))
    const action = (target) => mobile ? page.locator(target).tap() : page.locator(target).click()
    await page.goto(url.href)
    assert.equal(await page.locator('html').getAttribute('lang'), 'ko')
    await has(page, '#selectionName', '타이드라인 링크스')
    await shot('clubhouse')
    await action('#routing')
    await visible(page, '#routeCard[open]')
    await has(page, '#routeCard tbody', '화강암 틈')
    await action('#routeCard button')
    await action('#courses')
    await has(page, '#courseRoutes', '전체 18홀')
    await shot('courses')
    await action('#next')
    await has(page, '#courseTitle', '코스털 나인')
    await action('#closeChoices')
    await action('#solo')
    await visible(page, '#world')
    await has(page, '#holeLabel', '스톰브레이크 코브')
    await has(page, '#clubName', '아이언')
    await page.waitForFunction(() => performance.getEntriesByType('resource').some(r => r.name.endsWith('grass.jpg')))
    await page.waitForFunction(() => performance.getEntriesByType('resource').some(r => r.name.endsWith('squall.webp')))
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    await page.waitForTimeout(950)
    await shot('play')
    await action('#help')
    await has(page, '#modalBody', '초록색 선')
    await action('#modalActions button')
    const swing = async () => mobile ? page.touchscreen.tap(...Object.values(await page.locator('#swing').boundingBox()).slice(0, 2).map((p, i) => p + 19)) : page.keyboard.press('Space')
    await swing()
    assert.equal(await page.locator('#swingMeter').getAttribute('data-phase'), 'power')
    await has(page, '#swingPhase', '백스윙')
    await page.waitForTimeout(220)
    await swing()
    await has(page, '#swingPhase', '다운스윙')
    await swing()
    await page.waitForTimeout(1100)
    await page.waitForFunction(() => /타수 [23]/.test(document.querySelector('#shotStats').textContent), null, { timeout: 18000 })
    await action('#exitGame')
    await has(page, '#modalBody', '이 기기에 라운드를 저장')
    await action('#modalActions button:last-child')
    await has(page, '#resume', '이어하기')
    await page.reload()
    await action('#resume')
    await page.waitForFunction(() => /타수 [23]/.test(document.querySelector('#shotStats').textContent), null, { timeout: 18000 })
    await page.goto(new URL('?putting=1&start=warm-up', url).href)
    await has(page, '#labPanel h2', '크랜베리 습지')
    assert.match(await page.locator('#spot option:checked').textContent(), /몸풀기/)
    await shot('putting')
    await page.goto(url.href)
    await action('#topShots')
    await visible(page, '#broadcast')
    await has(page, '#clipResult', '홀인원')
    await action('#endClip')
    // Restore a valid game state built with the real simulation, so end-of-hole UI can be tested deterministically.
    const round = newRound(tideline)
    round.wind = { heading: 0, mph: 6 }
    round.winds = [round.wind]
    takeShot(tideline, round, { club: 2, aim: -0.0034325116, power: 0.8538085225, timing: 0 })
    assert.equal(round.stage, 'card')
    await page.evaluate((save) => localStorage.setItem('astralinks.solo.v1', JSON.stringify(save)), { course: tideline, round })
    await page.reload()
    await action('#resume')
    await has(page, '.card-summary', '홀인원')
    await shot('scorecard')
    // A finished one-hole practice card must produce a project-relative challenge, not the account homepage.
    const practice = { name: tideline.name, practice: 1, holes: [tideline.holes[0]] }
    await page.evaluate((save) => localStorage.setItem('astralinks.solo.v1', JSON.stringify(save)), { course: practice, round })
    await page.reload()
    await action('#resume')
    await has(page, '.share-actions', '스코어카드 저장')
    const download = page.waitForEvent('download')
    await action('.share-actions button:last-child')
    assert.equal((await download).suggestedFilename(), 'AstraLinks-scorecard.png')
    if (await page.locator('.share-actions button:first-child').textContent() === '기록 복사') {
      await action('.share-actions button:first-child')
      await has(page, '.share-status', '기록과 링크를 복사했습니다')
      const clip = await page.evaluate(() => navigator.clipboard.readText())
      const link = new URL(clip.split('\n').at(-1))
      assert.equal(link.pathname, url.pathname)
      assert.equal(link.searchParams.get('practice'), 'stormbreak')
      assert.equal(link.searchParams.get('beat'), '1')
    }
    await page.goto(new URL('?practice=stormbreak&wind=12,1&beat=3', url).href)
    await has(page, '#soloLabel', '기록 도전 시작')
    const modulePath = new URL(url)
    assert.ok(assets.has(modulePath.pathname + 'golf/grass.jpg'), [...assets].join('\n'))
    assert.ok(assets.has(modulePath.pathname + 'fonts/noto-sans-kr.woff2'), [...assets].join('\n'))
    assert.deepEqual(faults, [])
    console.log(`PASS ${mobile ? 'touch 390x844' : 'desktop'}: Korean lobby, course selection, WebGL, help, keyboard/pointer HUD, real swing, save/resume, putting, replay, scorecard, nested assets and challenge entry`)
    await context.close()
  }
} finally {
  await browser.close()
  server?.close()
}
