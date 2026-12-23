// Run from the repository root with playwright-core available to Node.
const assert = require('node:assert/strict')
const http = require('node:http')
const fs = require('node:fs/promises')
const os = require('node:os')
const path = require('node:path')
const { chromium } = require('playwright-core')

const base = '/BadmintonErrorTracker/'
const mime = {html:'text/html', css:'text/css', js:'text/javascript', mjs:'text/javascript',
  svg:'image/svg+xml', webmanifest:'application/manifest+json'}
const server = http.createServer(async (req, res) => {
  const name = req.url.slice(base.length) || 'index.html'
  const type = mime[name.split('.').at(-1)]
  if (!req.url.startsWith(base) || !/^[\w.-]+$/.test(name) || !type) return res.writeHead(404).end()
  try {
    const file = await fs.readFile(name)
    res.writeHead(200, {'Content-Type': type + '; charset=utf-8'}).end(file)
  } catch {
    res.writeHead(404).end()
  }
})

async function run(browser) {
  const context = await browser.newContext({
    viewport:{width:390,height:844}, hasTouch:true, isMobile:true, timezoneId:'Europe/Copenhagen'
  })
  const p = await context.newPage()
  const url = 'http://127.0.0.1:' + server.address().port + base
  const issues = []
  p.on('pageerror', error => { console.error(error); issues.push(error.message) })
  p.on('request', r => { if (!r.url().startsWith(url) && !r.url().startsWith('blob:')) issues.push(r.url()) })
  p.setDefaultTimeout(4500)
  const tap = selector => p.locator(selector).tap()
  const content = selector => p.locator(selector).textContent()
  const state = () => p.evaluate(() => JSON.parse(localStorage.getItem('shuttlelog.v1')))
  const shot = async name => {
    if (process.env.SCREENSHOTS) await p.screenshot({path:path.join(os.tmpdir(), 'shuttle-' + name + '.png')})
  }
  const resize = (width,height) => p.setViewportSize({width,height})
  const noOverflow = async () => assert.equal(
    await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, 'Page wider than viewport')
  await p.goto(url)
  await p.waitForFunction(() => document.querySelector('#status').textContent === 'Offline ready')
  await noOverflow()
  await shot('phone')
  await resize(1366,920)
  await shot('desk')
  await resize(390,844)
  const record = key => tap('#keypad .' + key)
  const cell = name => tap('#court [data-cell="' + name + '"]')
  const go = name => tap('[data-page="' + name + '"]')
  const top = () => p.evaluate(() => window.scrollTo(0,0))
  const confirm = (yes = true) => p.once('dialog', d => yes ? d.accept() : d.dismiss())
  const saveFile = async id => {
    const [download] = await Promise.all([p.waitForEvent('download'), tap(id)])
    return fs.readFile(await download.path(), 'utf8')
  }

  await context.setOffline(true)
  await p.reload()
  const start = Date.now()
  await record('net')
  assert.equal(await content('#total'), '1')
  assert.equal((await state()).entries[0].player, 'Player 1')
  console.log('Offline first tap to saved entry:', Date.now() - start, 'ms')
  await p.selectOption('#player','rename')
  await p.fill('#name', 'Freja')
  await tap('#profile .primary')
  assert.equal((await state()).entries[0].player, 'Freja')
  await tap('#drop')
  await shot('tag')
  await cell('R1C1')
  await shot('court')
  assert.equal((await state()).entries[0].zone, 'Rear left')
  assert.equal(await p.locator('#court button').count(), 32)
  assert.ok(await p.evaluate(() => document.querySelector('#undo').getBoundingClientRect().top >= 0))
  await top()
  for (let i=1; i<9; i++) {
    await record('net')
    if (i<5) await tap('#drop')
    if (i===6) await tap('#smash')
    const tag = {2:'R1C1',4:'R3C2',5:'R4C4'}[i]
    if (tag) {
      await cell(tag)
      await top()
    }
  }
  for (const [type,count] of Object.entries({back:4,side:3,wide:1,drop:3,smash:1,serve:2,other:1})) {
    for (let i=0; i<count; i++) await record(type)
    if (type === 'back') {
      await cell('R2C3')
      assert.equal((await state()).entries.at(-1).zone, 'Out')
      await top()
    }
  }
  assert.equal(await content('#total'), '24')
  await record('other')
  await tap('#undo')
  assert.equal(await content('#total'), '24')
  await tap('#restore')
  assert.equal(await content('#total'), '25')
  await tap('#undo')
  const entries = (await state()).entries
  assert.deepEqual(entries.filter(e=>e.cell).map(e=>e.zone), ['Rear left','Rear left','Front centre','Net','Out'])
  assert.deepEqual(await p.locator('#keypad strong').allTextContents(), ['9','4','3','1','3','1','2','1'])
  console.log('24 errors, 5 tags, net shot labels, undo and restore passed')
  await tap('#setPlus')
  assert.equal(await content('#total'), '0')
  await record('drop')
  await tap('#setMinus')
  assert.equal(await content('#total'), '24')
  await tap('#matchPlus')
  await record('serve')
  await tap('#addPlayer')
  await p.fill('#name','   ')
  await tap('#profile .primary')
  assert.ok(await p.locator('#profile').isVisible())
  await p.fill('#name','Lucas')
  await tap('#profile .primary')
  await record('smash')
  await p.reload()
  assert.equal(await content('#playerName'), 'Lucas')
  assert.equal(await content('#total'), '1')
  await p.selectOption('#player', '0')
  assert.equal(await content('#last').then(s=>s.includes('Serve Fault')), true)
  await tap('#matchMinus')
  assert.equal(await content('#total'), '24')
  await noOverflow()
  await shot('set')
  await resize(1280,768)
  await shot('short')
  await go('insights')
  await shot('insights')
  await resize(390,844)
  await shot('cue')
  await p.locator('#heat').scrollIntoViewIfNeeded()
  await shot('heat')
  await top()
  assert.equal(await content('#ranking .rank:first-child strong'), 'Net')
  assert.equal(await content('#ranking .rank:first-child b'), '9')
  assert.equal(await content('#ranking .rank:first-child span'), '38%')
  assert.equal(await content('#ranking .rank:first-child small'), '5 on drops · 1 on smashes')
  assert.match(await content('#coaching'), /Give your drops more room over the net/)
  assert.equal(await content('#coverage'), '5 of 24 errors tagged')
  assert.equal(await content('#heat [data-cell=R1C1]'), '2')
  assert.equal(await p.locator('#heat span').count(), 32)
  assert.equal((await p.locator('#heat span').allTextContents()).reduce((sum,n)=>sum+Number(n),0), 5)
  await tap('#whole')
  assert.match(await content('#scope'), /25 errors/)
  assert.equal(await p.locator('.sets > div').count(),2)
  await tap('#all')
  assert.match(await content('#scope'), /26 errors/)
  assert.match(await content('#trends'), /Net was the most frequent error in 1 of 2 matches/)
  assert.equal(await p.locator('.sets').count(),2)
  assert.deepEqual(await p.locator('.trend:not(.names) b:first-of-type').allTextContents(), ['9','0'])
  await p.selectOption('#filterPlayer', 'Lucas')
  assert.match(await content('#scope'), /1 error$/)
  await p.selectOption('#filterPlayer', '')
  assert.match(await content('#scope'), /27 errors/)
  await tap('#filters')
  await p.selectOption('#filterMatch', '1')
  await p.selectOption('#filterSet', '2')
  assert.match(await content('#scope'), /1 error$/)
  await p.fill('#from', '2099-12-01')
  assert.match(await content('#scope'), /0 errors$/)
  await p.fill('#from', entries[0].date)
  await p.fill('#to', entries[0].date)
  assert.match(await content('#scope'), /1 error$/)
  await noOverflow()
  console.log('Player, match, set, date range, ranking, coaching, heatmap and trends passed')
  await go('history')
  await tap('.entry:first-child button:first-of-type')
  await p.selectOption('#editType','Net')
  await p.selectOption('#editShot','Smash')
  await p.selectOption('#editCell','R6C4')
  await tap('#editor .primary')
  assert.equal((await state()).entries.at(-2).zone,'Front right')
  confirm(false)
  await tap('.entry:first-child button:last-child')
  assert.equal((await state()).entries.length,27)
  confirm()
  await tap('.entry:first-child button:last-child')
  assert.equal((await state()).entries.length,26)
  await tap('#backup')
  const backup = await saveFile('#json')
  const csv = await saveFile('#csv')
  assert.equal(csv.trim().split('\n').length,27)
  assert.deepEqual(JSON.parse(backup), await state())
  confirm()
  await tap('#clear')
  assert.equal((await state()).entries.length,0)
  await tap('#backup')
  const upload = buffer => p.setInputFiles('#file', {name:'tracker.json', mimeType:'application/json',buffer:Buffer.from(buffer)})
  confirm()
  await upload(backup)
  await p.locator('#transfer').waitFor({state:'hidden'})
  assert.deepEqual(await state(), JSON.parse(backup))
  await tap('#backup')
  confirm()
  await upload(backup)
  await p.locator('#transfer').waitFor({state:'hidden'})
  assert.deepEqual(await state(), JSON.parse(backup))
  await tap('#backup')
  const alert = p.waitForEvent('dialog')
  await upload('{"version":1,"entries":[]}')
  const rejected = await alert
  assert.match(rejected.message(), /Nothing imported/)
  await rejected.accept()
  assert.deepEqual(await state(), JSON.parse(backup))
  await p.reload()
  assert.equal(await content('#total'), '24')
  assert.deepEqual(await state(), JSON.parse(backup))
  await tap('#da')
  assert.equal(await content('#keypad .serve span'),'Servefejl')
  console.log('Edit, delete and cancel, CSV, JSON, clear, restore, duplicate import, offline reload and Danish passed')

  for (const [width,height] of [[320,568],[360,740],[375,667],[390,844],[768,1024],[900,750],[1366,920]]) {
    await resize(width,height)
    for (const screen of ['insights','history','record']) {
      await go(screen)
      await noOverflow()
    }
    if (width === 320 || width === 375 || width === 768) await shot('width'+width)
    if (width < 700) assert.ok(await p.evaluate(() =>
      document.querySelector('#keypad').getBoundingClientRect().bottom <=
      document.querySelector('nav').getBoundingClientRect().top), 'Bottom row clipped at ' + width)
  }
  console.log('All three screens fit 320–1366px')
  // Open the index directly, still offline, with a simulated storage quota error.
  const other = await context.newPage()
  await other.addInitScript(() => {
    Storage.prototype.setItem = () => { throw new DOMException('Full','QuotaExceededError') }
  })
  await other.goto(url + 'index.html')
  await other.locator('#keypad .net').click()
  assert.ok(await other.locator('#warning').isVisible())
  assert.equal(await other.locator('#total').textContent(), '25')
  assert.deepEqual(await state(), JSON.parse(backup))
  console.log('Invalid import, offline direct navigation and storage failure warning passed')
  assert.deepEqual(issues, [])
}

async function main() {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const browser = await chromium.launch({channel:process.env.BROWSER || 'msedge', headless:true})
  console.log('Browser', browser.version())
  try { await run(browser) } finally { await browser.close() }
}

main().catch(e => {console.error(e); process.exitCode = 1}).finally(() => server.close())
