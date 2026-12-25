// Run from the repository root with playwright-core available to Node.
const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const os = require('node:os')
const path = require('node:path')
const { chromium, webkit } = require('playwright-core')
const preview = require('../preview.cjs')

const base = '/BadmintonErrorTracker/'
const server = preview(base)

async function run(browser) {
  const context = await browser.newContext({
    viewport:{width:390,height:844}, hasTouch:true, isMobile:true, timezoneId:'Europe/Copenhagen'
  })
  const p = await context.newPage()
  const url = 'http://127.0.0.1:' + server.address().port + base
  for (const resource of ['.git/config','auth.js','README.md','tests/browser.cjs']) {
    assert.equal((await fetch(url + resource)).status,404)
  }
  const issues = []
  p.on('pageerror', error => { console.error(error); issues.push(error.message) })
  p.on('request', r => { if (!r.url().startsWith(url) && !r.url().startsWith('blob:')) issues.push(r.url()) })
  p.setDefaultTimeout(4500)
  const tap = selector => p.locator(selector).tap()
  // WebKit commits a typed date on blur, when it dispatches the change event.
  const fillDate = async (selector, date) => {
    await p.fill(selector,date)
    await p.locator(selector).blur()
  }
  const content = selector => p.locator(selector).textContent()
  const state = () => p.evaluate(() => JSON.parse(localStorage.getItem('shuttlelog.v1')))
  const shot = async name => {
    if (process.env.SCREENSHOTS) await p.screenshot({
      path:path.join(os.tmpdir(), 'shuttle-' + name + '.png'), animations:'disabled'
    })
  }
  const resize = (width,height) => p.setViewportSize({width,height})
  const noOverflow = async () => assert.equal(
    await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, 'Page wider than viewport')
  await p.goto(url)
  await p.waitForFunction(() => document.querySelector('#status').textContent === 'Offline ready')
  await noOverflow()
  assert.ok(await p.locator('#playerName').evaluate(el => el.scrollWidth <= el.clientWidth))
  await shot('phone')
  await resize(1366,920)
  await shot('desk')
  await resize(390,844)
  const record = key => tap('#keypad .' + key)
  const stroke = name => tap('[data-shot="' + name + '"]')
  const assertFresh = async () => {
    const e = (await state()).entries.at(-1)
    assert.equal(e.shot,null)
    assert.equal(e.zone,null)
    assert.equal(await p.locator('#shots [aria-pressed=true], #court [aria-pressed=true]').count(),0)
    assert.ok(!e.incomingShot && !e.landingZone)
    assert.equal(await p.locator('#shots button:enabled').count(),3)
  }
  const zone = name => tap('#court [data-zone="' + name + '"]')
  const go = name => tap('[data-page="' + name + '"]')
  const top = () => p.evaluate(() => window.scrollTo(0,0))
  const confirm = (yes = true) => p.once('dialog', d => yes ? d.accept() : d.dismiss())
  const opponent = async name => {
    await tap('#opponent')
    await p.fill('#opponentName',name)
    await tap('#opponentForm .primary')
  }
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
  await opponent('  Ida  ')
  assert.equal(await content('#opponent'),'vs Ida')
  assert.equal(await content('#total'),'1')
  await p.selectOption('#player','rename')
  await p.fill('#name', 'Freja')
  await tap('#profile .primary')
  assert.equal((await state()).entries[0].player, 'Freja')
  assert.equal((await state()).opponents[0].player,'Freja')
  await assertFresh()
  assert.equal(await p.locator('[data-outcome], #editOutcome').count(),0)
  await stroke('Drop')
  await shot('tag')
  assert.equal((await state()).entries[0].outcome,'Net')
  for (const origin of ['Front left','Front right','Mid-front left','Mid-front right',
    'Mid-back left','Mid-back right','Back left','Back right']) {
    await zone(origin)
    const data = await state()
    assert.equal(data.entries.length, 1)
    assert.equal(data.entries[0].zone, origin)
    assert.equal(data.entries[0].outcome, 'Net')
  }
  await tap('#untag')
  assert.equal((await state()).entries[0].zone,null)
  await zone('Back left')
  await shot('court')
  assert.equal((await state()).entries[0].zone, 'Back left')
  assert.equal(await p.locator('#court button').count(), 8)
  assert.ok(await p.evaluate(() => document.querySelector('#undo').getBoundingClientRect().top >= 0))
  await top()
  for (let i=1; i<9; i++) {
    await record('net')
    await assertFresh()
    if (i<5) await stroke('Drop')
    if (i===6) await stroke('Smash')
    if (i === 6 || i === 7) {
      await go('insights')
      assert.equal(await p.locator('.caution').isVisible(), i === 6)
      if (i===6) {
        assert.match(await content('#coaching'), /Too few errors/)
        await shot('early')
      }
      await go('record')
    }
    const tag = {2:'Back left',4:'Mid-front left',5:'Front right'}[i]
    if (tag) {
      await zone(tag)
      await top()
    }
  }
  assert.equal(await p.locator('#ownKeys button').count(),2)
  assert.equal(await p.locator('#returnKeys button').count(),2)
  assert.deepEqual(await p.locator('#keypad button span').allTextContents(),
    ['Net','Out',"Couldn't reach",'Swung and missed'])
  for (const [type,count] of Object.entries({side:8,reach:4,swing:3})) {
    for (let i=0; i<count; i++) {
      await record(type)
      await assertFresh()
      if (type === 'side' && i < 3) await stroke('Clear')
      if (type === 'side' && i === 1) await zone('Mid-back right')
      if (type === 'reach' && i === 1) {
        await stroke('Drop')
        await zone('Front left')
      }
    }
    if (type === 'side') {
      assert.equal((await state()).entries.at(-1).outcome,'Out')
      assert.equal(await content('#zoneLabel'),'Played from')
    }
    if (type === 'reach') {
      await stroke('Drop')
      await stroke('Drop')
      await assertFresh()
    }
    if (type === 'swing') {
      assert.equal(await content('#shotLabel'),'Their shot')
      assert.equal(await content('#zoneLabel'),'Landed in')
      await zone('Mid-back right')
      await zone('Mid-back right')
      await assertFresh()
      await zone('Mid-back right')
      await stroke('Clear')
      await stroke('Smash')
      const last = (await state()).entries.at(-1)
      assert.equal(last.incomingShot, 'Smash')
      assert.equal(last.landingZone, 'Mid-back right')
      assert.equal(last.shot,null)
      assert.equal(last.zone,null)
      await top()
    }
  }
  assert.equal(await content('#total'), '24')
  await record('net')
  await assertFresh()
  await shot('fresh')
  await tap('#undo')
  assert.equal(await p.locator('[data-shot=Smash]').getAttribute('aria-pressed'),'true')
  assert.equal(await p.locator('[data-zone="Mid-back right"]').first().getAttribute('aria-pressed'),'true')
  assert.equal(await content('#total'), '24')
  await tap('#restore')
  assert.equal(await content('#total'), '25')
  await tap('#undo')
  const entries = (await state()).entries
  assert.deepEqual(entries.filter(e=>e.zone).map(e=>e.zone), ['Back left','Back left','Mid-front left','Front right','Mid-back right'])
  assert.deepEqual(await p.locator('#keypad strong').allTextContents(), ['9','8','4','3'])
  console.log('24 errors, fresh optional tags, either order, toggle, undo and restore passed')
  await tap('#setPlus')
  assert.equal(await content('#total'), '0')
  assert.equal(await content('#opponent'),'vs Ida')
  await record('reach')
  await go('insights')
  assert.match(await content('#coaching'),/Recover towards the middle/)
  assert.equal(await content('#coverage'),'0 of 1 missed returns tagged')
  await go('record')
  confirm(false)
  await opponent('Ida L')
  await tap('#matchDialog .close')
  assert.equal(await content('#opponent'),'vs Ida')
  confirm()
  await opponent('Ida L')
  await tap('#setMinus')
  assert.equal(await content('#opponent'),'vs Ida L')
  assert.equal(await content('#total'), '24')
  await tap('#matchPlus')
  assert.equal(await content('#opponent'),'Opponent')
  assert.equal(await content('#set'),'1')
  await opponent('Sofie')
  await record('side')
  await tap('#addPlayer')
  await p.fill('#name','   ')
  await tap('#profile .primary')
  assert.ok(await p.locator('#profile').isVisible())
  await p.fill('#name','Lucas')
  await tap('#profile .primary')
  assert.equal(await content('#opponent'),'Opponent')
  await record('net')
  await p.reload()
  assert.equal(await content('#playerName'), 'Lucas')
  assert.equal(await content('#total'), '1')
  await p.selectOption('#player', '0')
  assert.equal(await content('#opponent'),'vs Sofie')
  assert.match(await content('#last'), /Out/)
  await tap('#matchMinus')
  assert.equal(await content('#opponent'),'vs Ida L')
  assert.equal(await content('#total'), '24')
  await noOverflow()
  await shot('set')
  await resize(1280,768)
  await shot('short')
  await go('insights')
  await shot('insights')
  await resize(390,844)
  await shot('cue')
  assert.match(await content('#scope'), /vs Ida L/)
  await p.locator('#heat').scrollIntoViewIfNeeded()
  await shot('heat')
  await top()
  assert.equal(await content('#ranking .rank:first-child strong'), 'Net')
  assert.equal(await content('#ranking .rank:first-child b'), '9')
  assert.equal(await content('#ranking .rank:first-child span'), '38%')
  assert.equal(await content('#ranking .rank:first-child small'), '5 drops · 1 smash · 3 unknown')
  assert.equal(await content('#ranking .rank:nth-child(2) small'), '3 clears · 5 unknown')
  assert.match(await content('#coaching'), /Give your drops more room over the net/)
  assert.equal(await content('#coverage'), '5 of 17 errors tagged')
  assert.equal(await content('#heat [data-zone="Back left"] strong'), '2')
  assert.equal(await p.locator('#heat span').count(), 8)
  assert.equal((await p.locator('#heat strong').allTextContents()).reduce((sum,n)=>sum+Number(n),0), 5)
  assert.equal(await content('#split'),'17 on our shots · 7 on missed returns')
  await tap('#landings')
  assert.equal(await content('#coverage'),'2 of 7 missed returns tagged')
  assert.equal(await content('#heat [data-zone="Back left"] strong'),'0')
  assert.equal(await content('#heat [data-zone="Front left"] strong'),'1')
  await tap('#origins')
  assert.equal(await content('#heat [data-zone="Back left"] strong'),'2')
  await tap('#whole')
  assert.match(await content('#scope'), /25 errors/)
  assert.equal(await p.locator('.sets > div').count(),2)
  await tap('#all')
  assert.match(await content('#scope'), /26 errors/)
  assert.match(await content('#trends'), /Net was the most frequent error in 1 of 2 matches/)
  assert.match(await content('#trends'), /Match 2 vs Sofie/)
  assert.equal(await p.locator('.sets').count(),2)
  assert.deepEqual(await p.locator('.trend:not(.names) b:first-of-type').allTextContents(), ['9','0'])
  await tap('#filters')
  await p.selectOption('#filterOpponent','Sofie')
  assert.match(await content('#scope'), /vs Sofie · 1 error$/)
  assert.equal(await content('#ranking .rank:first-child strong'),'Out')
  assert.equal(await content('#coverage'),'0 of 1 errors tagged')
  await p.selectOption('#filterOpponent','Ida L')
  assert.match(await content('#scope'), /vs Ida L · 25 errors$/)
  assert.equal(await p.locator('.sets > div').count(),2)
  assert.equal(await content('#coverage'),'5 of 17 errors tagged')
  await tap('#all')
  await tap('#filters')
  await p.selectOption('#filterPlayer', 'Lucas')
  assert.match(await content('#scope'), /1 error$/)
  assert.ok(await p.locator('.caution').isVisible())
  await p.selectOption('#filterPlayer', '')
  assert.match(await content('#scope'), /27 errors/)
  await tap('#filters')
  await p.selectOption('#filterMatch', '1')
  await p.selectOption('#filterSet', '2')
  assert.match(await content('#scope'), /1 error$/)
  await fillDate('#from', '2099-12-01')
  assert.match(await content('#scope'), /0 errors$/)
  assert.equal(await p.locator('.caution').count(),0)
  await fillDate('#from', entries[0].date)
  await fillDate('#to', entries[0].date)
  assert.match(await content('#scope'), /1 error$/)
  await noOverflow()
  console.log('Player, match, set, date range, ranking, coaching, heatmap and trends passed')
  await go('history')
  assert.match(await content('.entry:first-child'), /vs Sofie/)
  await tap('#filters')
  await p.selectOption('#filterOpponent','Ida L')
  const selected = await saveFile('#exportView')
  assert.equal(selected.trim().split('\n').length,26)
  assert.ok(selected.trim().split('\r\n').slice(1).every(row => row.includes(',"Ida L",')))
  await tap('#all')
  await tap('#filters')
  await tap('.entry:first-child button:first-of-type')
  assert.match(await content('#editOpponent'), /Sofie/)
  assert.deepEqual(await p.locator('#editType option').allTextContents(),
    ['Net','Out',"Couldn't reach",'Swung and missed'])
  await p.fill('#editMatch','1')
  assert.match(await content('#editOpponent'), /Ida L/)
  await p.fill('#editMatch','2')
  await p.selectOption('#editType','Swung and missed')
  await p.selectOption('#editShot','Smash')
  await p.selectOption('#editZone','Back right')
  await tap('#editor .primary')
  assert.equal((await state()).entries.at(-2).incomingShot,'Smash')
  await tap('.entry:first-child button:first-of-type')
  await p.selectOption('#editType','Out')
  assert.equal(await p.inputValue('#editShot'),'')
  assert.equal(await p.inputValue('#editZone'),'')
  await p.selectOption('#editShot','Clear')
  await p.selectOption('#editZone','Front right')
  await tap('#editor .primary')
  assert.equal((await state()).entries.at(-2).zone,'Front right')
  assert.equal((await state()).entries.at(-2).outcome,'Out')
  assert.equal((await state()).entries.at(-2).shot,'Clear')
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
  assert.match(csv, /"Out","Clear"/)
  assert.match(csv, /"Out","","","","Out"/)
  assert.match(csv, /"Ida L","Smash","Mid-back right"/)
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
  const conflict = JSON.parse(backup)
  conflict.opponents[0].name = 'Another opponent'
  await tap('#backup')
  const conflictDialog = p.waitForEvent('dialog')
  await upload(JSON.stringify(conflict))
  const refusal = await conflictDialog
  assert.match(refusal.message(),/different opponents/)
  await refusal.accept()
  assert.deepEqual(await state(), JSON.parse(backup))
  await tap('#transfer .close')
  await tap('#backup')
  const alert = p.waitForEvent('dialog')
  await upload('{"version":1,"entries":[]}')
  const rejected = await alert
  assert.match(rejected.message(), /Nothing imported/)
  await rejected.accept()
  assert.deepEqual(await state(), JSON.parse(backup))
  await p.reload()
  assert.equal(await content('#total'), '24')
  assert.equal(await content('#opponent'),'vs Ida L')
  assert.deepEqual(await state(), JSON.parse(backup))
  await tap('#da')
  assert.equal(await content('#opponent'),'mod Ida L')
  assert.deepEqual(await p.locator('#keypad button span').allTextContents(),
    ['Net','Ud','Nåede den ikke','Slog forbi'])
  console.log('Edit, delete and cancel, CSV, JSON, clear, restore, duplicate import, offline reload and Danish passed')

  for (const [width,height] of [[320,568],[360,740],[375,667],[390,844],[768,1024],[900,750],[1366,920]]) {
    await resize(width,height)
    for (const screen of ['insights','history','record']) {
      await go(screen)
      await noOverflow()
    }
    if (width === 320 || width === 375 || width === 768) await shot('width'+width)
    const layout = await p.evaluate(() => {
      const rect = selector => document.querySelector(selector).getBoundingClientRect()
      return {
        courtBottom:rect('#court').bottom, navTop:rect('nav').top,
        smallestZone:Math.min(...Array.from(document.querySelectorAll('#court button'), el => el.offsetHeight)),
        zoneWidth:rect('#court button').width,
        keyWidth:rect('#ownKeys button').width, pairWidth:rect('#ownKeys').width
      }
    })
    assert.ok(layout.smallestZone >= 44 && layout.zoneWidth >= 120, 'Small zone at ' + width)
    assert.ok(layout.keyWidth >= layout.pairWidth * 0.46, 'Error button too narrow at ' + width)
    if (width < 700 && height >= 667) assert.ok(layout.courtBottom <= layout.navTop,
      'Court clipped at ' + width + ' ' + JSON.stringify(layout))
    if (width === 320) {
      // The shortest viewport may scroll past setup, retaining both controls.
      const offset = layout.courtBottom - layout.navTop
      await p.evaluate(y => window.scrollTo(0,y), offset)
      assert.ok(await p.evaluate(() => document.querySelector('#keypad').getBoundingClientRect().top >=
        document.querySelector('.tally').getBoundingClientRect().bottom))
      await top()
    }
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
  await other.close()
  await resize(390,844)
  const {session} = await state()
  const legacyV2 = JSON.parse(backup)
  legacyV2.version = 2
  delete legacyV2.opponents
  legacyV2.entries = legacyV2.entries.map(({incomingShot,landingZone,...e}) => {
    if (e.errorType === 'Out') e.errorType = 'Out–Side'
    if (incomingShot !== undefined) e.errorType = 'Missed Smash'
    return e
  })
  await p.evaluate(backup => {
    localStorage.setItem('shuttlelog.v1',JSON.stringify(backup))
    localStorage.setItem('shuttlelog.language','en')
  },legacyV2)
  await p.reload()
  assert.deepEqual(await state(),{...legacyV2,version:3,opponents:[]})
  assert.equal(await content('#opponent'),'Opponent')
  await opponent('A'.repeat(60))
  await p.reload()
  await noOverflow()
  await go('insights')
  await noOverflow()
  await tap('#filters')
  await noOverflow()
  await go('record')
  await fillDate('#date','2025-01-03')
  assert.equal(await content('#opponent'),'Opponent')
  assert.equal(await content('#total'),'0')
  await fillDate('#date',session.date)
  assert.equal(await content('#opponent'),'vs ' + 'A'.repeat(60))
  assert.equal(await content('#total'),'24')
  confirm()
  await opponent('')
  assert.deepEqual((await state()).opponents,[])
  assert.deepEqual((await state()).entries,legacyV2.entries)
  console.log('Offline v2 upgrade, opponent filtering, import conflicts, long names, date switching and removal passed')
  const legacy = {
    version:1, players:[session.player], session,
    entries:[
      {cell:'R1C1',zone:'Rear left',errorType:'Missed Drop'},
      {cell:'R8C2',zone:'Out',errorType:'Out–Back'},
      {cell:'R4C4',zone:'Net',errorType:'Net'},
      {cell:null,zone:null,errorType:'Other'}
    ].map((entry,i) => ({...session,...entry,shot:null,id:'legacy-'+i,timestamp:new Date(i*1000).toISOString()}))
  }
  await p.evaluate(backup => {
    localStorage.setItem('shuttlelog.v1',JSON.stringify(backup))
    localStorage.setItem('shuttlelog.language','en')
  },legacy)
  await p.reload()
  const migrated = await state()
  assert.equal(migrated.version,3)
  assert.deepEqual(migrated.opponents,[])
  assert.deepEqual(migrated.entries.map(e => e.zone),['Back left','Back left','Front right',null])
  assert.deepEqual(migrated.entries.map(e => e.outcome),[null,'Out','Net',null])
  await go('insights')
  assert.match(await content('#mapped'), /3 estimated/)
  assert.equal(await content('#heat [data-zone="Back left"] strong'),'2')
  await go('history')
  await tap('#backup')
  confirm()
  await upload(JSON.stringify(legacy))
  await p.locator('#transfer').waitFor({state:'hidden'})
  assert.deepEqual(await state(),migrated)
  await tap('.entry:nth-child(3) button:first-of-type')
  await p.selectOption('#editZone','Front left')
  await tap('#editor .primary')
  const corrected = (await state()).entries[1]
  assert.equal(corrected.zone,'Front left')
  assert.equal(corrected.cell,null)
  assert.equal(corrected.outcome,'Out')
  await p.reload()
  assert.deepEqual((await state()).entries[1],corrected)
  await go('history')
  await tap('#backup')
  const upgradedFile = JSON.parse(await saveFile('#json'))
  assert.deepEqual(upgradedFile,await state())
  assert.equal(upgradedFile.entries[0].cell,'R1C1')
  console.log('Offline v1 upgrade, legacy JSON reimport, combined heatmap counts and correction passed')
  assert.deepEqual(issues, [])
}

async function main() {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const browser = process.env.BROWSER === 'webkit' ? await webkit.launch()
    : await chromium.launch({channel:process.env.BROWSER || 'msedge', headless:true})
  console.log('Browser', browser.version())
  try { await run(browser) } finally { await browser.close() }
}

main().catch(e => {console.error(e); process.exitCode = 1}).finally(() => server.close())
