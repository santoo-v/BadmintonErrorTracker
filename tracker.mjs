// The English names are the file format.
export const missedServe = 'Missed serve return'
const missedReturns = ["Couldn't reach", 'Swung and missed']
export const errors = ['Net', 'Out', ...missedReturns]
export const isReturn = type => type === missedServe || missedReturns.includes(type)
// Legacy categories remain editable and exportable without guessing who hit the shot.
const legacyTypes = ['Net', 'Out–Back', 'Out–Side', 'Out–Wide', 'Missed Drop', 'Missed Smash', 'Serve Fault', 'Other']
// Keep the previous tie order for sets that already include serve errors.
const rankedTypes = ['Net', 'Out', 'Serve Fault', missedServe, ...missedReturns, 'Missed Drop', 'Missed Smash', 'Other']

export const shots = ['Clear', 'Drop', 'Smash']

// A single player's half, from the net towards the baseline.
export const zones = [
  'Front left', 'Front right',
  'Mid-front left', 'Mid-front right',
  'Mid-back left', 'Mid-back right',
  'Back left', 'Back right'
]

export function outcomeFor(type) {
  if (type === 'Net') return 'Net'
  return type === 'Out' || type.startsWith('Out–') ? 'Out' : null
}

// Old records contain a full court, with no indication of which end the
// player faced. Fold at the net and preserve left/right as seen on screen.
export function zoneFromCell(cell) {
  if (cell === null) return null
  if (typeof cell !== 'string' || !/^R[1-8]C[1-4]$/.test(cell)) throw new Error('Invalid cell')
  const row = Number(cell[1])
  const depth = row <= 4 ? 4 - row : row - 5
  return zones[2 * depth + (Number(cell[3]) > 2 ? 1 : 0)]
}

// Only used to verify a v1 backup before converting its cells.
function originalZone(cell, errorType) {
  if (!cell) return null
  if (errorType.startsWith('Out–')) return 'Out'
  const row = Number(cell[1])
  const depth = ['Rear', 'Mid', 'Front', 'Net'][Math.min(row, 9 - row) - 1]
  const side = ['left', 'centre', 'centre', 'right'][Number(cell[3]) - 1]
  return depth === 'Net' ? depth : `${depth} ${side}`
}

export function localDay(now = new Date()) {
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 10)
}

export function emptyData() {
  return {
    version: 4,
    players: ['Player 1'],
    session: { player: 'Player 1', date: localDay(), match: 1, set: 1 },
    opponents: [],
    notes: [],
    entries: []
  }
}

// A name labels a match across all sets. Two matches against the same
// opponent still have different numbers, even on the same day.
export function matchKey({player, date, match}) {
  return JSON.stringify([player, date, match])
}

export function setKey({player, date, match, set}) {
  return JSON.stringify([player, date, match, set])
}

function validNote(text) {
  return typeof text === 'string' && text.trim().length > 0 && text.length <= 2000
    && !/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(text)
}

// Keep reminders separate from the error stream, even for sets with no errors.
export function saveNote(data, session, text) {
  if (!validSession(session, new Set(data.players)) || (text !== null && !validNote(text))) {
    throw new Error('Invalid note')
  }
  const {player,date,match,set} = session
  const key = setKey(session)
  const notes = data.notes.filter(item => setKey(item) !== key)
  if (text !== null) notes.push({player,date,match,set,text:text.trim()})
  return {...data, notes}
}

export function opponentFor(data, match = data.session) {
  const key = matchKey(match)
  return data.opponents.find(item => matchKey(item) === key)?.name || ''
}

export function setOpponent(data, name) {
  if (name !== '' && !validName(name)) throw new Error('Invalid opponent')
  const {player, date, match} = data.session
  const key = matchKey(data.session)
  const opponents = data.opponents.filter(item => matchKey(item) !== key)
  if (name) opponents.push({player, date, match, name})
  return {...data, opponents}
}

// Join names only for review and CSV. No changes to past errors, IDs or timestamps.
export function namedEntries(data, items = data.entries) {
  const names = new Map(data.opponents.map(item => [matchKey(item), item.name]))
  return items.map(e => ({...e, opponent:names.get(matchKey(e)) || ''}))
}

export function selectEntries(entries, {player, date, match, set, from, to, opponent}) {
  return entries.filter(e => (!player || player === e.player)
    && (!opponent || opponent === e.opponent)
    && (!date || date === e.date) && (!match || match === e.match)
    && (!set || set === e.set) && (!from || e.date >= from) && (!to || e.date <= to))
}

const category = type => type.startsWith('Out–') ? 'Out' : type

// Count only combinations observed on the very same error. A migrated cell
// estimates the old court location and cannot establish a player's position.
// Run on a filtered selection at review time, never in the recording path.
export function repeatedPatterns(entries) {
  const patterns = new Map()
  for (const e of entries) {
    if (e.player !== entries[0].player) return new Map()
    const type = category(e.errorType)
    if (!errors.includes(type) || e.cell) continue
    const incoming = isReturn(type)
    const shot = incoming ? e.incomingShot : e.shot
    const zone = incoming ? e.landingZone : e.zone
    if (!shot || !zone) continue
    if (!patterns.has(type)) patterns.set(type,{tagged:0, pairs:new Map()})
    const group = patterns.get(type)
    group.tagged++
    const key = JSON.stringify([shot,zone])
    if (!group.pairs.has(key)) group.pairs.set(key,{shot,zone,entries:[]})
    group.pairs.get(key).entries.push(e)
  }
  const result = new Map()
  for (const [type,{tagged,pairs}] of patterns) {
    const repeats = [...pairs.values()].filter(pair => pair.entries.length >= 2)
      .sort((a,b) => b.entries.length - a.entries.length)
    if (repeats.length) result.set(type,{tagged,repeats})
  }
  return result
}

export function analyse(entries) {
  const counts = Object.fromEntries(rankedTypes.map(type => [type, 0]))
  const heat = Object.fromEntries(zones.map(zone => [zone, 0]))
  const landings = {...heat}
  const shotsByType = Object.fromEntries(rankedTypes.map(type => [type, {Clear:0, Drop:0, Smash:0}]))
  let tagged = 0, mapped = 0, returns = 0, located = 0
  for (const e of entries) {
    const type = category(e.errorType)
    counts[type]++
    if (isReturn(type)) {
      returns++
      if (e.landingZone) {
        landings[e.landingZone]++
        located++
      }
      if (e.incomingShot) shotsByType[type][e.incomingShot]++
      continue
    }
    if (e.zone) {
      heat[e.zone]++
      tagged++
      if (e.cell) mapped++
    }
    if (e.shot) shotsByType[type][e.shot]++
  }
  const ranking = rankedTypes.filter(type => counts[type])
    .map(type => ({type, count: counts[type], percent: Math.round(100 * counts[type] / entries.length)}))
    .sort((a, b) => b.count - a.count)
  return { counts, ranking, heat, tagged, mapped, shotsByType, returns, landings, located }
}

// A more specific cue needs a repeated shot and a majority of the leading
// category, including its untagged entries. Never pool incoming and own shots.
export function coachingPattern({ranking, shotsByType}) {
  const top = ranking[0]
  if (!top) return
  const majority = shot => shotsByType[top.type][shot] >= 2 && shotsByType[top.type][shot] > top.count / 2
  if (top.type === 'Net' && majority('Drop')) return 'Net on drops'
  if (top.type === 'Net' && majority('Smash')) return 'Net on smashes'
  if (top.type === 'Out' && majority('Clear')) return 'Out on clears'
  if (top.type === "Couldn't reach" && majority('Drop')) return 'Late to drops'
  if (isReturn(top.type) && majority('Smash')) return 'Missed smash returns'
  return top.type
}

// Match numbers restart each day. Keep sets and players separate even in an all-player view.
export function byMatch(entries) {
  const matches = new Map()
  for (const entry of entries) {
    const {player, date, match, set, opponent} = entry
    const key = matchKey(entry)
    if (!matches.has(key)) matches.set(key, {player, date, match, opponent, sets: new Map(), entries: []})
    const group = matches.get(key)
    group.entries.push(entry)
    if (!group.sets.has(set)) group.sets.set(set, [])
    group.sets.get(set).push(entry)
  }
  return [...matches.values()].sort((a,b) => a.date.localeCompare(b.date)
    || a.match - b.match || a.player.localeCompare(b.player))
}

export function validName(name) {
  return typeof name === 'string' && name.trim() === name && name.length > 0
    && name.length <= 60 && !/[\x00-\x1f\x7f]/.test(name)
}

function validNumber(n) {
  return Number.isInteger(n) && n > 0 && n <= 999
}

function validMatch(s, players) {
  return s && players.has(s.player) && typeof s.date === 'string'
    && /^\d{4}-\d{2}-\d{2}$/.test(s.date) && !s.date.startsWith('0000')
    && Number.isFinite(Date.parse(s.date)) && new Date(s.date).toISOString().startsWith(s.date)
    && validNumber(s.match)
}

function validSession(s, players) {
  return validMatch(s, players) && validNumber(s.set)
}

// Parse a complete backup before changing anything. Only copy known fields.
export function readData(input) {
  const data = typeof input === 'string' ? JSON.parse(input) : input
  const invalid = () => { throw new Error('Invalid backup') }
  if (![1,2,3,4].includes(data?.version) || !Array.isArray(data.players) || !Array.isArray(data.entries)) invalid()
  const players = new Set(data.players)
  if (players.size !== data.players.length || !data.players.every(validName)
    || !validSession(data.session, players)) invalid()
  const { player, date, match, set } = data.session
  const labels = data.version >= 3 ? data.opponents : []
  if (!Array.isArray(labels)) invalid()
  const matches = new Set()
  const opponents = labels.map(item => {
    if (!validMatch(item, players) || !validName(item.name) || matches.has(matchKey(item))) invalid()
    matches.add(matchKey(item))
    const {player, date, match, name} = item
    return {player, date, match, name}
  })
  const reminders = data.version >= 4 ? data.notes : []
  if (!Array.isArray(reminders)) invalid()
  const sets = new Set()
  const notes = reminders.map(item => {
    if (!validSession(item, players) || !validNote(item.text) || sets.has(setKey(item))) invalid()
    sets.add(setKey(item))
    const {player,date,match,set,text} = item
    return {player,date,match,set,text}
  })
  const ids = new Set()
  const entries = data.entries.map(e => {
    if (!validSession(e, players) || !(legacyTypes.includes(e.errorType) || (data.version >= 3 && rankedTypes.includes(e.errorType)))
      || typeof e.id !== 'string' || !/^[\w-]{1,100}$/.test(e.id) || ids.has(e.id)
      || typeof e.timestamp !== 'string' || !Number.isFinite(Date.parse(e.timestamp))
      || new Date(e.timestamp).toISOString() !== e.timestamp
      || (e.shot !== null && !shots.includes(e.shot))) invalid()
    ids.add(e.id)
    const {id, player, date, match, set, timestamp, errorType, shot, cell} = e
    const mapped = zoneFromCell(cell)
    const implied = outcomeFor(errorType)
    let {outcome, zone} = e
    if (data.version === 1) {
      if (zone !== originalZone(cell, errorType)) invalid()
      zone = mapped
      outcome = implied
    } else if ((zone !== null && !zones.includes(zone)) || (cell && zone !== mapped)
      || ![null, 'Net', 'Out'].includes(outcome) || (implied && outcome !== implied)) invalid()
    const entry = {id, player, date, match, set, timestamp, errorType, shot, outcome, cell, zone}
    if (isReturn(errorType)) {
      const {incomingShot, landingZone} = e
      if (shot || outcome || cell || zone || (incomingShot !== null && (errorType === missedServe || !shots.includes(incomingShot)))
        || (landingZone !== null && !zones.includes(landingZone))) invalid()
      return {...entry, incomingShot, landingZone}
    }
    if (e.incomingShot != null || e.landingZone != null) invalid()
    return entry
  })
  return {version: 4, players: data.players, session: {player, date, match, set}, opponents, notes, entries}
}

export function mergeData(current, backup) {
  if (!current.entries.length && !current.opponents.length && !current.notes.length
    && current.players.length === 1 && current.players[0] === 'Player 1') {
    return backup
  }
  const opponents = new Map(current.opponents.map(item => [matchKey(item), item]))
  for (const item of backup.opponents) {
    const key = matchKey(item)
    if (opponents.has(key) && opponents.get(key).name !== item.name) throw new Error('Opponent conflict')
    opponents.set(key, item)
  }
  const notes = new Map(current.notes.map(item => [setKey(item), item]))
  for (const note of backup.notes) {
    const key = setKey(note)
    if (notes.has(key) && notes.get(key).text !== note.text) throw new Error('Note conflict')
    notes.set(key, note)
  }
  const ids = new Map(current.entries.map(e => [e.id, e]))
  const added = []
  for (const e of backup.entries) {
    const prior = ids.get(e.id)
    if (!prior) added.push(e)
    else if (Object.keys(e).some(key => prior[key] !== e[key])) throw new Error('Conflict')
  }
  return {
    ...current,
    players: [...new Set([...current.players, ...backup.players])],
    opponents: [...opponents.values()],
    notes: [...notes.values()],
    entries: [...current.entries, ...added].sort((a,b) => a.timestamp.localeCompare(b.timestamp))
  }
}

export function csv(entries) {
  const fields = ['id','player','date','match','set','timestamp','errorType','shot','cell','zone','outcome','opponent','incomingShot','landingZone']
  const rows = entries.map(e => fields.map(field => {
    let value = String(e[field] ?? '')
    // Keep names that look like spreadsheet formulas as literal text.
    if (/^\s*[=+@-]/.test(value)) value = "'" + value
    return '"' + value.replaceAll('"', '""') + '"'
  }).join(','))
  return '\ufeff' + [fields.join(','), ...rows].join('\r\n') + '\r\n'
}
