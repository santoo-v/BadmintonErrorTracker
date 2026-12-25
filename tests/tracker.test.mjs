import test from 'node:test'
import assert from 'node:assert/strict'
import {
  errors, zones, outcomeFor, zoneFromCell, localDay, emptyData, selectEntries, analyse,
  coachingPattern, byMatch, validName, readData, mergeData, csv, setOpponent, opponentFor, namedEntries, saveNote, repeatedPatterns
} from '../tracker.mjs'

const sample = () => {
  const data = emptyData()
  data.session.date = '2026-03-19'
  const legacy = ['Net','Out–Back','Out–Side','Out–Wide','Missed Drop','Missed Smash','Serve Fault','Other']
  data.entries = legacy.map((errorType, i) => ({
    id: 'entry-' + i, ...data.session, timestamp: new Date(i * 1000).toISOString(),
    errorType, shot: i === 0 ? 'Drop' : null, outcome: outcomeFor(errorType), cell: null, zone: zones[i]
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

test('eight shot origins are independent of outcomes, with coverage for tagged errors only', () => {
  const {entries} = sample()
  const result = analyse([...entries, {zone:null,errorType:'Other',outcome:'Net'}])
  assert.equal(result.tagged,8)
  assert.equal(result.mapped,0)
  assert.equal(Object.keys(result.heat).length,8)
  assert.ok(Object.values(result.heat).every(count => count === 1))
  assert.equal(result.counts.Net,1)
  assert.equal(result.counts.Other,2)
  assert.deepEqual(entries.map(e=>e.outcome),['Net','Out','Out','Out',null,null,null,null])
})

test('all 32 original cells fold into eight zones, using both halves and preserving screen left/right', () => {
  const old = {...sample(),version:1,entries:[]}
  const depths = ['Rear','Mid','Front','Net','Net','Front','Mid','Rear']
  const sides = ['left','centre','centre','right']
  const expected = ['Back','Mid-back','Mid-front','Front','Front','Mid-front','Mid-back','Back']
  for (let row=1; row<=8; row++) {
    for (let column=1; column<=4; column++) {
      const cell = `R${row}C${column}`
      const depth = depths[row-1]
      const zone = depth === 'Net' ? 'Net' : depth + ' ' + sides[column-1]
      const entry = {id:cell, ...old.session, timestamp:new Date(0).toISOString(), errorType:'Other', shot:null, cell, zone}
      old.entries.push(entry)
      assert.equal(zoneFromCell(cell), expected[row-1] + (column <= 2 ? ' left' : ' right'))
    }
  }
  const upgraded = readData(JSON.stringify(old))
  assert.equal(upgraded.version,4)
  assert.deepEqual(upgraded.opponents,[])
  const {heat, tagged, mapped} = analyse(upgraded.entries)
  assert.equal(tagged,32)
  assert.equal(mapped,32)
  assert.ok(Object.values(heat).every(n => n === 4))
  assert.ok(upgraded.entries.every(e => e.id === e.cell && e.outcome === null))
  assert.deepEqual(readData(JSON.stringify(upgraded)),upgraded)
  assert.deepEqual(mergeData(upgraded,readData(old)),upgraded)
  assert.throws(() => readData({...old,entries:[{...old.entries[0],cell:'R9C1'}]}))
  assert.throws(() => readData({...old,entries:[{...old.entries[0],zone:'Out'}]}))
})

test('old Out and Net tags retain outcomes, original cells and untagged entries', () => {
  const data = sample()
  const old = {...data, version:1, entries:[
    {...data.entries[0],cell:'R4C2',zone:'Net'},
    {...data.entries[1],cell:'R2C4',zone:'Out'},
    {...data.entries[2],cell:null,zone:null}
  ].map(({outcome,...e}) => e)}
  const {entries} = readData(old)
  assert.deepEqual(entries.map(e => e.outcome),['Net','Out','Out'])
  assert.deepEqual(entries.map(e => e.zone),['Front left','Mid-back right',null])
  assert.equal(entries[0].shot,'Drop')
  assert.equal(entries[1].cell,'R2C4')
  assert.equal(analyse(entries).tagged,2)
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
  assert.equal(result.shotsByType.Net.Drop,5)
  assert.deepEqual(result.ranking[0],{type:'Net', count:7, percent:78})
  assert.equal(coachingPattern(result),'Net on drops')
  assert.equal(coachingPattern(analyse(nets.map(e=>({...e,shot:'Smash'})))),'Net on smashes')
  assert.deepEqual(analyse(sample().entries).ranking.map(r => r.type),['Out','Net','Serve Fault','Missed Drop','Missed Smash','Other'])
})

test('only explicit shots count, separately for each type, without leaking into Net cues', () => {
  const data = sample()
  data.entries = [
    {errorType:'Net',shot:'Drop'}, {errorType:'Net'}, {errorType:'Net'},
    {errorType:'Out–Back',shot:'Clear',zone:'Back right'}, {errorType:'Out–Back'},
    {errorType:'Out–Side',shot:'Drop'}, {errorType:'Out–Side',shot:'Drop'},
    {errorType:'Other',shot:'Smash'}, {errorType:'Missed Smash'}, {errorType:'Missed Drop'}
  ].map(({errorType, shot=null, zone=null},i) => ({
    ...data.entries[0], id:'test-'+i, errorType, shot, zone, outcome:outcomeFor(errorType)
  }))
  // An older manual outcome remains in the backup without supplying a shot.
  data.entries.at(-1).outcome = 'Net'
  const copy = readData(JSON.stringify(data))
  assert.deepEqual(copy,data)
  const result = analyse(copy.entries)
  assert.deepEqual(result.shotsByType.Net,{Clear:0,Drop:1,Smash:0})
  assert.equal(result.shotsByType.Out.Clear,1)
  assert.equal(result.shotsByType.Out.Drop,2)
  assert.equal(result.shotsByType.Other.Smash,1)
  assert.equal(result.shotsByType['Missed Smash'].Smash,0)
  assert.equal(result.shotsByType['Missed Drop'].Drop,0)
  assert.equal(result.counts.Net,3)
  assert.equal(result.tagged,1)
  assert.equal(coachingPattern(result),'Out')
  assert.equal(coachingPattern(analyse(copy.entries.filter(e => e.errorType !== 'Out–Back'))),'Net')
})

test('four live buttons and both historical serve types keep their own counts and round-trip', () => {
  assert.deepEqual(errors,['Net','Out',"Couldn't reach",'Swung and missed'])
  const data = sample()
  const priorTypes = ['Net','Out','Serve Fault','Missed serve return',"Couldn't reach",'Swung and missed']
  data.entries = priorTypes.map((errorType,i) => ({
    ...data.entries[i], errorType, outcome:outcomeFor(errorType), shot:i===1?'Clear':null, zone:i<3?'Back left':null,
    ...(i<3?{}:{incomingShot:i===3?null:'Smash',landingZone:i===5?null:'Front left'})
  }))
  const stats = analyse(data.entries)
  assert.deepEqual(stats.ranking.map(r=>r.type),priorTypes)
  assert.equal(stats.counts['Serve Fault'],1)
  assert.equal(stats.counts['Missed serve return'],1)
  assert.equal(stats.tagged,3)
  assert.equal(stats.returns,3)
  assert.equal(stats.located,2)
  assert.equal(stats.heat['Front left'],0)
  assert.equal(stats.landings['Front left'],2)
  assert.equal(stats.shotsByType["Couldn't reach"].Smash,1)
  assert.equal(stats.shotsByType.Net.Smash,0)
  assert.equal(coachingPattern(analyse([data.entries[1],data.entries[1]])),'Out on clears')
  const returnMiss = data.entries[4]
  assert.equal(coachingPattern(analyse([returnMiss,returnMiss])),'Missed smash returns')
  const drop = {...returnMiss,incomingShot:'Drop'}
  assert.equal(coachingPattern(analyse([returnMiss,drop,drop])),'Late to drops')
  assert.deepEqual(readData(JSON.stringify(data)),data)
  const bad = (i,changes) => readData({...data,entries:[{...data.entries[i],...changes}]})
  for (const change of [{shot:'Drop'},{zone:'Back right'},{outcome:'Net'},{incomingShot:'Bad'},{landingZone:'Net'}]) {
    assert.throws(() => bad(4,change))
  }
  assert.throws(() => bad(3,{incomingShot:'Smash'}))
  assert.throws(() => bad(1,{incomingShot:'Smash'}))
  assert.throws(() => bad(1,{landingZone:'Front left'}))
})

test('patterns use jointly tagged misses, preserve coverage and match evidence and keep players separate', () => {
  const type = 'Swung and missed'
  const miss = {...sample().session,errorType:type,incomingShot:'Clear',landingZone:'Back left'}
  const entries = [
    miss, {...miss,set:2}, {...miss,match:2}, {...miss,match:2}, {...miss,landingZone:'Back right'},
    {...miss,incomingShot:null}, {...miss,errorType:"Couldn't reach"}, {...miss,errorType:'Out',shot:'Clear',zone:'Back left'}
  ]
  const result = repeatedPatterns(entries)
  assert.equal(result.size,1)
  const {tagged,repeats} = result.get(type)
  assert.equal(analyse(entries).counts[type],6)
  assert.equal(tagged,5)
  assert.equal(repeats.length,1)
  assert.deepEqual(repeats[0],{shot:'Clear',zone:'Back left',entries:entries.slice(0,4)})
  assert.deepEqual(byMatch(repeats[0].entries).map(m => m.sets.size),[2,1])
  assert.equal(repeatedPatterns(selectEntries(entries,{match:2})).get(type).repeats[0].entries.length,2)
  assert.equal(repeatedPatterns([...entries,{...miss,player:'Another'}]).size,0)
})

test('patterns never pair tags from different taps or estimates, and preserve tied repeats', () => {
  const a = {errorType:'Net',shot:'Drop',zone:'Back right'}
  const b = {errorType:'Net',shot:'Smash',zone:'Front left'}
  assert.equal(repeatedPatterns([]).size,0)
  assert.equal(repeatedPatterns([a,{...a,cell:'R1C4'},{...a,shot:null},{...a,zone:null}]).size,0)
  const group = repeatedPatterns([a,a,b,b]).get('Net')
  assert.equal(group.tagged,4)
  assert.deepEqual(group.repeats.map(row=>[row.shot,row.zone,row.entries.length]),
    [['Drop','Back right',2],['Smash','Front left',2]])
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

test('one opponent covers the entire match, including earlier sets, without changing errors', () => {
  const data = sample()
  data.entries[1].set = 2
  data.entries[2].match = 2
  data.entries[3].match = 3
  const first = setOpponent(data,'Søren')
  assert.equal(first.entries,data.entries)
  assert.equal(opponentFor(first, data.entries[1]),'Søren')
  assert.equal(opponentFor(first, data.entries[2]),'')
  assert.equal(opponentFor(first, {...data.session,player:'Anna'}),'')
  assert.equal(opponentFor(first, {...data.session,date:'2026-03-20'}),'')
  const second = setOpponent({...first,session:{...data.session,match:2}},'Søren')
  const both = selectEntries(namedEntries(second),{opponent:'Søren'})
  assert.equal(both.length,7)
  assert.deepEqual(byMatch(both).map(group => [group.opponent,group.sets.size]),[['Søren',2],['Søren',1]])
  assert.equal(analyse(both).tagged,7)
  const changed = setOpponent(second,'Ella')
  assert.equal(opponentFor(changed),'Ella')
  assert.equal(opponentFor(changed, data.entries[0]),'Søren')
  assert.equal(opponentFor(setOpponent(changed,'')),'')
  assert.throws(() => setOpponent(second,' '))
})

test('opponent backups support v2 upgrades, empty matches, duplicate imports and conflict detection', () => {
  const {opponents,...old} = sample()
  old.version = 2
  const data = readData(old)
  assert.deepEqual(data,sample())
  const named = setOpponent(data,'Ida')
  assert.deepEqual(readData(JSON.stringify(named)),named)
  assert.deepEqual(mergeData(data,named),named)
  assert.deepEqual(mergeData(named,named),named)
  assert.deepEqual(mergeData(named,data),named)
  const empty = setOpponent({...data,entries:[],session:{...data.session,match:2}},'Mia')
  const merged = mergeData(empty,named)
  assert.equal(opponentFor(merged),'Mia')
  assert.equal(opponentFor(merged,data.session),'Ida')
  assert.throws(() => mergeData(named,setOpponent(data,'Else')), /Opponent conflict/)
  for (const opponents of [undefined,{},[...named.opponents,...named.opponents],
    ...[{name:' '},{name:'a'.repeat(61)},{match:0},{player:'missing'},{date:'bad'}]
      .map(change => [{...named.opponents[0],...change}])]) {
    assert.throws(() => readData({...named,opponents}))
  }
})

test('set notes work without errors, follow filters and never enter error analysis or CSV', () => {
  const data = setOpponent(emptyData(),'Anna')
  data.players.push('Jon')
  const session = data.session
  const note = 'Relax shoulders\nFind space'
  let next = saveNote(data,session,' ' + note + ' ')
  assert.equal(next.notes[0].text,note)
  assert.equal(next.entries.length,0)
  assert.deepEqual(analyse(next.entries).ranking,[])
  for (const change of [{match:2},{set:2},{player:'Jon'},{date:'2001-02-01'}]) {
    next = saveNote(next,{...session,...change},'Another note')
  }
  assert.equal(next.notes.length,5)
  assert.equal(selectEntries(next.notes,session)[0].text,note)
  assert.equal(selectEntries(namedEntries(next,next.notes),{opponent:'Anna'}).length,2)
  assert.ok(!csv(namedEntries(next)).includes('Find space'))
  const edited = saveNote(next,session,'Move early')
  assert.equal(edited.notes.length,5)
  assert.equal(saveNote(edited,session,null).notes.length,4)
  assert.equal(selectEntries(next.notes,session)[0].text,note)
})

test('v3 backups upgrade and v4 note conflicts and invalid data fail without replacing saved reminders', () => {
  const {notes,...older} = sample()
  older.version = 3
  const data = readData(older)
  assert.deepEqual(data,sample())
  const one = saveNote(data,data.session,'Look up')
  const other = saveNote(data,data.session,'Move')
  assert.deepEqual(readData(JSON.stringify(one)),one)
  assert.deepEqual(mergeData(data,one),one)
  assert.deepEqual(mergeData(one,one),one)
  assert.deepEqual(mergeData(one,data),one)
  assert.throws(() => mergeData(one,other), /Note conflict/)
  assert.equal(one.notes[0].text,'Look up')
  assert.throws(() => readData({...one,notes:[...one.notes,...one.notes]}))
  for (const change of [{text:'  '},{text:42},{text:'a'.repeat(2001)},{set:0},{player:'Unknown'}]) {
    assert.throws(() => readData({...one,notes:[{...one.notes[0],...change}]}))
  }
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
  assert.throws(() => parse({version:5}))
  assert.throws(() => parse({players:['']}))
  assert.throws(() => parse({session:{...data.session, set:0}}))
  assert.throws(() => parse({entries:[...data.entries, data.entries[0]]}))
  for (const bad of [
    {match:0}, {set:1.2}, {player:' '}, {player:'Unknown'}, {timestamp:'invalid'},
    {date:'2026-02-29'}, {errorType:'Smash'}, {cell:'R1C5'}, {cell:'R1C1'}, {zone:'Net'}, {zone:'Out'}, {zone:'Front centre'}, {outcome:'Out'}, {outcome:'Other'},
    {shot:'Drive'}, {shot:''}, {id:''}
  ]) {
    assert.throws(() => parse({entries:[...data.entries.slice(1),{...data.entries[0],...bad}]}))
  }
})

test('CSV preserves accented characters, escapes quotes and neutralises formulas', () => {
  const e = sample().entries[0]
  const rows = csv([{...e,player:'Åse, "Lyn"',opponent:'=1+2'},{...e,player:'=2+2'}]).split('\r\n')
  assert.equal(rows[0].slice(1), 'id,player,date,match,set,timestamp,errorType,shot,cell,zone,outcome,opponent,incomingShot,landingZone')
  assert.ok(rows[1].includes(`"'=1+2"`))
  assert.ok(rows[1].includes('"Åse, ""Lyn"""'))
  assert.ok(rows[2].includes(`"'=2+2"`))
})
