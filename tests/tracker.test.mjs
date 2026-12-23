import test from 'node:test'
import assert from 'node:assert/strict'
import {
  errors, cells, zoneFor, localDay, emptyData, selectEntries, analyse,
  coachingPattern, byMatch, validName, readData, mergeData, csv
} from '../tracker.mjs'

const sample = () => {
  const data = emptyData()
  data.session.date = '2026-03-19'
  data.entries = errors.map((errorType, i) => ({
    id: 'entry-' + i, ...data.session, timestamp: new Date(i * 1000).toISOString(),
    errorType, shot: i === 0 ? 'Drop' : null, cell: cells[i], zone: zoneFor(cells[i], errorType)
  }))
  return data
}

test('first run has a named player and uses local calendar dates near midnight', () => {
  const data = emptyData()
  assert.ok(validName(data.session.player))
  assert.equal(data.session.date, localDay())
  for (const date of [new Date(2026,0,1,0,1), new Date(2026,0,1,23,59)]) {
    assert.equal(localDay(date), '2026-01-01')
  }
  for (const bad of ['', ' ', '\n', ' a ', 'x'.repeat(61)]) assert.ok(!validName(bad))
})

test('all 32 cells have deterministic zones and out shots retain their exact cell', () => {
  assert.equal(new Set(cells).size,32)
  assert.equal(zoneFor('R1C1','Other'),'Rear left')
  assert.equal(zoneFor('R8C4','Missed Drop'),'Rear right')
  assert.equal(zoneFor('R7C2','Other'),'Mid centre')
  assert.equal(zoneFor('R6C3','Serve Fault'),'Front centre')
  assert.equal(zoneFor('R4C1','Net'),'Net')
  assert.equal(zoneFor('R5C4','Other'),'Net')
  assert.equal(zoneFor(null,'Out–Wide'),null)
  for (const type of errors.slice(1,4)) assert.equal(zoneFor('R5C4', type),'Out')
  const entries = cells.map(cell => ({cell, errorType:'Other'}))
  const result = analyse([...entries, {cell:null, errorType:'Other'}])
  assert.equal(result.tagged,32)
  assert.ok(Object.values(result.heat).every(count => count === 1))
  assert.equal(result.ranking[0].count,33)
})

test('net shot labels add evidence without adding errors or guessing the missing tags', () => {
  const nets = Array.from({length:7}, () => ({errorType:'Net'}))
  const entries = [...nets, {errorType:'Other'}, {errorType:'Missed Drop'}]
  assert.equal(coachingPattern(analyse([])),undefined)
  assert.equal(coachingPattern(analyse([{errorType:'Net', shot:'Drop'}])),'Net')
  for (let i=0; i<3; i++) nets[i].shot = 'Drop'
  assert.equal(coachingPattern(analyse(entries)), 'Net')
  nets[3].shot = 'Drop'
  nets[4].shot = 'Drop'
  const result = analyse(entries)
  assert.equal(result.drops,5)
  assert.deepEqual(result.ranking[0],{type:'Net', count:7, percent:78})
  assert.equal(coachingPattern(result),'Net on drops')
  assert.equal(coachingPattern(analyse(nets.map(e=>({...e,shot:'Smash'})))),'Net on smashes')
  assert.deepEqual(analyse(sample().entries).ranking.map(r => r.type),errors)
})

test('history separates same-number matches by day and player, then breaks them down by set', () => {
  const e = sample().entries[0]
  const entries = [e, {...e,set:2}, {...e,date:'2026-03-18'}, {...e,player:'A'}, {...e,match:2}]
  assert.equal(selectEntries(entries, e).length,1)
  assert.equal(selectEntries(entries, {player:e.player,match:1,from:e.date,to:e.date}).length,2)
  assert.equal(selectEntries(entries, {from:'2026-03-18',to:e.date}).length,5)
  const groups = byMatch(entries)
  assert.equal(groups.length,4)
  assert.equal(groups[0].date, '2026-03-18')
  assert.deepEqual(groups.map(g => g.sets.size), [1,1,2,1])
})

test('versioned backups round-trip and repeated import is idempotent', () => {
  const data = sample()
  const backup = readData(JSON.stringify(data))
  assert.deepEqual(backup, data)
  assert.deepEqual(mergeData(emptyData(),backup),data)
  assert.deepEqual(mergeData(data,backup),data)
  const partial = {...data, entries:data.entries.slice(1)}
  assert.deepEqual(mergeData(partial,backup), data)
  backup.entries[0].shot = null
  assert.throws(() => mergeData(data,backup),/Conflict/)
  assert.equal(data.entries[0].shot,'Drop')
})

test('invalid data is rejected before merge, including inconsistent zones and shots', () => {
  const data = sample()
  const parse = changes => readData(JSON.stringify({...data, ...changes}))
  assert.throws(() => parse({version:2}))
  assert.throws(() => parse({players:['']}))
  assert.throws(() => parse({session:{...data.session, set:0}}))
  assert.throws(() => parse({entries:[...data.entries, data.entries[0]]}))
  for (const bad of [
    {match:0}, {set:1.2}, {player:' '}, {player:'Unknown'}, {timestamp:'invalid'},
    {date:'2026-02-29'}, {errorType:'Smash'}, {cell:'R1C5'}, {cell:null}, {zone:'Front centre'},
    {shot:'Drive'}, {shot:'Drop',errorType:'Other'}, {id:''}
  ]) {
    assert.throws(() => parse({entries:[...data.entries.slice(1),{...data.entries[0],...bad}]}))
  }
})

test('CSV preserves accented characters, escapes quotes and neutralises formulas', () => {
  const e = sample().entries[0]
  const rows = csv([{...e,player:'Åse, "Lyn"'},{...e,player:'=2+2'}]).split('\r\n')
  assert.equal(rows[0].slice(1), 'id,player,date,match,set,timestamp,errorType,shot,cell,zone')
  assert.ok(rows[1].includes('"Åse, ""Lyn"""'))
  assert.ok(rows[2].includes(`"'=2+2"`))
})
